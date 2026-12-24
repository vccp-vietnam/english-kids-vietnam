/* VietKids English service worker (M4). Bản chính và bản thử mỗi bản một worker, một bộ nhớ đệm riêng. */
const SCOPE = new URL(self.registration.scope).pathname; // ví dụ /english-kids-vietnam/ hoặc .../beta/
const BETA = /\/beta\/$/.test(SCOPE);
const PACKS = BETA ? 'vk-beta-packs-v1' : 'vk-packs-v1';

const META = BETA ? 'vk-beta-meta' : 'vk-meta';
const SHELL_PREFIX = BETA ? 'vk-beta-shell-' : 'vk-shell-';

/*
 * Khung app có kiểm tra mã băm (A3 lớp 4 + A6).
 * Bản build ghi precache.json = { v, sha256: { file: mã SHA-256 } }.
 * - Máy chỉ NHẬN một phiên bản khi tải đủ mọi file và từng file khớp mã băm; xong mới chuyển sang.
 * - Thiếu mạng, file lỗi hay bị sửa → giữ nguyên bản cũ đang chạy tốt, lần mở sau thử lại.
 * - Khung app phục vụ từ bản đã kiểm tra (chạy được cả khi mất mạng).
 */
let current = null; // { v, sha256 } của phiên bản đang dùng
let updating = null;

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (buf) => hex(await crypto.subtle.digest('SHA-256', buf));
const keyOf = (f) => SCOPE + f;
const shellName = (v) => SHELL_PREFIX + v;

async function loadCurrent() {
  if (current) return current;
  const hit = await (await caches.open(META)).match('current');
  current = hit ? await hit.json() : null;
  return current;
}

/** Tải một file và kiểm mã băm; lệch thì thử lại một lần bỏ qua mọi bộ nhớ đệm (CDN có thể chưa kịp đổi). */
async function fetchVerified(f, want) {
  for (const cache of ['no-cache', 'no-store']) {
    let res;
    try {
      res = await fetch(keyOf(f), { cache, credentials: 'same-origin' });
    } catch {
      if (cache === 'no-cache') continue; // mạng chập chờn: thử lại một lần
      throw new Error(`không tải được ${f}`);
    }
    if (!res.ok) throw new Error(`thiếu ${f} (${res.status})`);
    const buf = await res.arrayBuffer();
    if ((await sha256(buf)) === want) return new Response(buf, { headers: { 'Content-Type': res.headers.get('Content-Type') || '' } });
  }
  throw new Error(`SAI MÃ BĂM ${f}`);
}

/** Kiểm tra bản mới; chỉ chuyển sang khi mọi file đều đúng. Trả về true nếu vừa đổi phiên bản. */
function checkUpdate() {
  if (updating) return updating;
  updating = (async () => {
    const next = await (await fetch(keyOf('precache.json'), { cache: 'no-store' })).json();
    if (!next || !next.sha256 || !next.v) return false;
    const cur = await loadCurrent();
    if (cur && cur.v === next.v) return false;
    const old = cur ? await caches.open(shellName(cur.v)) : null;
    const files = Object.entries(next.sha256);
    // Tải hết vào bộ nhớ, kiểm tra xong toàn bộ mới ghi: một file sai là bỏ cả bản cập nhật.
    const got = [];
    for (let i = 0; i < files.length; i += 8) {
      got.push(
        ...(await Promise.all(
          files.slice(i, i + 8).map(async ([f, want]) => {
            // File không đổi (cùng mã băm) thì lấy lại từ bản cũ, khỏi tải.
            if (old && cur.sha256[f] === want) {
              const hit = await old.match(keyOf(f));
              if (hit) {
                const buf = await hit.clone().arrayBuffer();
                if ((await sha256(buf)) === want) return [f, hit];
              }
            }
            return [f, await fetchVerified(f, want)];
          }),
        )),
      );
    }
    const c = await caches.open(shellName(next.v));
    await Promise.all(got.map(([f, res]) => c.put(keyOf(f), res)));
    await (await caches.open(META)).put('current', new Response(JSON.stringify(next), { headers: { 'Content-Type': 'application/json' } }));
    current = next;
    await cleanup();
    return true;
  })()
    .catch((err) => {
      console.warn('[VietKids] giữ bản đang dùng, chưa nhận bản mới:', err && err.message);
      return false;
    })
    .finally(() => (updating = null));
  return updating;
}

/** Xóa các bản khung app cũ (giữ gói nội dung và bản đang dùng). */
async function cleanup() {
  const keep = current ? shellName(current.v) : '';
  for (const n of await caches.keys()) {
    if ((n.startsWith(SHELL_PREFIX) && n !== keep) || n === (BETA ? 'vk-beta-shell-v1' : 'vk-shell-v1')) await caches.delete(n);
  }
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(checkUpdate());
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

/** Lấy file từ bản đã kiểm tra. */
async function fromShell(path, navigate) {
  const cur = await loadCurrent();
  if (!cur) return null;
  let f = path.slice(SCOPE.length);
  if (navigate && (f === '' || f === 'index.html')) f = 'index.html';
  if (!(f in cur.sha256)) return null;
  return (await caches.open(shellName(cur.v))).match(keyOf(f));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // App đang tải gói về máy: đi thẳng ra mạng, không trả bản đã lưu.
  if (url.search === '?dl') return;
  // Bản thử dùng chung gói y hệt bản chính (đường dẫn ../../content/...): vẫn lấy từ bộ nhớ đệm gói của bản thử.
  const shared = BETA && url.pathname.startsWith(SCOPE.replace(/beta\/$/, '') + 'content/');
  if (url.origin !== location.origin || !(url.pathname.startsWith(SCOPE) || shared)) return;
  // Bản chính không đụng tới phần /beta/.
  if (!BETA && url.pathname.startsWith(SCOPE + 'beta/')) return;
  // Âm thanh được trình duyệt xin từng đoạn (Range): để mạng/bộ nhớ đệm trình duyệt lo nếu chưa tải trước.
  if (shared || url.pathname.startsWith(SCOPE + 'content/')) {
    e.respondWith(caches.open(PACKS).then(async (c) => {
      const hit = await c.match(url.pathname);
      if (hit) return req.headers.get('range') ? rangeOf(hit, req.headers.get('range')) : hit;
      return fetch(req);
    }));
    return;
  }
  const isNav = req.mode === 'navigate';
  const isApp = url.pathname === SCOPE || url.pathname === SCOPE + 'index.html';
  e.respondWith(
    (async () => {
      if (isNav && isApp) {
        // Mở app: chờ kiểm tra bản mới tối đa 4 giây (thường chỉ vài file đổi); lâu hơn thì mở bản cũ, lần sau dùng bản mới.
        const check = checkUpdate();
        e.waitUntil(check);
        await Promise.race([check, new Promise((r) => setTimeout(r, 4000))]);
      }
      const hit = await fromShell(url.pathname, isNav && isApp);
      if (hit) return hit;
      // Ngoài danh sách đã kiểm tra (âm thanh, tệp phụ…): lấy mạng, mất mạng thì dùng bản lưu gần nhất.
      const LOOSE = BETA ? 'vk-beta-loose' : 'vk-loose';
      try {
        const res = await fetch(req);
        if (res.ok && res.type === 'basic' && !req.headers.get('range')) {
          const copy = res.clone();
          caches.open(LOOSE).then((c) => c.put(req, copy));
        }
        return res;
      } catch {
        return (await (await caches.open(LOOSE)).match(req, { ignoreSearch: true })) || Response.error();
      }
    })(),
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
