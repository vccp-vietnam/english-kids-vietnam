/**
 * Hòa trộn dữ liệu gia đình của hai nơi (trình duyệt/máy) thành một — hàm thuần, không đụng kho.
 * Nguyên tắc: không bao giờ làm mất tiến độ. Điểm, sao, ngọc đã kiếm, số bài… lấy số CAO HƠN;
 * danh sách (huy hiệu, quà, ngày học, truyện) gộp hợp; thông tin sửa được (tên con, cài đặt, PIN) lấy bản sửa SAU CÙNG.
 * Hồ sơ con đã xóa ở một nơi được ghi "bia mộ" (_sync-gone trong kho rewards) để nơi kia không hồi sinh nó.
 */
import type { Dump } from '../../core/db';

export const GONE = '_sync-gone';
const FAM = '_family-gifts';
type Row = Record<string, any>;
type Gone = Record<string, string>;

const max = (a: any, b: any) => Math.max(Number(a) || 0, Number(b) || 0);
const later = (a?: string | null, b?: string | null) => ((a ?? '') >= (b ?? '') ? a : b) ?? null;
const minDate = (a?: string, b?: string) => (!a ? b ?? '' : !b ? a : a < b ? a : b);
const stamp = (r: Row | undefined, ...keys: string[]) => keys.map((k) => r?.[k]).find((v) => typeof v === 'string' && v) ?? '';
/** Bản mới hơn theo dấu thời gian (bằng nhau thì giữ a). */
const newer = <T extends Row>(a: T, b: T, ...keys: string[]): T => (stamp(b, ...keys) > stamp(a, ...keys) ? b : a);
function union<T>(a: T[] = [], b: T[] = [], key: (x: T) => string): T[] {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) if (!m.has(key(x))) m.set(key(x), x);
  return [...m.values()];
}
const keyOf = (r: Row, kp: string | string[]) => (Array.isArray(kp) ? kp.map((k) => r[k]).join('\u0001') : String(r[kp]));

function byKey(a: Row[], b: Row[], kp: string | string[], fn: (x: Row, y: Row) => Row): Row[] {
  const m = new Map<string, Row>();
  for (const x of a) m.set(keyOf(x, kp), x);
  for (const y of b) { const k = keyOf(y, kp); const x = m.get(k); m.set(k, x ? fn(x, y) : y); }
  return [...m.values()];
}

export function mergeProgress(a: Row, b: Row): Row {
  const steps: Record<string, number> = { ...a.steps };
  for (const [k, v] of Object.entries(b.steps ?? {})) steps[k] = max(steps[k], v);
  const last = (b.lastDoneAt ?? '') > (a.lastDoneAt ?? '') ? b : a;
  return {
    ...last, stars: max(a.stars, b.stars), bestScore: max(a.bestScore, b.bestScore), tries: max(a.tries, b.tries), steps,
    firstDoneAt: minDate(a.firstDoneAt, b.firstDoneAt), lastDoneAt: later(a.lastDoneAt, b.lastDoneAt) ?? '',
  };
}

export function mergeVocab(a: Row, b: Row): Row {
  const n = newer(a, b, 'lastAt', 'addedAt');
  return { ...n, right: max(a.right, b.right), wrong: max(a.wrong, b.wrong), addedAt: minDate(a.addedAt, b.addedAt) };
}

export function mergeDay(a: Row, b: Row): Row {
  const min: Row = {};
  for (const k of new Set([...Object.keys(a.min ?? {}), ...Object.keys(b.min ?? {})])) min[k] = max(a.min?.[k], b.min?.[k]);
  // Danh sách bài trong ngày chỉ được thêm dần ở mỗi nơi: lấy danh sách dài hơn.
  const lessons = (b.lessons?.length ?? 0) > (a.lessons?.length ?? 0) ? b.lessons : a.lessons;
  const stories = [...new Set([...(a.stories ?? []), ...(b.stories ?? [])])];
  return { ...a, min, lessons: lessons ?? [], ...(stories.length ? { stories } : {}) };
}

/** Sao, huy hiệu, chuỗi ngày (M8). */
export function mergeRewards(a: Row, b: Row): Row {
  const l = (b.lastDay ?? '') > (a.lastDay ?? '') ? b : a;
  const out: Row = { ...a, ...b };
  for (const k of ['stars', 'lessonsDone', 'mathDone', 'listenMin', 'stories', 'bestStreak']) out[k] = max(a[k], b[k]);
  out.streak = l.streak ?? 0; out.lastDay = l.lastDay ?? null;
  out.badges = union(a.badges, b.badges, (x: Row) => x.id);
  return out;
}

/** Ngọc + tủ quà (M17). Ngọc còn = đã kiếm (cao hơn) − đã tiêu (cao hơn). */
export function mergeGifts(a: Row, b: Row): Row {
  const spent = max((a.earned ?? 0) - (a.gems ?? 0), (b.earned ?? 0) - (b.gems ?? 0));
  const earned = max(a.earned, b.earned);
  const l = (b.lastDay ?? '') > (a.lastDay ?? '') ? b : a;
  const ow = (x: Row) => `${x.id}@${x.at}`;
  const delivered = union(a.delivered, b.delivered, ow);
  // Quà thật đã trao ở nơi này thì nơi kia không còn "chờ trao" nữa (so theo thứ tự đổi).
  const pendingAll = union(a.pending, b.pending, ow);
  const nDelivered = new Map<string, number>();
  for (const d of delivered) nDelivered.set(d.id, (nDelivered.get(d.id) ?? 0) + 1);
  const nPending = new Map<string, number>();
  for (const s of [a, b]) { const c = new Map<string, number>(); for (const x of [...(s.pending ?? []), ...(s.delivered ?? [])]) c.set(x.id, (c.get(x.id) ?? 0) + 1); for (const [k, v] of c) nPending.set(k, Math.max(nPending.get(k) ?? 0, v)); }
  const pending: Row[] = [];
  const left = new Map<string, number>();
  for (const [k, v] of nPending) left.set(k, Math.max(0, v - (nDelivered.get(k) ?? 0)));
  for (const x of pendingAll.sort((p, q) => String(p.at).localeCompare(String(q.at)))) {
    const n = left.get(x.id) ?? 0;
    if (n > 0) { pending.push(x); left.set(x.id, n - 1); }
  }
  return {
    ...a, ...b, earned, gems: Math.max(0, earned - spent),
    days: [...new Set([...(a.days ?? []), ...(b.days ?? [])])].sort().slice(-400),
    streak: l.streak ?? 0, lastDay: l.lastDay ?? null,
    owned: union(a.owned, b.owned, (x: Row) => x.id), pending, delivered,
    log: union(a.log, b.log, (x: Row) => `${x.at}|${x.gems}|${x.why}`).sort((p: Row, q: Row) => String(p.at).localeCompare(String(q.at))).slice(-30),
    listenCarry: l.listenCarry ?? 0,
  };
}

function mergeRewardRow(a: Row, b: Row): Row {
  const id = String(a.childId);
  if (id === GONE) return { childId: GONE, ids: { ...b.ids, ...a.ids } };
  if (id === FAM) return { childId: FAM, list: union(a.list, b.list, (x: Row) => x.id) };
  if (id.startsWith('gift:')) return mergeGifts(a, b);
  return mergeRewards(a, b);
}

/** Cài đặt: bản sửa sau cùng (updatedAt), chủ đề yêu thích gộp, sao lưu lấy lần gần nhất. */
export function mergeSettings(a: Row | undefined, b: Row | undefined): Row | undefined {
  if (!a || !b) return a ?? b;
  const n = newer(a, b, 'updatedAt');
  return { ...n, flags: { ...(n === a ? b : a).flags, ...n.flags }, lastBackupAt: later(a.lastBackupAt, b.lastBackupAt) };
}

/** PIN, câu hỏi, mã khôi phục: bản đổi sau cùng. Số lần nhập sai/khóa tạm giữ của máy này. */
export function mergeParent(local: Row | undefined, remote: Row | undefined): Row | undefined {
  if (!local || !remote) return local ?? remote;
  const n = newer(local, remote, 'updatedAt');
  return { ...n, fails: local.fails, lockLevel: local.lockLevel, lockUntil: local.lockUntil, resetStartedAt: local.resetStartedAt };
}

const childOf = (store: string, r: Row): string => {
  if (store === 'children') return r.id;
  const c = String(r.childId ?? '');
  return store === 'rewards' && c.startsWith('gift:') ? c.slice(5) : c;
};

/** Gộp hai bản dữ liệu. local = máy đang chạy (giữ meta và trạng thái khóa PIN của máy này). */
export function mergeDumps(local: Dump, remote: Dump): Dump {
  const L = local.stores, R = remote.stores;
  const s: Record<string, Row[]> = {};
  const one = (x?: Row) => (x === undefined ? [] : [x]);
  s.meta = (L.meta ?? []) as Row[];
  s.parent = one(mergeParent(L.parent?.[0] as Row, R.parent?.[0] as Row));
  s.settings = one(mergeSettings(L.settings?.[0] as Row, R.settings?.[0] as Row));
  s.children = byKey(L.children as Row[] ?? [], R.children as Row[] ?? [], 'id', (a, b) => newer(a, b, 'updatedAt', 'placedAt', 'createdAt'));
  s.progress = byKey(L.progress as Row[] ?? [], R.progress as Row[] ?? [], ['childId', 'lessonId'], mergeProgress);
  s.vocab = byKey(L.vocab as Row[] ?? [], R.vocab as Row[] ?? [], ['childId', 'wordId'], mergeVocab);
  s.rewards = byKey(L.rewards as Row[] ?? [], R.rewards as Row[] ?? [], 'childId', mergeRewardRow);
  s.dailyLog = byKey(L.dailyLog as Row[] ?? [], R.dailyLog as Row[] ?? [], ['childId', 'date'], mergeDay);
  // Bỏ mọi dữ liệu của hồ sơ con đã xóa ở bất cứ đâu.
  const gone: Gone = (s.rewards.find((r) => r.childId === GONE)?.ids ?? {}) as Gone;
  if (Object.keys(gone).length)
    for (const k of ['children', 'progress', 'vocab', 'rewards', 'dailyLog']) s[k] = s[k].filter((r) => !(childOf(k, r) in gone));
  for (const k of Object.keys(L)) if (!(k in s)) s[k] = L[k] as Row[];
  return { app: 'vietkids', dataVersion: Math.max(local.dataVersion, remote.dataVersion), exportedAt: new Date().toISOString(), stores: s };
}

/** Chuỗi JSON ổn định (khóa xếp thứ tự ở mọi tầng). */
export function stable(x: unknown): string {
  if (Array.isArray(x)) return '[' + x.map(stable).join(',') + ']';
  if (x && typeof x === 'object') return '{' + Object.keys(x).sort().filter((k) => (x as Row)[k] !== undefined).map((k) => JSON.stringify(k) + ':' + stable((x as Row)[k])).join(',') + '}';
  return JSON.stringify(x) ?? 'null';
}
const LOCAL_ONLY = ['fails', 'lockLevel', 'lockUntil', 'resetStartedAt'];
/** So hai bản (bỏ qua meta, thời điểm xuất, trạng thái khóa PIN của từng máy) để biết có cần ghi/gửi không. */
export function sameData(a: Dump, b: Dump): boolean {
  const norm = (d: Dump) => Object.keys(d.stores).filter((k) => k !== 'meta').sort().map((k) => k + '=' + ((d.stores[k] ?? []) as Row[])
    .map((r) => stable(k === 'parent' ? Object.fromEntries(Object.entries(r).filter(([f]) => !LOCAL_ONLY.includes(f))) : r)).sort().join('|')).join('\n');
  return norm(a) === norm(b);
}

const nameKey = (n: unknown) => String(n ?? '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
/**
 * Lần đầu nhập Mã gia đình: con đã có hồ sơ CÙNG TÊN ở cả hai nơi (ví dụ "Su" ở Chrome và "Su" ở Brave)
 * thì coi là một bé: đổi mã hồ sơ của máy này theo bản trên máy chủ để tiến độ gộp vào một hồ sơ.
 */
export function unifyChildren(local: Dump, remote: Dump): Dump {
  const rKids = (remote.stores.children ?? []) as Row[];
  const lKids = (local.stores.children ?? []) as Row[];
  const lIds = new Set(lKids.map((c) => c.id));
  const map = new Map<string, string>();
  const used = new Set<string>();
  for (const c of lKids) {
    if (rKids.some((r) => r.id === c.id)) continue;
    const r = rKids.find((x) => !lIds.has(x.id) && !used.has(x.id) && nameKey(x.name) === nameKey(c.name));
    if (r) { map.set(c.id, r.id); used.add(r.id); }
  }
  if (!map.size) return local;
  const to = (id: string) => map.get(id) ?? id;
  const s: Record<string, unknown[]> = { ...local.stores };
  s.children = lKids.map((c) => ({ ...c, id: to(c.id) }));
  for (const k of ['progress', 'vocab', 'dailyLog']) s[k] = ((s[k] ?? []) as Row[]).map((r) => ({ ...r, childId: to(r.childId) }));
  s.rewards = ((s.rewards ?? []) as Row[]).map((r) => {
    const c = String(r.childId);
    return c.startsWith('gift:') ? { ...r, childId: 'gift:' + to(c.slice(5)) } : { ...r, childId: to(c) };
  });
  return { ...local, stores: s };
}
