/**
 * Bộ ôn phonics (M19): nhớ bé thuộc âm nào, âm nào hay sai, và quyết hôm nay ôn gì.
 * Quy tắc anh Phúc chốt: khởi động mỗi buổi ~70% ôn âm đã học (âm hay sai và âm lâu chưa gặp lên trước) + ~30% âm mới;
 * mở chặng sau CHỈ khi qua kiểm tra cuối chặng; sau khi mở chặng mới, buổi đầu ôn lại cả chặng trước; ôn lặp xuyên suốt Mầm non–lớp 2.
 */
import { db } from '../../core';
import type { Grade } from '../m07-profiles';

export interface SoundBox { b: number; miss: number; last: string }
export interface PhState {
  childId: string; lessonId: 'ph-state'; strand: 'B'; stars: 0; bestScore: 0; tries: 0; steps: Record<string, number>; missedWords: string[]; firstDoneAt: string; lastDoneAt: string;
  /** Ngày (yyyy-mm-dd) đã làm khởi động. */
  warmDay: string;
  /** Ngày đã ôn xong phần ôn (thoát giữa phần âm mới thì không phải ôn lại). */
  reviewDay?: string;
  /** Hộp nhớ từng âm: b 1..5 (5 = vững). */
  box: Record<string, SoundBox>;
  /** Số chặng đã qua kiểm tra cuối chặng. */
  passed: number;
}
export const PHONICS_GRADES: Grade[] = ['k', 'g1', 'g2'];
export const usesPhonics = (level: Grade) => PHONICS_GRADES.includes(level);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export async function getPhState(childId: string): Promise<PhState> {
  return (await db.get<PhState>('progress', [childId, 'ph-state'])) ?? { childId, lessonId: 'ph-state', strand: 'B', stars: 0, bestScore: 0, tries: 0, steps: {}, missedWords: [], firstDoneAt: '', lastDoneAt: '', warmDay: '', box: {}, passed: 0 };
}
export const savePhState = (s: PhState) => db.put('progress', s);

/** Điểm ưu tiên ôn: càng cao càng nên ôn (hay sai, hộp thấp, lâu chưa gặp). */
export function priority(b: SoundBox | undefined, now = today()): number {
  if (!b) return 100; // chưa từng ôn
  const days = Math.max(0, (Date.parse(now) - Date.parse(b.last || now)) / 864e5);
  return (6 - b.b) * 10 + Math.min(b.miss, 5) * 6 + Math.min(days, 14) * 2;
}

/** Chọn n âm để ôn từ các âm đã học: ưu tiên điểm cao, xen một ít ngẫu nhiên để không lặp y hệt. */
export function pickReview(learned: string[], box: Record<string, SoundBox>, n: number, rnd = Math.random, now = today()): string[] {
  const scored = learned.map((l) => ({ l, p: priority(box[l], now) + rnd() * 8 })).sort((a, b) => b.p - a.p);
  const out: string[] = [];
  for (let i = 0; out.length < n && scored.length; i++) out.push(scored[i % scored.length].l);
  return out;
}

/** Số câu ôn / số câu mới cho buổi khởi động ~70/30. */
export function split(total: number, hasNew: boolean): { review: number; fresh: number } {
  if (!hasNew) return { review: total, fresh: 0 };
  const fresh = Math.max(1, Math.round(total * 0.3));
  return { review: total - fresh, fresh };
}

/** Cập nhật hộp nhớ từ kết quả: đúng ngay lần đầu → lên hộp; sai → về hộp 1 và tính một lỗi. */
export function applyResult(box: Record<string, SoundBox>, sound: string, firstTry: boolean, now = today()): void {
  const cur = box[sound] ?? { b: 1, miss: 0, last: now };
  box[sound] = firstTry ? { b: Math.min(5, cur.b + 1), miss: cur.miss, last: now } : { b: 1, miss: cur.miss + 1, last: now };
}

/** Việc kế tiếp của bé trong chặng: học âm mới, ghép âm, kiểm tra cuối chặng, hay chỉ ôn. */
export type Next = { kind: 'letter'; letter: string } | { kind: 'blend' } | { kind: 'tricky' } | { kind: 'check' } | { kind: 'review-only' };
export function nextWork(letters: string[], starsOf: (id: string) => number, stage: number, passed: number, hasTricky = false): Next {
  if (passed >= stage) return { kind: 'review-only' };
  const fresh = letters.find((l) => !starsOf(`ph-${stage}-${l}`));
  if (fresh) return { kind: 'letter', letter: fresh };
  if (!starsOf(`ph-${stage}-blend`)) return { kind: 'blend' };
  if (hasTricky && !starsOf(`ph-${stage}-tricky`)) return { kind: 'tricky' };
  return { kind: 'check' };
}
/** Qua kiểm tra cuối chặng khi được từ 2 sao trở lên. */
export const passedCheck = (stars: number) => stars >= 2;
