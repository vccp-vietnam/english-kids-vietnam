import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { db, emit } from '../app/core';
import { _resetEvents } from '../app/core/events';
import * as L from '../app/modules/m13-parent/log';
import { makeBackup, restoreFromText, daysSince } from '../app/modules/m13-parent/backup';
import { lessonName } from '../app/modules/m13-parent/ui';

let stop = () => {};
beforeEach(async () => { stop(); _resetEvents(); await db.closeDb(); (globalThis as any).indexedDB = new IDBFactory(); await db.openDb('t'); stop = L.startLog(); });

describe('Sổ liên lạc', () => {
  it('ghi nhật ký từ sự kiện học và nghe', async () => {
    emit('study:done', { childId: 'c', lessonId: 'g3-u16', strand: 'B', score: 0.8, minutes: 7, missedWords: [] });
    emit('study:done', { childId: 'c', lessonId: 'm-g1-add10', strand: 'C', score: 0.5, minutes: 0, missedWords: [] });
    emit('listen:minutes', { childId: 'c', minutes: 1 });
    const d = await L.logDay('c', () => {});
    expect(d.min).toEqual({ A: 0, B: 7, C: 1, listen: 1 });
    expect(d.lessons).toHaveLength(2);
    const w = await L.weekReport('c');
    expect(w).toMatchObject({ study: 8, listen: 1, lessons: 2, activeDays: 1, avgScore: 0.65 });
    expect(w.days).toHaveLength(7);
  });
  it('ghi truyện con đọc vào báo cáo tuần', async () => {
    emit('story:read', { childId: 'c', storyId: 'h-brush' });
    emit('story:read', { childId: 'c', storyId: 'lion-mouse' });
    const d = await L.logDay('c', () => {});
    expect(d.stories).toEqual(['h-brush', 'lion-mouse']);
    const w = await L.weekReport('c');
    expect(w).toMatchObject({ stories: 2, activeDays: 1, lessons: 0 });
  });
  it('kỹ năng và bài yếu', () => {
    const p = (strand: any, steps: any, bestScore = 0.8) => ({ childId: 'c', lessonId: 'x', strand, stars: 2, bestScore, tries: 1, steps, missedWords: [], firstDoneAt: '', lastDoneAt: '' });
    const sk = L.skills([p('B', { vocab: 1, speak: 0.4, patterns: 0.6, phonics: 0.5 }), p('C', { warmup: 1, practice: 0.5, problem: 1 })]);
    expect(sk.listen).toBe(1);
    expect(sk.speak).toBeCloseTo(0.5);
    expect(sk.read).toBe(0.5);
    expect(L.skills([p('B', { writing: 0.8 })]).write).toBe(0.8);
    expect(sk.math).toBe(0.75);
    expect(L.weakLessons([p('B', { a: 0.9 }), p('B', { a: 0.5 }), p('B', {}, 0.4)])).toHaveLength(2);
    expect(L.tips({ activeDays: 0, listen: 0 } as any, sk, 3).length).toBeGreaterThanOrEqual(3);
  });
  it('sao lưu ra file rồi khôi phục', async () => {
    await db.put('children', { id: 'c1', name: 'Su' });
    const b = await makeBackup();
    expect(b.name).toMatch(/^vietkids-sao-luu-\d{8}\.json$/);
    await db.del('children', 'c1');
    expect(await restoreFromText(b.text)).toEqual({ children: 1 });
    expect(await db.get('children', 'c1')).toMatchObject({ name: 'Su' });
    await expect(restoreFromText('xyz')).rejects.toThrow(/không đọc được/);
    expect(daysSince(null)).toBeNull();
  });
  it('tên bài dễ đọc', () => {
    expect(lessonName('g3-u16')).toBe('Tiếng Anh lớp 3 · Unit 16');
    expect(lessonName('m-k-count5')).toBe('Toán Mầm non · count5');
    expect(lessonName('k-animals')).toBe('Mầm non · animals');
  });
});
