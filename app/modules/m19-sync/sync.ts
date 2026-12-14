/**
 * M19 · Mã gia đình: đồng bộ hai chiều tiến độ học giữa các trình duyệt/máy (Chrome, Brave, Safari,
 * biểu tượng ngoài màn hình, máy tính bảng…) mà không cần đăng nhập.
 *
 * - Mã gia đình: "VK-XXXX-XXXX-XXXX" (12 ký tự trong 31 chữ/số dễ đọc ≈ 59 bit, không đoán được).
 * - Máy chủ chỉ thấy MÃ BĂM của mã (SHA-256) và một gói đã MÃ HÓA AES-GCM bằng chính mã đó
 *   (cùng cách đóng gói với mã sao lưu M13). Chủ bảng tính cũng không đọc được tên con, PIN… bên trong.
 *   PIN vốn chỉ lưu dạng băm PBKDF2, không bao giờ có PIN thô.
 * - Mỗi lần đồng bộ: lấy bản trên máy chủ → hòa trộn với máy này (merge.ts, không mất tiến độ) →
 *   ghi lại máy này nếu có gì mới → gửi lên nếu máy chủ thiếu. Hai máy gửi cùng lúc: máy chủ trả "xung đột"
 *   kèm bản mới nhất, máy gửi sau hòa trộn lại rồi gửi tiếp.
 * - Máy chủ: Apps Script của chủ app (cùng địa chỉ với Tiến độ học tập/Góp ý), xem tools/insights/Code.gs.
 */
import { db, emit, on, coreInfo, loadSettings } from '../../core';
import { seal, open } from '../m13-parent/transfer';
import { INSIGHTS_URL } from '../m16-insights/insights';
import { mergeDumps, sameData, unifyChildren, GONE } from './merge';

export const SYNC_URL = INSIGHTS_URL;
let url = SYNC_URL;
/** Chỉ dùng khi thử. */
export function _setUrl(u: string) { url = u; }
/** Gói lớn nhất máy chủ nhận (ký tự). */
export const MAX_PACKED = 1_500_000;

const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ 0/O, 1/I/L cho khỏi nhầm
const beta = () => coreInfo()?.beta ?? /\/beta\//.test(location.pathname);
const KEY = () => `vk${beta() ? '-beta' : ''}-sync`;

export interface SyncState { code: string; rev: number; at: string | null; err: string | null; joinedAt: string }

export function newCode(): string {
  const r = crypto.getRandomValues(new Uint8Array(12));
  const s = Array.from(r, (b) => ALPHA[b % ALPHA.length]).join('');
  return `VK-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}
/** Chuẩn hóa mã bố mẹ gõ/dán (chữ thường, thiếu gạch, dư khoảng trắng, có/không "VK"). Sai → null. */
export function normCode(input: string): string | null {
  let t = (input ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (t.length === 14 && t.startsWith('VK')) t = t.slice(2);
  if (t.length !== 12 || [...t].some((c) => !ALPHA.includes(c))) return null;
  return `VK-${t.slice(0, 4)}-${t.slice(4, 8)}-${t.slice(8)}`;
}
/** Mã băm gửi máy chủ (máy chủ không biết mã gốc). */
export async function idOf(code: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('vietkids-family:' + code));
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
}
/** Link mở thẳng màn "Nhập Mã gia đình" (để gửi qua Zalo / in thành QR). */
export function joinLink(code: string): string {
  return location.origin + (import.meta.env?.BASE_URL ?? '/') + '#/join/' + code;
}

export function state(): SyncState | null {
  try { const s = JSON.parse(localStorage.getItem(KEY()) ?? 'null'); return s && normCode(s.code) ? s : null; } catch { return null; }
}
function save(s: SyncState | null) {
  if (s) localStorage.setItem(KEY(), JSON.stringify(s)); else localStorage.removeItem(KEY());
  emit('sync:changed', { on: !!s, at: s?.at ?? null, err: s?.err ?? null });
}
export const isOn = () => !!state();

// ---------- máy chủ ----------
interface Reply { ok: boolean; rev?: number; data?: string; error?: string }
export class SyncError extends Error { constructor(public kind: 'offline' | 'server' | 'notfound' | 'exists' | 'slow' | 'big' | 'code', msg: string) { super(msg); } }

async function call(body: Record<string, unknown>): Promise<Reply> {
  if (!url) throw new SyncError('server', 'Máy chủ đồng bộ chưa được cấu hình.');
  let res: Response;
  try {
    // text/plain: Apps Script nhận được mà không cần hỏi trước (CORS preflight).
    res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kind: 'sync', v: 1, ...body }) });
  } catch { throw new SyncError('offline', 'Chưa có mạng, sẽ đồng bộ khi có mạng.'); }
  const t = await res.text().catch(() => '');
  let r: Reply;
  try { r = JSON.parse(t); } catch { throw new SyncError('server', 'Máy chủ đồng bộ chưa sẵn sàng (cần cập nhật Apps Script).'); }
  if (!r.ok && r.error === 'slow') throw new SyncError('slow', 'Máy chủ đang bận, thử lại sau ít phút.');
  if (!r.ok && r.error !== 'conflict') throw new SyncError('server', 'Máy chủ báo lỗi: ' + (r.error ?? 'không rõ'));
  return r;
}
const pull = async (id: string) => call({ op: 'pull', id });
async function push(id: string, base: number, data: string) {
  if (data.length > MAX_PACKED) throw new SyncError('big', 'Dữ liệu quá lớn để đồng bộ, hãy dùng Sao lưu.');
  return call({ op: 'push', id, base, data });
}

// ---------- đồng bộ ----------
let running: Promise<SyncState> | null = null;
let applying = false;

/** Một lượt hòa trộn với máy chủ. mustExist: đang nhập mã từ máy khác (mã phải có sẵn). */
async function round(code: string, opts: { mustExist?: boolean; mustBeNew?: boolean } = {}): Promise<number> {
  const id = await idOf(code);
  let r = await pull(id);
  if (opts.mustExist && !r.rev) throw new SyncError('notfound', 'Không tìm thấy Mã gia đình này. Kiểm tra lại từng chữ trên máy cũ.');
  if (opts.mustBeNew && r.rev) throw new SyncError('exists', 'Mã trùng, hãy tạo mã khác.');
  for (let i = 0; i < 4; i++) {
    const remote = r.rev && r.data ? await open<db.Dump>(r.data, code).catch(() => { throw new SyncError('code', 'Mã gia đình không mở được dữ liệu.'); }) : null;
    const orig = await db.dumpAll();
    const local = opts.mustExist && remote ? unifyChildren(orig, remote) : orig;
    const merged = remote ? mergeDumps(local, remote) : local;
    if (remote && !sameData(merged, orig)) {
      applying = true;
      try { await db.restoreAll(merged, 'sync'); await loadSettings(true); } finally { applying = false; }
    }
    if (remote && sameData(merged, remote)) return r.rev ?? 0;
    const w = await push(id, r.rev ?? 0, await seal(merged, code));
    if (w.ok) return w.rev ?? (r.rev ?? 0) + 1;
    r = w; // xung đột: máy khác vừa gửi → hòa trộn với bản mới nhất rồi gửi lại
  }
  throw new SyncError('server', 'Nhiều máy đang gửi cùng lúc, thử lại sau.');
}

function finish(s: SyncState, p: Promise<number>): Promise<SyncState> {
  return p.then(
    (rev) => { const n = { ...s, rev, at: new Date().toISOString(), err: null }; if (state()) save(n); dirty = false; return n; },
    (e) => { if (state()) save({ ...s, err: e instanceof SyncError ? e.message : String(e?.message ?? e) }); throw e; },
  );
}

/** Đồng bộ ngay (nếu đã bật). Gọi nhiều lần cùng lúc chỉ chạy một. */
export function syncNow(): Promise<SyncState | null> {
  const s = state();
  if (!s) return Promise.resolve(null);
  if (running) return running;
  running = finish(s, round(s.code)).finally(() => { running = null; });
  return running;
}

/** Bật Mã gia đình lần đầu trên máy này (tạo mã mới, gửi dữ liệu lên). */
export async function createFamily(): Promise<SyncState> {
  for (let i = 0; i < 3; i++) {
    const code = newCode();
    try {
      const rev = await round(code, { mustBeNew: true });
      const s: SyncState = { code, rev, at: new Date().toISOString(), err: null, joinedAt: new Date().toISOString() };
      save(s);
      return s;
    } catch (e) { if (!(e instanceof SyncError && e.kind === 'exists')) throw e; }
  }
  throw new SyncError('server', 'Không tạo được mã, thử lại.');
}

/** Nhập mã từ máy/trình duyệt khác: hòa trộn dữ liệu hai bên (máy mới chưa có gì thì nhận toàn bộ). Trả số hồ sơ con. */
export async function joinFamily(input: string): Promise<number> {
  const code = normCode(input);
  if (!code) throw new SyncError('code', 'Mã gia đình gồm VK và 12 chữ/số, ví dụ VK-7K3P-M2QX-9HDA.');
  const rev = await round(code, { mustExist: true });
  save({ code, rev, at: new Date().toISOString(), err: null, joinedAt: new Date().toISOString() });
  return (await db.all('children')).length;
}

/** Tắt trên máy này (dữ liệu vẫn ở máy, các máy khác vẫn đồng bộ với nhau). */
export function leaveFamily() { save(null); }

// ---------- tự đồng bộ ----------
let dirty = false;
let timer: ReturnType<typeof setTimeout> | null = null;
/** Có thay đổi: gom lại, 15 giây sau mới gửi một lần. */
export function schedule(ms = 15_000) {
  if (!isOn() || applying) return;
  dirty = true;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; syncNow().catch(() => {}); }, ms);
}

/** Ghi "bia mộ" khi xóa hồ sơ con, để máy khác không hồi sinh hồ sơ đó. */
export async function markGone(childId: string) {
  const row = (await db.get<{ childId: string; ids: Record<string, string> }>('rewards', GONE)) ?? { childId: GONE, ids: {} };
  row.ids[childId] = new Date().toISOString();
  await db.put('rewards', row);
}

let started = false;
/** Gọi một lần khi mở app. */
export function startSync(): () => void {
  if (started) return () => {};
  started = true;
  const offs = [
    ...(['lesson:done', 'step:done', 'reward:changed', 'gifts:changed', 'story:read', 'listen:minutes', 'settings:changed'] as const).map((n) => on(n as any, () => schedule())),
    on('child:changed', async (e) => { if (e.what === 'removed') await markGone(e.id); schedule(5_000); }),
    // Xóa sạch máy này: tắt đồng bộ ở đây (không kéo dữ liệu về lại).
    on('data:replaced', (e) => { if (e.reason === 'reset') leaveFamily(); else if (e.reason === 'restore') schedule(2_000); }),
  ];
  let last = 0;
  const vis = () => {
    if (!isOn()) return;
    if (document.visibilityState === 'visible' && Date.now() - last > 60_000) { last = Date.now(); syncNow().catch(() => {}); }
    if (document.visibilityState === 'hidden' && dirty) syncNow().catch(() => {});
  };
  document.addEventListener('visibilitychange', vis);
  if (isOn()) setTimeout(() => { last = Date.now(); syncNow().catch(() => {}); }, 1500);
  return () => { offs.forEach((f) => f()); document.removeEventListener('visibilitychange', vis); started = false; };
}

declare module '../../core/events' {
  interface CoreEvents {
    'sync:changed': { on: boolean; at: string | null; err: string | null };
  }
}
