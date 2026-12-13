import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { REGIONS, regionFor } from '../app/modules/m11-math';
import { GRADES } from '../app/modules/m07-profiles/profiles';
import { checkPack } from './lesson-pack';

describe('M11 Toán tiếng Anh', () => {
  it('6 vùng, mỗi cấp một vùng', () => {
    expect(REGIONS).toHaveLength(6);
    expect(GRADES.map((g) => regionFor(g).grade)).toEqual(GRADES);
  });
  for (const r of REGIONS)
    for (const l of r.lessons)
      it(`${r.name}: ${l.title} đủ 6 bước, hợp lệ`, () => {
        const L = checkPack(`content/math/${l.pack}/`);
        expect(L.id).toBe(l.id);
        expect(L.strand).toBe('C');
        expect(L.grade).toBe(r.grade);
        expect(L.steps.map((s) => s.kind)).toEqual(['warmup', 'terms', 'patterns', 'practice', 'problem', 'speak']);
        expect(L.steps.find((s) => s.kind === 'problem')?.story?.text).toBeTruthy();
        expect(JSON.parse(readFileSync(`content/math/${l.pack}/pack.json`, 'utf8')).region).toBe(r.id);
      });
});
