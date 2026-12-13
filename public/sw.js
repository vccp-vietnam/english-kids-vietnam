/* VietKids English service worker (M4). Bản chính và bản thử mỗi bản một worker, một bộ nhớ đệm riêng. */
const SCOPE = new URL(self.registration.scope).pathname; // ví dụ /english-kids-vietnam/ hoặc .../beta/
const BETA = /\/beta\/$/.test(SCOPE);
const PACKS = BETA ? 'vk-beta-packs-v1' : 'vk-packs-v1';
const SHELL = BETA ? 'vk-beta-shell-v1' : 'vk-shell-v1';

// Lưu sẵn khung app (danh sách precache.json do bản build sinh ra) để mở lại khi mất mạng vẫn chạy, kể cả màn chưa mở lần nào.
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    fetch(SCOPE + 'precache.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then(async ({ files }) => {
        const c = await caches.open(SHELL);
        // Từng file một: thiếu một file không làm hỏng cả lần cài.
        await Promise.all(files.map((f) => fetch(SCOPE + f, { cache: 'no-cache' }).then((res) => res.ok && c.put(SCOPE + f, res)).catch(() => {})));
      })
      .catch(() => {}),
  );
});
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
      .catch(() =>
        caches.open(SHELL).then(async (c) =>
          (await c.match(req, { ignoreSearch: true })) ||
          // Mở trang (địa chỉ có #/... hay index.html) khi mất mạng: trả khung app đã lưu.
          (req.mode === 'navigate' ? (await c.match(SCOPE)) || (await c.match(SCOPE + 'index.html')) : null) ||
          Response.error(),
        ),
      ),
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
