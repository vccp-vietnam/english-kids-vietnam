import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../app/core';
import * as V from '../app/modules/m12-vocab/vocab';

beforeEach(async () => { await db.closeDb(); (globalThis as any).indexedDB = new IDBFactory(); await db.openDb('t'); });
const D = '2026-12-13';

describe('Sổ từ vựng', () => {
  it('giãn ngày 1 → 2 → 4 → 7 → 14 rồi thuộc', () => {
    let c: V.Card = { childId: 'c', wordId: 'cat', word: 'cat', strand: 'A', box: 0, due: D, addedAt: D, right: 0, wrong: 0 };
    const gaps: number[] = [];
    let day = D;
    for (let i = 0; i < 5; i++) { c = V.grade(c, true, day); gaps.push((new Date(c.due).getTime() - new Date(day).getTime()) / 864e5); day = c.due; }
    expect(gaps).toEqual([1, 2, 4, 7, 14]);
    expect(c.box).toBe(V.MASTERED);
    const w = V.grade(c, false, day);
    expect(w.box).toBe(0);
    expect(w.due).toBe(V.addDays(day, 1));
  });
  it('thêm từ giữ tiến độ cũ; từ nói chưa rõ về ô 0, ôn ngay', async () => {
    expect(await V.addWords('c', [{ word: 'cat', vi: 'mèo' }, { word: 'Dog' }], { strand: 'A', day: D })).toBe(2);
    let cat = (await V.listCards('c')).find((x) => x.wordId === 'cat')!;
    expect(cat.due).toBe('2026-12-14');
    cat = await V.saveReview(cat, true, '2026-12-14');
    cat = await V.saveReview(cat, true, cat.due);
    expect(cat.box).toBe(2);
    expect(await V.addWords('c', [{ word: 'cat' }], { strand: 'A', day: D })).toBe(0);
    expect((await V.listCards('c')).find((x) => x.wordId === 'cat')!.box).toBe(2);
    await V.addWords('c', [], { strand: 'B', missed: ['cat', 'parrot'], day: '2026-12-20' });
    const all = await V.listCards('c');
    expect(all.find((x) => x.wordId === 'cat')).toMatchObject({ box: 0, due: '2026-12-20', missed: true });
    expect(all.find((x) => x.wordId === 'parrot')).toMatchObject({ box: 0, due: '2026-12-20', strand: 'B' });
  });
  it('lượt ôn: tối đa 8 từ đến hạn, ô thấp trước', async () => {
    await V.addWords('c', 'a b c d e f g h i j'.split(' ').map((word) => ({ word })), { strand: 'B', day: D });
    expect(await V.dueCards('c', D)).toHaveLength(0);
    const due = await V.dueCards('c', '2026-12-14');
    expect(due).toHaveLength(8);
    expect(V.stats(await V.listCards('c'), '2026-12-14')).toMatchObject({ total: 10, due: 10, newOnes: 10 });
  });
});
