import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, emit } from '../app/core';
import { _resetEvents } from '../app/core/events';
import * as G from '../app/modules/m17-gifts/gifts';

let stop = () => {};
beforeEach(async () => { stop(); _resetEvents(); await db.closeDb(); (globalThis as any).indexedDB = new IDBFactory(); await db.openDb('t'); stop = G.startGifts(); });
const settle = () => G.earn('zz', 0, '', '2000-01-01');

describe('Tủ quà', () => {
  it('bài mới: 10 ngọc/sao + thưởng ngày đầu; làm lại bài cũ (0 sao) không thêm ngọc sao', async () => {
    emit('lesson:done', { childId: 'c1', lessonId: 'a', stars: 3, strand: 'B' });
    emit('lesson:done', { childId: 'c1', lessonId: 'a', stars: 0, strand: 'B' });
    emit('story:read', { childId: 'c1', storyId: 's' } as any);
    await settle();
    const s = await G.getGifts('c1');
    expect(s.gems).toBe(20 + 30 + 10);
    expect(s.days).toHaveLength(1);
    expect(s.streak).toBe(1);
  });
  it('chuỗi ngày nhân thưởng: ngày 3 ×1.5, ngày 7 ×2; đứt chuỗi về 1', async () => {
    const day = (d: number) => `2026-12-${String(d).padStart(2, '0')}`;
    let s!: G.GiftState;
    for (let d = 1; d <= 7; d++) s = await G.earn('c1', 0, '', day(d));
    expect(s.streak).toBe(7);
    expect(s.gems).toBe(20 + 20 + 30 + 30 + 30 + 30 + 40);
    s = await G.earn('c1', 0, '', day(9));
    expect(s.streak).toBe(1);
    expect(G.levelOf(s.days.length).cur.n).toBe(3);
  });
  it('xong bước mới +3, làm lại bước cũ không thêm', async () => {
    const { saveStep } = await import('../app/modules/m06-games/progress');
    await saveStep('c1', 'L', 'B', 'vocab', 0.8);
    await saveStep('c1', 'L', 'B', 'vocab', 1);
    await settle();
    const s = await G.getGifts('c1');
    expect(s.gems).toBe(20 + 3);
  });
  it('nghe 10 phút = 5 ngọc, cộng dồn phần lẻ', async () => {
    emit('listen:minutes', { childId: 'c1', minutes: 7 } as any);
    emit('listen:minutes', { childId: 'c1', minutes: 8 } as any);
    await settle();
    const s = await G.getGifts('c1');
    expect(s.gems).toBe(5);
    expect(s.listenCarry).toBe(5);
  });
  it('quà đẹp cần Cấp chăm chỉ: đủ ngọc nhưng thiếu ngày học vẫn khóa', async () => {
    await G.earn('c1', 5000, 'test', '2026-12-01');
    const rainbow = G.GIFTS.find((g) => g.id === 'rainbow')!;
    expect(await G.buy('c1', rainbow)).toBe('level');
    const balloon = G.GIFTS[0];
    expect(await G.buy('c1', balloon)).toBe('ok');
    expect(await G.buy('c1', balloon)).toBe('owned');
    const s = await G.getGifts('c1');
    expect(s.owned.map((o) => o.id)).toEqual(['balloon']);
    expect(s.gems).toBe(5000 + 20 - balloon.price);
  });
  it('thiếu ngọc thì không đổi được', async () => {
    await G.earn('c1', 0, '', '2026-12-01');
    expect(await G.buy('c1', G.GIFTS[3])).toBe('gems');
  });
  it('quà tăng dần: giá và cấp không giảm theo thứ tự', () => {
    for (let i = 1; i < G.GIFTS.length; i++) {
      expect(G.GIFTS[i].price).toBeGreaterThan(G.GIFTS[i - 1].price);
      expect(G.GIFTS[i].level).toBeGreaterThanOrEqual(G.GIFTS[i - 1].level);
    }
  });
  it('quà thật của bố mẹ: đổi → chờ trao → đã trao; đổi được nhiều lần', async () => {
    await G.saveFamilyGifts([{ id: 'f1', icon: '🍦', name: 'Kem', price: 50, level: 1 }]);
    const [f] = await G.familyGifts();
    await G.earn('c1', 100, 'x', '2026-12-01');
    expect(await G.buy('c1', f, true)).toBe('ok');
    expect(await G.buy('c1', f, true)).toBe('ok');
    let s = await G.getGifts('c1');
    expect(s.pending).toHaveLength(2);
    await G.deliver('c1', 0);
    s = await G.getGifts('c1');
    expect(s.pending).toHaveLength(1);
    expect(s.delivered).toHaveLength(1);
  });
  it('xóa hồ sơ con thì xóa tủ quà', async () => {
    await G.earn('c1', 10, 'x', '2026-12-01');
    emit('child:changed', { id: 'c1', what: 'removed' } as any);
    await new Promise((r) => setTimeout(r, 20));
    expect(await db.get('rewards', 'gift:c1')).toBeUndefined();
  });
});
