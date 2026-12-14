/**
 * M17 · Tủ quà: con tích "ngọc chăm chỉ" 💎 khi học, đổi quà trong Tủ quà, quà về Tủ của con.
 * Quà chia 5 bậc, bậc cao vừa đắt vừa cần "Cấp chăm chỉ" (số ngày đã học) — học dồn một ngày không với tới,
 * phải học đều nhiều ngày. Bố mẹ thêm được "quà thật" (đi công viên, ăn kem…) trong Sổ liên lạc.
 * Dữ liệu nằm trong kho rewards (bản ghi 'gift:<childId>' và '_family-gifts'), nên có trong sao lưu/chuyển máy.
 */
import { db, emit, on } from '../../core';

export interface Owned { id: string; at: string }
export interface GiftState {
  childId: string; // 'gift:<id>'
  gems: number;
  earned: number;
  /** Các ngày con có học (YYYY-MM-DD, giữ 400 ngày gần nhất) — tính Cấp chăm chỉ. */
  days: string[];
  streak: number;
  lastDay: string | null;
  owned: Owned[];
  /** Quà thật đã đổi, chờ bố mẹ trao. */
  pending: Owned[];
  /** Quà thật bố mẹ đã trao. */
  delivered: Owned[];
  /** Nhật ký gần đây (để con thấy vì sao được ngọc). */
  log: { at: string; gems: number; why: string }[];
  listenCarry: number;
}

export interface Gift { id: string; icon: string; en: string; vi: string; tier: 1 | 2 | 3 | 4 | 5; price: number; level: number }
export interface FamilyGift { id: string; icon: string; name: string; price: number; level: number }

/** Cấp chăm chỉ theo SỐ NGÀY đã học (không phải số bài). */
export const LEVELS = [
  { n: 1, days: 0, icon: '🌱', en: 'Seed', vi: 'Hạt mầm' },
  { n: 2, days: 3, icon: '🌿', en: 'Sprout', vi: 'Chồi non' },
  { n: 3, days: 7, icon: '🍀', en: 'Leaf', vi: 'Lá xanh' },
  { n: 4, days: 14, icon: '🌸', en: 'Blossom', vi: 'Nụ hoa' },
  { n: 5, days: 30, icon: '🍎', en: 'Fruit', vi: 'Trái ngọt' },
  { n: 6, days: 60, icon: '🌳', en: 'Big Tree', vi: 'Cây lớn' },
  { n: 7, days: 100, icon: '🌟', en: 'Legend', vi: 'Huyền thoại' },
] as const;

export const TIERS = { 1: { en: 'Bronze', vi: 'Đồng', color: '#E0A070' }, 2: { en: 'Silver', vi: 'Bạc', color: '#C8D6E8' }, 3: { en: 'Gold', vi: 'Vàng', color: '#FFD66B' }, 4: { en: 'Diamond', vi: 'Kim cương', color: '#7DF9FF' }, 5: { en: 'Legend', vi: 'Huyền thoại', color: '#FF7BE5' } } as const;

/** Quà trong tủ: giá tăng dần, bậc cao cần cấp chăm chỉ cao. */
export const GIFTS: Gift[] = [
  { id: 'balloon', icon: '🎈', en: 'Balloon', vi: 'Bóng bay', tier: 1, price: 30, level: 1 },
  { id: 'lollipop', icon: '🍭', en: 'Lollipop', vi: 'Kẹo mút', tier: 1, price: 40, level: 1 },
  { id: 'chick', icon: '🐣', en: 'Baby chick', vi: 'Gà con', tier: 1, price: 50, level: 1 },
  { id: 'ball', icon: '⚽', en: 'Ball', vi: 'Quả bóng', tier: 1, price: 60, level: 1 },
  { id: 'teddy', icon: '🧸', en: 'Teddy bear', vi: 'Gấu bông', tier: 2, price: 120, level: 2 },
  { id: 'kite', icon: '🪁', en: 'Kite', vi: 'Cánh diều', tier: 2, price: 150, level: 2 },
  { id: 'paints', icon: '🎨', en: 'Paint box', vi: 'Hộp màu', tier: 2, price: 180, level: 2 },
  { id: 'goldfish', icon: '🐠', en: 'Goldfish', vi: 'Cá vàng', tier: 2, price: 220, level: 2 },
  { id: 'bike', icon: '🚲', en: 'Bicycle', vi: 'Xe đạp', tier: 3, price: 350, level: 3 },
  { id: 'guitar', icon: '🎸', en: 'Guitar', vi: 'Đàn ghi-ta', tier: 3, price: 420, level: 3 },
  { id: 'bunny', icon: '🐰', en: 'Bunny', vi: 'Thỏ con', tier: 3, price: 500, level: 3 },
  { id: 'telescope', icon: '🔭', en: 'Telescope', vi: 'Kính thiên văn', tier: 3, price: 600, level: 4 },
  { id: 'unicorn', icon: '🦄', en: 'Unicorn', vi: 'Kỳ lân', tier: 4, price: 900, level: 4 },
  { id: 'dolphin', icon: '🐬', en: 'Dolphin', vi: 'Cá heo', tier: 4, price: 1100, level: 5 },
  { id: 'rocket', icon: '🚀', en: 'Rocket', vi: 'Tên lửa', tier: 4, price: 1400, level: 5 },
  { id: 'carousel', icon: '🎠', en: 'Carousel', vi: 'Vòng quay ngựa gỗ', tier: 4, price: 1700, level: 5 },
  { id: 'crown-pu', icon: '👑', en: "Pu's crown", vi: 'Vương miện của Pu', tier: 5, price: 2500, level: 6 },
  { id: 'castle', icon: '🏰', en: 'Sky castle', vi: 'Lâu đài trên mây', tier: 5, price: 3200, level: 6 },
  { id: 'golden-lucky', icon: '🐉', en: 'Golden Lucky', vi: 'Lucky hoàng kim', tier: 5, price: 4000, level: 7 },
  { id: 'rainbow', icon: '🌈', en: 'Magic rainbow', vi: 'Cầu vồng thần kỳ', tier: 5, price: 5000, level: 7 },
];

/** Ngọc mỗi việc. */
export const EARN = { step: 3, perStar: 10, story: 10, listen10: 5, dailyGoal: 20 } as const;
/** Học liền mạch nhiều ngày thì thưởng ngày nhân lên. */
export function streakBonus(streak: number): number {
  return streak >= 14 ? 3 : streak >= 7 ? 2 : streak >= 3 ? 1.5 : 1;
}

export const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayDiff = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00') - Date.parse(a + 'T00:00:00')) / 86_400_000);
const key = (childId: string) => 'gift:' + childId;
const blank = (childId: string): GiftState => ({ childId: key(childId), gems: 0, earned: 0, days: [], streak: 0, lastDay: null, owned: [], pending: [], delivered: [], log: [], listenCarry: 0 });

export async function getGifts(childId: string): Promise<GiftState> {
  return { ...blank(childId), ...((await db.get<GiftState>('rewards', key(childId))) ?? {}) };
}

export function levelOf(daysCount: number) {
  let cur: (typeof LEVELS)[number] = LEVELS[0];
  for (const l of LEVELS) if (daysCount >= l.days) cur = l;
  const next = LEVELS.find((l) => l.days > daysCount) ?? null;
  return { cur, next };
}

let chain: Promise<unknown> = Promise.resolve();
function update(childId: string, fn: (s: GiftState) => void): Promise<GiftState> {
  const p = chain.then(async () => {
    const s = await getGifts(childId);
    fn(s);
    s.log = s.log.slice(-30);
    await db.put('rewards', s);
    emit('gifts:changed', { childId });
    return s;
  });
  chain = p.catch(() => {});
  return p;
}

/** Cộng ngọc + ghi ngày học. Lần học đầu tiên trong ngày: thưởng mục tiêu ngày × chuỗi ngày. */
export function earn(childId: string, gems: number, why: string, day = ymd()): Promise<GiftState> {
  return update(childId, (s) => {
    if (s.lastDay !== day) {
      s.streak = s.lastDay && dayDiff(s.lastDay, day) === 1 ? s.streak + 1 : 1;
      s.lastDay = day;
      if (!s.days.includes(day)) s.days = [...s.days, day].slice(-400);
      const bonus = Math.round(EARN.dailyGoal * streakBonus(s.streak));
      s.gems += bonus; s.earned += bonus;
      s.log.push({ at: day, gems: bonus, why: s.streak > 1 ? `Học ${s.streak} ngày liền` : 'Học hôm nay' });
    }
    if (gems > 0) { s.gems += gems; s.earned += gems; s.log.push({ at: day, gems, why }); }
  });
}

export type BuyResult = 'ok' | 'gems' | 'level' | 'owned';
export function canBuy(s: GiftState, g: { id: string; price: number; level: number }, family = false): BuyResult {
  if (!family && s.owned.some((o) => o.id === g.id)) return 'owned';
  if (levelOf(s.days.length).cur.n < g.level) return 'level';
  if (s.gems < g.price) return 'gems';
  return 'ok';
}
export async function buy(childId: string, g: Gift | FamilyGift, family = false): Promise<BuyResult> {
  let res: BuyResult = 'ok';
  await update(childId, (s) => {
    res = canBuy(s, g, family);
    if (res !== 'ok') return;
    s.gems -= g.price;
    const o = { id: g.id, at: new Date().toISOString() };
    if (family) s.pending.push(o); else s.owned.push(o);
  });
  return res;
}
/** Bố mẹ đã trao quà thật. */
export function deliver(childId: string, index: number) {
  return update(childId, (s) => { const [o] = s.pending.splice(index, 1); if (o) s.delivered.push({ id: o.id, at: new Date().toISOString() }); });
}

// --- Quà thật của gia đình (bố mẹ đặt) ---
const FAM = '_family-gifts';
export async function familyGifts(): Promise<FamilyGift[]> {
  return ((await db.get<{ childId: string; list: FamilyGift[] }>('rewards', FAM))?.list ?? []);
}
export async function saveFamilyGifts(list: FamilyGift[]) {
  await db.put('rewards', { childId: FAM, list });
  emit('gifts:changed', { childId: FAM });
}
/** Gợi ý quà thật cho bố mẹ (sửa được). */
export const FAMILY_IDEAS: Omit<FamilyGift, 'id'>[] = [
  { icon: '🍦', name: 'Một cây kem', price: 150, level: 2 },
  { icon: '📚', name: 'Một cuốn truyện mới', price: 400, level: 3 },
  { icon: '🎡', name: 'Đi công viên cuối tuần', price: 800, level: 4 },
  { icon: '🎁', name: 'Món đồ chơi con thích', price: 1500, level: 5 },
];

let started = false;
/** App gọi một lần: nghe sự kiện học để cộng ngọc. */
export function startGifts(): () => void {
  if (started) return () => {};
  started = true;
  const offs = [
    // Chỉ sao MỚI (lần đầu hoặc phá kỷ lục) mới ra ngọc: làm lại bài cũ để "cày" không được.
    on('lesson:done', (e) => earn(e.childId, e.stars * EARN.perStar, e.stars ? `${e.stars} ⭐ bài mới` : 'Ôn bài')),
    // Mỗi bước học MỚI xong: +3 (bé nhỏ thấy ngọc ngay, không phải đợi xong cả bài).
    on('step:done', (e) => earn(e.childId, e.first ? EARN.step : 0, 'Xong một bước mới')),
    on('story:read', (e) => earn(e.childId, EARN.story, 'Đọc xong truyện')),
    on('listen:minutes', (e) => update(e.childId, (s) => {
      s.listenCarry += e.minutes;
      const n = Math.floor(s.listenCarry / 10);
      if (n > 0) { s.listenCarry -= n * 10; s.gems += n * EARN.listen10; s.earned += n * EARN.listen10; s.log.push({ at: ymd(), gems: n * EARN.listen10, why: `Nghe ${n * 10} phút` }); }
    })),
    on('child:changed', (e) => { if (e.what === 'removed') void db.del('rewards', key(e.id)); }),
  ];
  return () => { offs.forEach((o) => o()); started = false; };
}

declare module '../../core/events' {
  interface CoreEvents {
    'gifts:changed': { childId: string };
  }
}
