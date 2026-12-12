/* VietKids service worker (M4). Bản chính và bản thử mỗi bản một worker, một bộ nhớ đệm riêng. */
const SCOPE = new URL(self.registration.scope).pathname; // ví dụ /english-kids-vietnam/ hoặc .../beta/
const BETA = /\/beta\/$/.test(SCOPE);
const PACKS = BETA ? 'vk-beta-packs-v1' : 'vk-packs-v1';
const SHELL = BETA ? 'vk-beta-shell-v1' : 'vk-shell-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(SCOPE)) return;
  // Bản chính không đụng tới phần /beta/.
  if (!BETA && url.pathname.startsWith(SCOPE + 'beta/')) return;
  // Âm thanh được trình duyệt xin từng đoạn (Range): để mạng/bộ nhớ đệm trình duyệt lo nếu chưa tải trước.
  if (url.pathname.startsWith(SCOPE + 'content/')) {
    e.respondWith(caches.open(PACKS).then(async (c) => {
      const hit = await c.match(url.pathname);
      if (hit) return req.headers.get('range') ? rangeOf(hit, req.headers.get('range')) : hit;
      return fetch(req);
    }));
    return;
  }
  // Khung app: lấy mạng trước, mất mạng thì dùng bản đã lưu.
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === 'basic' && !req.headers.get('range')) {
          const copy = res.clone();
          caches.open(SHELL).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.open(SHELL).then((c) => c.match(req, { ignoreSearch: true })).then((r) => r || Response.error())),
  );
});

/** Safari cần trả đúng đoạn (206) khi phát MP3 từ bộ nhớ đệm. */
async function rangeOf(res, range) {
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m && m[1] ? +m[1] : 0;
  const end = m && m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
