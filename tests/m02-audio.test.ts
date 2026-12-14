import { describe, expect, it } from 'vitest';
import { nextIndex, prevIndex, shuffleOrder } from '../app/modules/m02-audio/queue';

const q = (index: number, repeat: 'off' | 'all' | 'one' = 'off', order: number[] | null = null) => ({ length: 4, index, repeat, order });

describe('Danh sách phát', () => {
  it('phát lần lượt, hết danh sách thì dừng (không lặp)', () => {
    expect(nextIndex(q(0), true)).toBe(1);
    expect(nextIndex(q(3), true)).toBe(-1);
    expect(nextIndex(q(3), false)).toBe(0); // bấm ⏭ ở bài cuối thì về đầu
  });
  it('lặp cả danh sách và lặp 1 bài', () => {
    expect(nextIndex(q(3, 'all'), true)).toBe(0);
    expect(nextIndex(q(2, 'one'), true)).toBe(2);
    expect(nextIndex(q(2, 'one'), false)).toBe(3); // bấm ⏭ vẫn sang bài
  });
  it('bài trước', () => {
    expect(prevIndex(q(2))).toBe(1);
    expect(prevIndex(q(0))).toBe(0);
    expect(prevIndex(q(0, 'all'))).toBe(3);
  });
  it('trộn bài: đủ bài, không trùng, bài đang phát ở đầu, đi theo thứ tự trộn', () => {
    const o = shuffleOrder(4, 2, () => 0.3);
    expect(o[0]).toBe(2);
    expect([...o].sort()).toEqual([0, 1, 2, 3]);
    expect(nextIndex(q(2, 'off', o), true)).toBe(o[1]);
    expect(nextIndex(q(o[3], 'off', o), true)).toBe(-1);
  });
  it('danh sách rỗng', () => {
    expect(nextIndex({ length: 0, index: -1, repeat: 'all', order: null }, true)).toBe(-1);
    expect(prevIndex({ length: 0, index: -1, repeat: 'all', order: null })).toBe(-1);
  });
});
