import { describe, expect, it } from 'vitest';
import { usedToday, addUsed, grantExtra, overLimit } from '../app/shell/time';

describe('M14 giới hạn thời gian', () => {
  it('đếm phút theo con, theo ngày; bố mẹ cho thêm giờ', () => {
    localStorage.clear();
    expect(usedToday('a', false, '2026-12-13')).toBe(0);
    for (let i = 0; i < 20; i++) addUsed('a', 1, false, '2026-12-13');
    expect(usedToday('a', false, '2026-12-13')).toBe(20);
    expect(usedToday('a', true, '2026-12-13')).toBe(0);
    expect(usedToday('a', false, '2026-12-14')).toBe(0);
    expect(overLimit(20, 20)).toBe(true);
    expect(overLimit(20, null)).toBe(false);
    grantExtra('a', 15, false, '2026-12-13');
    expect(usedToday('a', false, '2026-12-13')).toBe(5);
  });
});
