/**
 * M16 · Tiến độ học tập (bố mẹ đồng ý mới gửi) + góp ý của phụ huynh.
 *
 * Nguyên tắc (NĐ 13/2023, dữ liệu trẻ em):
 * - Mặc định TẮT. Chỉ gửi khi bố mẹ bật trong Sổ liên lạc (sau cổng PIN). Tắt là ngừng gửi và xóa hàng đợi.
 * - Không gửi tên, ngày sinh, giọng nói, chữ con gõ. Máy và con chỉ là mã ngẫu nhiên (inst, c1, c2…).
 * - Chỉ gửi: bài nào mở/xong, điểm, số phút, chỗ con bỏ cuộc, loại máy, phiên bản app.
 * - Góp ý chỉ gửi khi bố mẹ tự bấm Gửi (có thể để lại liên hệ nếu muốn được trả lời).
 * Dữ liệu đổ về kho riêng của chủ app trên Cloudflare (xem tools/insights/).
 */
import { on, coreInfo, APP_VERSION } from '../../core';
import { isOn } from '../../core/flags';
import { getChild } from '../m07-profiles';

/** Địa chỉ nhận dữ liệu (Cloudflare Worker). Trống = chưa mở, app không gửi gì. */
export const INSIGHTS_URL = 'https://vietkids-english-insights.tsphuc.workers.dev';
let url = INSIGHTS_URL;
/** Chỉ dùng khi thử. */
export function _setUrl(u: string) { url = u; }

export interface Ev { t: string; ts: string; [k: string]: string | number | boolean | null | undefined }
interface Store { consent: boolean; asked: boolean; inst: string; kids: Record<string, string>; q: Ev[]; sent: number; prov?: string; first?: string; pinged?: string; counted?: string }

const MAX_Q = 400;
const beta = () => coreInfo()?.beta ?? /\/beta\//.test(location.pathname);
const KEY = () => `vk${beta() ? '-beta' : ''}-insights`;
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 10);

export function load(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY()) ?? 'null');
    if (s && typeof s.inst === 'string') return { consent: false, asked: false, kids: {}, q: [], sent: 0, ...s };
  } catch { /* hỏng thì làm lại */ }
  // Lưu ngay: chưa lưu thì lần gọi sau ra mã khác, một máy bị đếm thành hai.
  const s: Store = { consent: false, asked: false, inst: rid(), kids: {}, q: [], sent: 0, first: new Date().toISOString().slice(0, 10) };
  save(s);
  return s;
}
function save(s: Store) { try { localStorage.setItem(KEY(), JSON.stringify(s)); } catch { /* đầy bộ nhớ */ } }

export const enabled = () => !!url;
export const consent = () => load().consent;
export const asked = () => load().asked;

/** Bố mẹ bật/tắt. Tắt thì xóa hàng đợi chưa gửi. */
export function setConsent(v: boolean) {
  const s = load();
  s.consent = v; s.asked = true;
  if (!v) s.q = [];
  save(s);
  if (v) track('consent', {});
}
export function markAsked() { const s = load(); s.asked = true; save(s); }

/** Mã ẩn danh của một con trong máy này: c1, c2… */
function kid(s: Store, childId?: string): string | undefined {
  if (!childId) return undefined;
  return (s.kids[childId] ??= `c${Object.keys(s.kids).length + 1}`);
}

/** Ghi một sự kiện (chỉ khi bố mẹ đã đồng ý). */
export function track(t: string, data: Record<string, any> & { childId?: string }) {
  const s = load();
  if (!s.consent || !enabled()) return;
  const { childId, ...rest } = data;
  s.q.push({ t, ts: new Date().toISOString(), c: kid(s, childId), ...rest });
  if (s.q.length > MAX_Q) s.q = s.q.slice(-MAX_Q);
  save(s);
}

/** Thông tin máy chung (không định danh). */
export function device(): Record<string, string | number> {
  const ua = navigator.userAgent;
  const os = /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : /Windows/.test(ua) ? 'windows' : /Mac/.test(ua) ? 'mac' : 'other';
  const standalone = matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone;
  return { os, w: Math.round(innerWidth / 50) * 50, installed: standalone ? 1 : 0, lang: navigator.language.slice(0, 5) };
}

async function post(body: unknown): Promise<boolean> {
  if (!url) return false;
  try {
    // text/plain: trình duyệt gửi thẳng, không hỏi trước (preflight).
    // Phải đọc được chữ "ok" mới coi là đã nhận.
    const r = await fetch(url, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    return (await r.text()).trim() === 'ok';
  } catch { return false; }
}

let flushing = false;
/** Gửi hàng đợi (khi mở app, khi ẩn app). Mất mạng hay nơi nhận chưa báo "ok" thì giữ lại, để lần sau. */
export async function flush(): Promise<void> {
  const s = load();
  if (flushing || !s.consent || !enabled() || !s.q.length || !navigator.onLine) return;
  flushing = true;
  const batch = s.q.slice(0, 100);
  const ok = await post({ kind: 'events', inst: s.inst, prov: s.prov ?? '', v: APP_VERSION, beta: beta() ? 1 : 0, ...device(), events: batch });
  if (ok) { const n = load(); n.q = n.q.slice(batch.length); n.sent += batch.length; save(n); }
  flushing = false;
}

/** Chống gửi dồn (bấm liên tục hay bị lợi dụng làm spam): cách nhau ≥ 2 phút, tối đa 10 góp ý/ngày mỗi máy. */
export const FB_GAP_MS = 2 * 60_000;
export const FB_PER_DAY = 10;
const FB_KEY = () => `vk${beta() ? '-beta' : ''}-fb-log`;
function fbLog(): number[] {
  try { const a = JSON.parse(localStorage.getItem(FB_KEY()) ?? '[]'); return Array.isArray(a) ? a.filter((t) => typeof t === 'number' && t > Date.now() - 86_400_000) : []; } catch { return []; }
}
/** Số phút phải chờ trước khi gửi góp ý tiếp (0 = gửi được). */
export function feedbackWait(now = Date.now()): number {
  const log = fbLog();
  if (log.length >= FB_PER_DAY) return Math.ceil((Math.min(...log) + 86_400_000 - now) / 60_000);
  const last = Math.max(0, ...log);
  return last && now - last < FB_GAP_MS ? Math.ceil((last + FB_GAP_MS - now) / 60_000) : 0;
}
/** Làm sạch chữ trước khi gửi: bỏ ký tự điều khiển, cắt độ dài, chặn chữ đầu dòng bị bảng tính hiểu thành công thức. */
export function clean(x: string | undefined, max: number): string {
  const t = String(x ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, max);
  return /^[=+\-@\t\r]/.test(t) ? "'" + t : t;
}

/** Góp ý của bố mẹ: gửi ngay, không cần bật thống kê. 'wait' = vừa gửi, phải chờ (feedbackWait()). */
export async function sendFeedback(f: { rating: number; text: string; contact?: string; kids?: string }): Promise<boolean | 'wait'> {
  if (feedbackWait()) return 'wait';
  const s = load();
  const rating = Math.min(5, Math.max(0, Math.round(Number(f.rating) || 0)));
  const ok = await post({ kind: 'feedback', inst: s.inst, prov: s.prov ?? '', v: APP_VERSION, beta: beta() ? 1 : 0, ...device(), ts: new Date().toISOString(), rating, text: clean(f.text, 2000), contact: clean(f.contact, 120) || undefined, kids: f.kids ? clean(f.kids, 60) : undefined });
  if (ok) try { localStorage.setItem(FB_KEY(), JSON.stringify([...fbLog(), Date.now()])); } catch { /* đầy bộ nhớ */ }
  return ok;
}

/** Xem trước những gì sẽ gửi (minh bạch cho bố mẹ). */
export function preview(): Ev[] { return load().q.slice(-20); }

const seen = new Set<string>();
/** 34 tỉnh, thành phố (sau sáp nhập 1/7/2025) + nước ngoài. Bố mẹ chọn, không bắt buộc. */
export const PROVINCES = ['Hà Nội', 'TP. Hồ Chí Minh', 'Hải Phòng', 'Đà Nẵng', 'Cần Thơ', 'Huế',
  'An Giang', 'Bắc Ninh', 'Cà Mau', 'Cao Bằng', 'Đắk Lắk', 'Điện Biên', 'Đồng Nai', 'Đồng Tháp', 'Gia Lai', 'Hà Tĩnh', 'Hưng Yên',
  'Khánh Hòa', 'Lai Châu', 'Lâm Đồng', 'Lạng Sơn', 'Lào Cai', 'Nghệ An', 'Ninh Bình', 'Phú Thọ', 'Quảng Ngãi', 'Quảng Ninh',
  'Quảng Trị', 'Sơn La', 'Tây Ninh', 'Thái Nguyên', 'Thanh Hóa', 'Tuyên Quang', 'Vĩnh Long', 'Nước ngoài'];
export const province = () => load().prov ?? '';
export function setProvince(p: string) { const s = load(); s.prov = p || undefined; s.pinged = undefined; save(s); void ping(); }

/**
 * Đếm số máy dùng app (mỗi máy tối đa 1 lần/ngày): chỉ mã máy ngẫu nhiên, ngày cài, tỉnh (nếu bố mẹ chọn),
 * loại máy, phiên bản. Không có thông tin gì của con, nên gửi cả khi bố mẹ chưa bật chia sẻ tiến độ.
 */
let pinging = false;
export async function ping(): Promise<void> {
  if (isOn('anonCount')) return count();
  const s = load();
  const day = new Date().toISOString().slice(0, 10);
  if (pinging || !enabled() || s.pinged === day || !navigator.onLine) return;
  pinging = true;
  const ok = await post({ kind: 'ping', inst: s.inst, v: APP_VERSION, beta: beta() ? 1 : 0, ...device(), first: s.first ?? day, prov: s.prov ?? '', share: s.consent ? 1 : 0, day });
  if (ok) { const n = load(); n.pinged = day; n.first ??= day; save(n); }
  pinging = false;
}

/**
 * Đếm không mã máy (cờ `anonCount`): mỗi máy mỗi ngày gửi một lần đúng ngày, máy mới hay cũ,
 * Android/iPhone, ngôn ngữ, bản. Không gửi mã máy, tên, tuổi, bài học, điểm.
 */
async function count(): Promise<void> {
  const s = load();
  const day = new Date().toISOString().slice(0, 10);
  if (pinging || !enabled() || s.counted === day || !navigator.onLine) return;
  pinging = true;
  const { os, lang } = device();
  const ok = await post({ kind: 'count', day, isnew: s.counted || s.pinged ? 0 : 1, os, lang, v: APP_VERSION, beta: beta() ? 1 : 0 });
  if (ok) { const n = load(); n.counted = day; save(n); }
  pinging = false;
}

let started = false;
/** App gọi một lần khi mở: nghe sự kiện học, gửi định kỳ. */
export function startInsights(): () => void {
  if (started) return () => {};
  started = true;
  const offs = [
    on('study:done', (e) => track('lesson', { childId: e.childId, id: e.lessonId, strand: e.strand, score: Math.round(e.score * 100) / 100, min: e.minutes })),
    on('lesson:done', (e) => track('stars', { childId: e.childId, id: e.lessonId, stars: e.stars })),
    on('story:read', (e) => track('story', { childId: e.childId, id: e.storyId })),
    on('listen:minutes', (e) => track('listen', { childId: e.childId, min: e.minutes })),
    on('child:selected', async (e) => { if (!e.id || seen.has(e.id)) return; seen.add(e.id); const c = await getChild(e.id); if (c) track('kid', { childId: c.id, grade: c.grade, level: c.level, placed: c.placedAt ? 1 : 0 }); }),
    on('child:changed', async (e) => { if (e.what !== 'placed') return; const c = await getChild(e.id); if (c) track('placed', { childId: c.id, grade: c.grade, level: c.level }); }),
    on('route:changed', (e) => track('screen', { p: e.path.replace(/\/c[a-z0-9]{10,}$/, '/:id') })),
    on('activity:giveup', (e) => track('giveup', { id: e.activity, type: e.type, at: location.hash.slice(1, 60) })),
    on('lesson:quit', (e) => track('quit', { at: e.where, i: e.index, n: e.total })),
  ];
  track('open', {});
  setTimeout(ping, 3000);
  setTimeout(flush, 5000);
  const t = setInterval(flush, 5 * 60_000);
  const vis = () => document.visibilityState === 'hidden' && flush();
  document.addEventListener('visibilitychange', vis);
  return () => { offs.forEach((o) => o()); clearInterval(t); document.removeEventListener('visibilitychange', vis); started = false; };
}
