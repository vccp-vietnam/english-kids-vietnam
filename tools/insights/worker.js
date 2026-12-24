/**
 * VietKids English · Nơi nhận tiến độ học tập + góp ý (Cloudflare Worker, kho D1 trong schema.sql).
 * - Chỉ nhận, không có đường đọc ra: muốn xem số liệu phải vào tài khoản Cloudflare của chủ app.
 * - Trả đúng chữ "ok" khi đã ghi vào kho; app chỉ xóa bản chờ gửi khi thấy chữ này.
 * - Bản chạy thử trên máy và trình duyệt tự động (HeadlessChrome) nhận "skip", không ghi, để không lẫn vào số người dùng.
 * - Địa chỉ mạng (IP) chỉ dùng tức thời để chặn gửi dồn, không ghi vào kho.
 */
const ORIGINS = ['https://vccp-vietnam.github.io', 'https://vietkids-english.github.io']; // tên GitHub cũ và mới
const str = (x, max) => String(x ?? '').slice(0, max);
const int = (x) => Math.trunc(Number(x)) || 0;

function statements(db, b, at) {
  const inst = str(b.inst, 20), beta = int(b.beta), prov = str(b.prov, 40), v = str(b.v, 20), os = str(b.os, 10);
  // Đếm không mã máy: chỉ cộng vào số đếm của ngày.
  if (b.kind === 'count')
    return /^\d{4}-\d\d-\d\d$/.test(b.day) ? [db.prepare('INSERT INTO counts VALUES (?,?,?,?,?,?,1) ON CONFLICT(day,beta,isnew,os,lang,v) DO UPDATE SET n=n+1')
      .bind(b.day, beta, int(b.isnew) ? 1 : 0, os, str(b.lang, 5), v)] : null;
  if (!/^[a-z0-9]{6,20}$/.test(inst)) return null;
  if (b.kind === 'ping')
    return [db.prepare('INSERT OR REPLACE INTO pings VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(inst, str(b.day, 10), beta, str(b.first, 10), prov, int(b.share), v, os, int(b.w), int(b.installed), str(b.lang, 5), at)];
  if (b.kind === 'feedback')
    return [db.prepare('INSERT OR IGNORE INTO feedback VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .bind(inst, str(b.ts, 30), beta, int(b.rating), str(b.text, 2100), str(b.contact, 130), str(b.kids, 70), prov, v, os, at)];
  if (b.kind === 'events' && Array.isArray(b.events) && b.events.length && b.events.length <= 100) {
    const q = db.prepare('INSERT OR IGNORE INTO events VALUES (?,?,?,?,?,?,?,?,?,?)');
    return b.events.map(({ t, ts, c, ...rest }) => q.bind(inst, str(ts, 30), str(t, 20), str(c, 6), beta, prov, v, os, str(JSON.stringify(rest), 1000), at));
  }
  return null;
}

export default {
  async fetch(req, env) {
    const out = (text, status = 200) => new Response(text, { status, headers: { 'Content-Type': 'text/plain;charset=utf-8', 'Access-Control-Allow-Origin': '*' } });
    if (req.method !== 'POST') return out('VietKids English');
    if (!ORIGINS.includes(req.headers.get('Origin')) || /Headless/.test(req.headers.get('User-Agent') ?? '')) return out('skip');
    try {
      const { success } = await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'x' });
      if (!success) return out('slow', 429);
      const raw = await req.text();
      if (raw.length > 40000) return out('bad', 400);
      let q;
      try { q = statements(env.DB, JSON.parse(raw), new Date().toISOString()); } catch { q = null; }
      if (!q) return out('bad', 400);
      await env.DB.batch(q);
      return out('ok');
    } catch { return out('err', 500); }
  },
};
