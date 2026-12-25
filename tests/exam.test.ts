import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { validateActivity, type Activity } from '../app/modules/m06-games';
import { partScore, starsOf, EXAMS, type Exam } from '../app/modules/m10-unit/exam';
import { MATH_TESTS } from '../app/modules/m11-math';

describe('bài kiểm tra 4 kỹ năng', () => {
  it('mỗi đề có đủ 4 phần, câu hỏi hợp lệ, tiếng khai trong pack.json', () => {
    for (const e of EXAMS) {
      const [g, k] = e.split('-');
      const dir = `content/english/${g}-test${k}/`;
      expect(existsSync(dir + 'exam.json')).toBe(true);
      const x: Exam = JSON.parse(readFileSync(dir + 'exam.json', 'utf8'));
      const tts = new Set(JSON.parse(readFileSync(dir + 'pack.json', 'utf8')).tts.map((t: any) => t.file));
      expect(x.parts.map((p) => p.key)).toEqual(['listening', 'reading', 'writing', 'speak']);
      for (const a of x.parts.flatMap((p) => p.activities as Activity[])) {
        expect(validateActivity(a)).toEqual([]);
        if (a.audio) expect(tts.has(a.audio)).toBe(true);
      }
    }
  });
  it('điểm tính câu đúng ngay lần đầu, ít nhất 1 sao', () => {
    const r = (firstTry: boolean) => ({ id: 'x', type: 'choice' as const, firstTry, tries: 1 });
    expect(partScore([r(true), r(false)], 5)).toEqual({ right: 1, total: 5 });
    expect(starsOf({ right: 4, total: 5 })).toBe(3);
    expect(starsOf({ right: 0, total: 5 })).toBe(1);
  });
});

describe('bài kiểm tra Toán', () => {
  it('mỗi đề có câu hỏi hợp lệ, tiếng khai trong pack.json', () => {
    for (const g of MATH_TESTS) {
      const dir = `content/math/m-${g}-test1/`;
      const x: Exam = JSON.parse(readFileSync(dir + 'exam.json', 'utf8'));
      const tts = new Set(JSON.parse(readFileSync(dir + 'pack.json', 'utf8')).tts.map((t: any) => t.file));
      expect(x.strand).toBe('C');
      for (const a of x.parts.flatMap((p) => p.activities as Activity[])) {
        expect(validateActivity(a)).toEqual([]);
        expect(tts.has(a.audio as string)).toBe(true);
      }
    }
  });
});
