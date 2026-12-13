import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, emit, on } from '../app/core';
import { _resetEvents } from '../app/core/events';
import * as M8 from '../app/modules/m08-map/rewards';
import { islandState } from '../app/modules/m08-map/islands';

let stop = () => {};
beforeEach(async () => { stop(); _resetEvents(); await db.closeDb(); (globalThis as any).indexedDB = new IDBFactory(); await db.openDb('t'); stop = M8.startRewards(); });
const flush = () => M8.update('x', () => {});

describe('Phần thưởng', () => {
  it('xong bài cộng sao, đếm bài Toán, huy hiệu bước đầu tiên', async () => {
    const got = vi.fn();
    on('reward:badge', got);
    emit('lesson:done', { childId: 'c1', lessonId: 'a', stars: 3, strand: 'C' });
    emit('lesson:done', { childId: 'c1', lessonId: 'b', stars: 2, strand: 'B' });
    await flush();
    const r = await M8.getRewards('c1');
    expect(r).toMatchObject({ stars: 5, lessonsDone: 2, mathDone: 1, streak: 1 });
    expect(got).toHaveBeenCalledWith({ childId: 'c1', badge: 'first-step' });
    expect(got).toHaveBeenCalledTimes(1);
  });
  it('nghe 60 phút có Đôi tai vàng; 5 bài Toán có Nhà toán học nhí', async () => {
    for (let i = 0; i < 60; i++) emit('listen:minutes', { childId: 'c1', minutes: 1 });
    for (let i = 0; i < 5; i++) emit('lesson:done', { childId: 'c1', lessonId: 'm' + i, stars: 1, strand: 'C' });
    await flush();
    const ids = (await M8.getRewards('c1')).badges.map((b) => b.id);
    expect(ids).toEqual(expect.arrayContaining(['golden-ears', 'little-mathematician', 'first-step']));
  });
  it('chuỗi ngày: liền nhau +1, cách quãng về 1, cùng ngày không đổi', () => {
    const r = M8.empty('c');
    M8.bumpStreak(r, '2026-12-01'); M8.bumpStreak(r, '2026-12-01'); M8.bumpStreak(r, '2026-12-02'); M8.bumpStreak(r, '2026-12-03');
    expect(r.streak).toBe(3);
    M8.bumpStreak(r, '2026-12-05');
    expect(r).toMatchObject({ streak: 1, bestStreak: 3 });
    M8.bumpStreak(r, '2026-12-31'); M8.bumpStreak(r, '2027-01-01');
    expect(r.streak).toBe(2);
  });
  it('mỗi con một kho thưởng riêng', async () => {
    emit('lesson:done', { childId: 'a', lessonId: 'x', stars: 3, strand: 'A' });
    emit('lesson:done', { childId: 'b', lessonId: 'x', stars: 1, strand: 'A' });
    await flush();
    expect((await M8.getRewards('a')).stars).toBe(3);
    expect((await M8.getRewards('b')).stars).toBe(1);
  });
});

describe('Đảo trên bản đồ', () => {
  it('đảo của con, đảo đã qua, đảo phủ sương, thư viện chưa mở', () => {
    expect(islandState('g3', 'g3', false)).toBe('here');
    expect(islandState('g1', 'g3', false)).toBe('open');
    expect(islandState('g5', 'g3', false)).toBe('misty');
    expect(islandState('math', 'k', false)).toBe('open');
    expect(islandState('lib', 'g3', false)).toBe('soon');
    expect(islandState('lib', 'g3', true)).toBe('open');
  });
});
