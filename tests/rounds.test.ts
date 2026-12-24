import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { validateActivity } from '../app/modules/m06-games';
import { writeRounds, hasRounds } from '../app/modules/m10-unit/rounds';
import type { Lesson7 } from '../app/modules/m10-unit/types';

describe('bước Viết chia lượt', () => {
  it('mọi Unit lớp 1–5: viết đủ từ đơn, mỗi lượt không quá 8, khóa lượt không trùng', () => {
    const dirs = readdirSync('content/english').filter((d) => /^g[1-5]-u\d/.test(d));
    expect(dirs.length).toBeGreaterThan(80);
    for (const dir of dirs) {
      const L: Lesson7 = JSON.parse(readFileSync(`content/english/${dir}/lesson.json`, 'utf8'));
      expect(hasRounds(L)).toBe(true);
      const rounds = writeRounds(L, L.steps.find((s) => s.kind === 'writing')!);
      const acts = rounds.flatMap((r) => r.activities);
      const spelled = new Set(acts.map((a: any) => a.word));
      for (const w of L.words!) if (!w.word.includes(' ')) expect([dir, spelled.has(w.word)]).toEqual([dir, true]);
      for (const r of rounds) expect(r.activities.length).toBeLessThanOrEqual(8);
      expect(new Set(rounds.map((r) => r.key)).size).toBe(rounds.length);
      for (const a of acts) expect(validateActivity(a)).toEqual([]);
    }
  });
});
