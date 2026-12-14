import { describe, expect, it } from 'vitest';
import { summarize, shuffleDifferent, validateActivity } from '../app/modules/m06-games/types';
import { SAMPLES } from '../lab/m06/samples';

describe('Bộ trò chơi', () => {
  it('dữ liệu mẫu của cả 10 dạng hợp lệ', () => {
    expect(new Set(SAMPLES.map((a) => a.type)).size).toBe(10);
    expect(SAMPLES.flatMap(validateActivity)).toEqual([]);
  });
  it('bắt lỗi dữ liệu', () => {
    expect(validateActivity({ id: 'x', type: 'choice', choices: [{ text: 'a' }], answer: 3 })).toHaveLength(2);
    expect(validateActivity({ id: 'y', type: 'fill', sentence: 'no blank', choices: ['a'], answer: 0 })).toHaveLength(1);
    expect(validateActivity({ id: 'z', type: 'count', thing: '⭐', n: 5, choices: [1, 2] })).toHaveLength(1);
  });
  it('tính sao: đúng hết 3 sao, luôn ít nhất 1 sao, thẻ từ không tính điểm', () => {
    const r = (firstTry: boolean, tries: number, type: any = 'choice') => ({ id: 'a', type, firstTry, tries });
    expect(summarize([r(true, 1), r(true, 1), r(false, 1, 'flashcard')]).stars).toBe(3);
    expect(summarize([r(true, 1), r(false, 2)]).stars).toBe(2);
    expect(summarize([r(false, 5), r(false, 4)]).stars).toBe(1);
    expect(summarize([]).stars).toBe(3);
  });
  it('xáo từ luôn khác thứ tự đúng', () => {
    const w = ['I', 'have', 'a', 'dog'];
    for (let i = 0; i < 20; i++) expect(shuffleDifferent(w).join(' ')).not.toBe(w.join(' '));
  });
});
