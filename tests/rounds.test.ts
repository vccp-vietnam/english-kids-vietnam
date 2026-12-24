import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { validateActivity } from '../app/modules/m06-games';
import { writeRounds, WRITE_ALL } from '../app/modules/m10-unit/rounds';
import type { Lesson7 } from '../app/modules/m10-unit/types';

describe('bước Viết chia lượt', () => {
  it('viết đủ mọi từ đơn của bài, mỗi lượt không quá 8 từ, hoạt động hợp lệ', () => {
    for (const id of WRITE_ALL) {
      const dir = readdirSync('content/english').find((d) => d === id || d.startsWith(id + '-'))!;
      const L: Lesson7 = JSON.parse(readFileSync(`content/english/${dir}/lesson.json`, 'utf8'));
      expect(L.id).toBe(id);
      const rounds = writeRounds(L, L.steps.find((s) => s.kind === 'writing')!);
      const acts = rounds.flatMap((r) => r.activities);
      expect(acts.map((a: any) => a.word).sort()).toEqual(L.words!.map((w) => w.word).filter((w) => !w.includes(' ')).sort());
      for (const r of rounds) expect(r.activities.length).toBeLessThanOrEqual(8);
      for (const a of acts) expect(validateActivity(a)).toEqual([]);
    }
  });
});
