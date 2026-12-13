import { describe, it, expect } from 'vitest';
import { checkPack } from './lesson-pack';
import { UNITS } from '../app/modules/m10-unit/units';

/** Mọi Unit đã gắn gói đều phải hợp lệ (sinh từ tools/gen/english.py). */
describe('Toàn bộ Unit tiếng Anh', () => {
  for (const [g, list] of Object.entries(UNITS)) {
    for (const u of list ?? []) {
      if (!u.pack) continue;
      it(`${g} Unit ${u.n} · ${u.title}`, () => {
        const L = checkPack(`content/english/${u.pack}/`);
        expect(L.id).toBe(`${g}-u${u.n}`);
        expect(L.steps.map((s) => s.kind)).toEqual(['warmup', 'vocab', 'patterns', 'phonics', 'speak', 'game']);
        for (const s of L.steps) for (const a of s.activities ?? []) {
          if (a.type === 'listen' || a.type === 'choice') expect(a.answer, a.id).toBeLessThan(a.choices.length);
        }
      });
    }
  }
});
