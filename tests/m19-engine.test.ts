import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyResult, nextWork, passedCheck, pickReview, priority, split, usesPhonics, type SoundBox } from '../app/modules/m19-phonics/engine';
import { reviewActivities } from '../app/modules/m19-phonics/session';
import { validateActivity } from '../app/modules/m06-games';

const lesson = JSON.parse(readFileSync(join(process.cwd(), 'content/phonics/ph-1/lesson.json'), 'utf8'));
const day = '2026-12-20';

describe('M19 bộ ôn phonics', () => {
  it('chỉ Mầm non, lớp 1, lớp 2 dùng phonics bắt buộc', () => {
    expect(['k', 'g1', 'g2'].every((g) => usesPhonics(g as any))).toBe(true);
    expect(['g3', 'g4', 'g5'].some((g) => usesPhonics(g as any))).toBe(false);
  });
  it('khởi động chia ~70% ôn / ~30% mới, không có âm mới thì ôn hết', () => {
    expect(split(10, true)).toEqual({ review: 7, fresh: 3 });
    expect(split(8, true)).toEqual({ review: 6, fresh: 2 });
    expect(split(8, false)).toEqual({ review: 8, fresh: 0 });
  });
  it('âm hay sai, hộp thấp, lâu chưa gặp được ôn trước', () => {
    const box: Record<string, SoundBox> = { s: { b: 5, miss: 0, last: day }, a: { b: 1, miss: 3, last: '2026-12-10' }, t: { b: 3, miss: 0, last: '2026-12-18' } };
    expect(priority(box.a, day)).toBeGreaterThan(priority(box.t, day));
    expect(priority(box.t, day)).toBeGreaterThan(priority(box.s, day));
    const pick = pickReview(['s', 'a', 't'], box, 2, () => 0, day);
    expect(pick[0]).toBe('a');
    expect(priority(undefined, day)).toBeGreaterThan(priority(box.a, day));
  });
  it('sai thì về hộp 1 và tính lỗi, đúng ngay thì lên hộp', () => {
    const box: Record<string, SoundBox> = {};
    applyResult(box, 's', true, day); expect(box.s.b).toBe(2);
    applyResult(box, 's', false, day); expect(box.s).toEqual({ b: 1, miss: 1, last: day });
    for (let i = 0; i < 9; i++) applyResult(box, 'a', true, day);
    expect(box.a.b).toBe(5);
  });
  it('mở chặng sau chỉ khi qua kiểm tra: học hết âm → ghép âm → kiểm tra → chỉ ôn', () => {
    const L = ['s', 'a', 't'];
    const done = (ids: string[]) => (id: string) => (ids.includes(id) ? 3 : 0);
    expect(nextWork(L, done([]), 1, 0)).toEqual({ kind: 'letter', letter: 's' });
    expect(nextWork(L, done(['ph-1-s']), 1, 0)).toEqual({ kind: 'letter', letter: 'a' });
    expect(nextWork(L, done(['ph-1-s', 'ph-1-a', 'ph-1-t']), 1, 0)).toEqual({ kind: 'blend' });
    expect(nextWork(L, done(['ph-1-s', 'ph-1-a', 'ph-1-t', 'ph-1-blend']), 1, 0)).toEqual({ kind: 'check' });
    expect(nextWork(L, done([]), 1, 1)).toEqual({ kind: 'review-only' });
    expect(passedCheck(1)).toBe(false); expect(passedCheck(2)).toBe(true);
  });
  it('câu ôn hợp lệ, chỉ hỏi âm đã học, mỗi câu mã hóa âm để cập nhật hộp nhớ', () => {
    const learned = ['s', 'a', 't', 'p'];
    for (let n = 0; n < 20; n++) {
      const acts = reviewActivities(['s', 'a', 't', 'p', 's', 'a'], lesson, learned);
      expect(acts.length).toBe(6);
      for (const a of acts) {
        expect(validateActivity(a)).toEqual([]);
        expect(learned).toContain(a.id.split('|')[1]);
        if (a.type === 'listen') {
          expect(a.choices.length).toBeGreaterThanOrEqual(2);
          const ids = a.choices.map((c) => c.text ?? c.img);
          expect(new Set(ids).size).toBe(ids.length); // không có hai đáp án giống hệt
        }
      }
    }
  });
});
