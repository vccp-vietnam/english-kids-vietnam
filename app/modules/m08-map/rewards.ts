/** Phần thưởng (M8): sao, huy hiệu, chuỗi ngày, phút nghe. Nghe sự kiện từ các module khác. */
import { db, emit, on } from '../../core';

export interface Rewards {
  childId: string;
  stars: number;
  lessonsDone: number;
  mathDone: number;
  listenMin: number;
  stories: number;
  streak: number;
  bestStreak: number;
  lastDay: string | null;
  badges: { id: BadgeId; at: string }[];
}

export type BadgeId = 'first-step' | 'golden-ears' | 'bookworm' | 'little-mathematician' | 'hard-worker' | 'star-collector';
export const BADGES: Record<BadgeId, { icon: string; en: string; vi: string; how: string }> = {
  'first-step': { icon: '👣', en: 'First Step', vi: 'Bước đầu tiên', how: 'Xong bài đầu tiên' },
  'golden-ears': { icon: '👂', en: 'Golden Ears', vi: 'Đôi tai vàng', how: 'Nghe đủ 60 phút' },
  bookworm: { icon: '📚', en: 'Bookworm', vi: 'Mọt sách', how: 'Đọc 10 truyện' },
  'little-mathematician': { icon: '🧮', en: 'Little Mathematician', vi: 'Nhà toán học nhí', how: 'Xong 5 bài Toán' },
  'hard-worker': { icon: '🔥', en: 'Hard Worker', vi: 'Chăm chỉ', how: 'Học 7 ngày liền' },
  'star-collector': { icon: '🌟', en: 'Star Collector', vi: 'Nhà sưu tầm sao', how: 'Có 50 sao' },
};

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayDiff = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00') - Date.parse(a + 'T00:00:00')) / 86_400_000);

export const empty = (childId: string): Rewards => ({ childId, stars: 0, lessonsDone: 0, mathDone: 0, listenMin: 0, stories: 0, streak: 0, bestStreak: 0, lastDay: null, badges: [] });
export async function getRewards(childId: string): Promise<Rewards> {
  return { ...empty(childId), ...((await db.get<Rewards>('rewards', childId)) ?? {}) };
}

/** Cập nhật chuỗi ngày: hôm qua có học → +1, cách quãng → về 1. */
export function bumpStreak(r: Rewards, day: string): void {
  if (r.lastDay === day) return;
  r.streak = r.lastDay && dayDiff(r.lastDay, day) === 1 ? r.streak + 1 : 1;
  r.bestStreak = Math.max(r.bestStreak, r.streak);
  r.lastDay = day;
}

/** Huy hiệu mới đạt (chưa có). */
export function newBadges(r: Rewards): BadgeId[] {
  const has = new Set(r.badges.map((b) => b.id));
  const want: [BadgeId, boolean][] = [
    ['first-step', r.lessonsDone >= 1], ['golden-ears', r.listenMin >= 60], ['bookworm', r.stories >= 10],
    ['little-mathematician', r.mathDone >= 5], ['hard-worker', r.streak >= 7], ['star-collector', r.stars >= 50],
  ];
  return want.filter(([id, ok]) => ok && !has.has(id)).map(([id]) => id);
}

// Ghi lần lượt để hai sự kiện liền nhau không đè nhau
let chain: Promise<unknown> = Promise.resolve();
export function update(childId: string, fn: (r: Rewards) => void, day = today()): Promise<Rewards> {
  const p = chain.then(async () => {
    const r = await getRewards(childId);
    fn(r);
    const got = newBadges(r);
    for (const id of got) r.badges.push({ id, at: new Date().toISOString() });
    await db.put('rewards', r);
    for (const id of got) emit('reward:badge', { childId, badge: id });
    emit('reward:changed', { childId });
    return r;
  });
  chain = p.catch(() => {});
  return p;
}

let started = false;
/** Bắt đầu nghe sự kiện (app gọi một lần khi mở). */
export function startRewards(): () => void {
  if (started) return () => {};
  started = true;
  const offs = [
    on('lesson:done', (e) => update(e.childId, (r) => { r.stars += e.stars; r.lessonsDone++; if (e.strand === 'C') r.mathDone++; bumpStreak(r, today()); })),
    on('listen:minutes', (e) => update(e.childId, (r) => { r.listenMin += e.minutes; bumpStreak(r, today()); })),
    on('story:read', (e) => update(e.childId, (r) => { r.stories++; bumpStreak(r, today()); })),
  ];
  return () => { offs.forEach((o) => o()); started = false; };
}

declare module '../../core/events' {
  interface CoreEvents {
    'reward:badge': { childId: string; badge: BadgeId };
    'reward:changed': { childId: string };
    /** Thư viện truyện (đợt sau) báo con đọc xong một truyện. */
    'story:read': { childId: string; storyId: string };
  }
}
