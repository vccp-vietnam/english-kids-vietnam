import { describe, expect, it } from 'vitest';
import { spread, type Box } from '../app/modules/m10-unit/spread';

const hit = (a: Box, b: Box) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

describe('spread: các ô sơ đồ từ không chạm nhau', () => {
  it('đẩy ô chồng nhau ra, giữ ô giữa và không lòi khung', () => {
    const out = spread([{ x: 168, y: 210, w: 90, h: 60 }, { x: 168, y: 160, w: 90, h: 70 }, { x: 60, y: 60, w: 90, h: 90 }, { x: 70, y: 120, w: 90, h: 70 }], 336, 420);
    expect(out[0]).toEqual({ x: 168, y: 210, w: 90, h: 60 });
    out.forEach((a, i) => {
      out.slice(i + 1).forEach((b) => expect(hit(a, b)).toBe(false));
      expect(a.x - a.w / 2).toBeGreaterThanOrEqual(0);
      expect(a.y + a.h / 2).toBeLessThanOrEqual(420);
    });
  });
  it('không chồng thì để nguyên', () => {
    const b = [{ x: 168, y: 210, w: 60, h: 60 }, { x: 168, y: 60, w: 60, h: 60 }];
    expect(spread(b, 336, 420)).toEqual(b);
  });
});
