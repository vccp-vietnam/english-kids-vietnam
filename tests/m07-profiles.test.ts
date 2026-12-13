import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../app/core';
import * as Pr from '../app/modules/m07-profiles/profiles';
import { PLACEMENT } from '../app/modules/m07-profiles/placement';
import { validateActivity } from '../app/modules/m06-games/types';

beforeEach(async () => { await db.closeDb(); (globalThis as any).indexedDB = new IDBFactory(); await db.openDb('t'); });

describe('Hồ sơ con', () => {
  it('thêm, sửa, xóa kèm tiến độ', async () => {
    const a = await Pr.addChild({ name: '  Bống  ', avatar: '🦊', grade: 'g3' });
    expect(a.name).toBe('Bống');
    expect(a.level).toBe('g3');
    await db.put('progress', { childId: a.id, lessonId: 'x', stars: 3 });
    await Pr.updateChild(a.id, { name: 'Bống Bống' });
    expect((await Pr.getChild(a.id))?.name).toBe('Bống Bống');
    Pr.selectChild(a.id);
    await Pr.removeChild(a.id);
    expect(await Pr.listChildren()).toEqual([]);
    expect(await db.byChild('progress', a.id)).toEqual([]);
    expect(Pr.currentChildId()).toBeNull();
  });
  it('tên trống bị từ chối, tối đa 6 hồ sơ', async () => {
    await expect(Pr.addChild({ name: '  ', avatar: '🦊', grade: 'k' })).rejects.toThrow();
    for (let i = 0; i < 6; i++) await Pr.addChild({ name: 'C' + i, avatar: '🦊', grade: 'k' });
    await expect(Pr.addChild({ name: 'C7', avatar: '🦊', grade: 'k' })).rejects.toThrow('6');
  });
  it('xếp trình độ: làm được lớp mình thì học đúng lớp, không thì học lại mức thấp hơn', () => {
    expect(Pr.placeFrom('g3', [true, false], [true, true])).toBe('g3');
    expect(Pr.placeFrom('g3', [false, false], [true, false])).toBe('g2');
    expect(Pr.placeFrom('g3', [false, false], [false, false])).toBe('g2'); // hạ tối đa một bậc
    expect(Pr.placeFrom('g1', [false, false], [false, false])).toBe('g1'); // lớp 1 không hạ xuống Mầm non
    expect(Pr.placeFrom('k', [], [])).toBe('k');
  });
  it('câu xếp trình độ hợp lệ', () => {
    expect(Object.values(PLACEMENT).flat().flatMap(validateActivity)).toEqual([]);
  });
});
