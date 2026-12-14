import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as db from '../app/core/db';
import { MIGRATIONS, type Migration } from '../app/core/migrate';
import { on, onAny, emit, _resetEvents } from '../app/core/events';
import { loadSettings, getSettings, updateSettings, DEFAULT_SETTINGS } from '../app/core/settings';
import { isOn, setFlag, setBetaMode, listFlags } from '../app/core/flags';
import { addRoute, match, navigate, onRoute, startRouter, _resetRouter, currentPath } from '../app/core/router';
import { initCore } from '../app/core/index';

beforeEach(async () => {
  await db.closeDb();
  (globalThis as any).indexedDB = new IDBFactory();
  _resetEvents();
  _resetRouter();
  setBetaMode(false);
});

describe('Kho dữ liệu', () => {
  it('bản chính và bản thử dùng kho khác nhau', () => {
    expect(db.defaultDbName('/english-kids-vietnam/')).toBe('vietkids');
    expect(db.defaultDbName('/english-kids-vietnam/beta/')).toBe('vietkids-beta');
  });

  it('máy mới: tạo đủ 8 kho, phiên bản dữ liệu = 1', async () => {
    const r = await db.openDb('t');
    expect(r.from).toBe(0);
    expect(r.version).toBe(MIGRATIONS.length);
    expect(r.ran).toHaveLength(1);
    const r2 = await db.openDb('t');
    expect(r2.ran).toHaveLength(0);
    expect(r2.from).toBe(1);
  });

  it('ghi/đọc, lọc theo con, xóa con', async () => {
    await db.openDb('t');
    await db.put('children', { id: 'c1', name: 'Bống' });
    await db.put('children', { id: 'c2', name: 'Bin' });
    await db.put('progress', { childId: 'c1', lessonId: 'g3u16', stars: 3 });
    await db.put('progress', { childId: 'c1', lessonId: 'k-animals', stars: 2 });
    await db.put('progress', { childId: 'c2', lessonId: 'g3u16', stars: 1 });
    await db.put('rewards', { childId: 'c1', streak: 4 });
    expect(await db.byChild('progress', 'c1')).toHaveLength(2);
    expect((await db.get('progress', ['c2', 'g3u16'])).stars).toBe(1);
    await db.deleteChild('c1');
    expect(await db.byChild('progress', 'c1')).toHaveLength(0);
    expect(await db.get('rewards', 'c1')).toBeUndefined();
    expect(await db.all('children')).toEqual([{ id: 'c2', name: 'Bin' }]);
  });

  it('sao lưu rồi khôi phục giữ nguyên dữ liệu', async () => {
    await db.openDb('t');
    await db.put('settings', { micConsent: true });
    await db.put('children', { id: 'c1', name: 'Bống' });
    await db.put('vocab', { childId: 'c1', wordId: 'cat', box: 2 });
    const dump = JSON.parse(JSON.stringify(await db.dumpAll()));
    await db.clearAll();
    expect(await db.all('children')).toHaveLength(0);
    const seen = vi.fn();
    on('data:replaced', seen);
    await db.restoreAll(dump);
    expect(seen).toHaveBeenCalledWith({ reason: 'restore' });
    expect(await db.get('settings')).toEqual({ micConsent: true });
    expect(await db.get('vocab', ['c1', 'cat'])).toEqual({ childId: 'c1', wordId: 'cat', box: 2 });
  });

  it('mã sao lưu hỏng: báo lỗi, dữ liệu cũ còn nguyên', async () => {
    await db.openDb('t');
    await db.put('children', { id: 'c1', name: 'Bống' });
    await expect(db.restoreAll({ app: 'khac' } as any)).rejects.toThrow('không hợp lệ');
    const bad = { app: 'vietkids', dataVersion: 1, exportedAt: '', stores: { children: [{ noId: true }] } } as any;
    await expect(db.restoreAll(bad)).rejects.toThrow();
    expect(await db.all('children')).toEqual([{ id: 'c1', name: 'Bống' }]);
  });

  it('mã sao lưu từ bản mới hơn bị từ chối', async () => {
    await db.openDb('t');
    const d = await db.dumpAll();
    await expect(db.restoreAll({ ...d, dataVersion: 99 })).rejects.toThrow('mới hơn');
  });
});

describe('Chuyển đổi dữ liệu khi nâng cấp', () => {
  it('v1 → v2: dữ liệu cũ được chuyển, không mất', async () => {
    await db.openDb('t');
    await db.put('children', { id: 'c1', name: 'Bống', grade: 3 });
    await db.put('settings', { micConsent: true });
    const v2: Migration = {
      title: 'v2: lớp → level',
      async run(_d, tx) {
        const s = tx.objectStore('children');
        for (const c of await s.getAll()) {
          c.level = `g${c.grade}`;
          delete c.grade;
          await s.put(c);
        }
      },
    };
    const r = await db.openDb('t', [...MIGRATIONS, v2]);
    expect(r).toMatchObject({ from: 1, version: 2, ran: ['v2: lớp → level'] });
    expect(await db.get('children', 'c1')).toEqual({ id: 'c1', name: 'Bống', level: 'g3' });
    expect(await db.get('settings')).toEqual({ micConsent: true });
  });
});

describe('Kênh sự kiện', () => {
  it('báo đến người nghe; lỗi của một người nghe không chặn người khác', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const a = vi.fn(() => { throw new Error('hỏng'); });
    const b = vi.fn();
    const any = vi.fn();
    on('lesson:done', a);
    const off = on('lesson:done', b);
    onAny(any);
    const p = { childId: 'c1', lessonId: 'g3u16', stars: 3, strand: 'B' as const };
    emit('lesson:done', p);
    expect(b).toHaveBeenCalledWith(p);
    expect(any).toHaveBeenCalledWith('lesson:done', p);
    off();
    emit('lesson:done', p);
    expect(b).toHaveBeenCalledTimes(1);
    err.mockRestore();
  });
});

describe('Cài đặt và cờ tính năng', () => {
  it('mặc định đúng tài liệu, đổi thì lưu và báo', async () => {
    await db.openDb('t');
    await loadSettings();
    expect(getSettings()).toEqual(DEFAULT_SETTINGS);
    const seen = vi.fn();
    on('settings:changed', seen);
    await updateSettings({ micConsent: true, leaderboard: false });
    expect(seen).toHaveBeenCalledWith({ keys: ['micConsent'] });
    await loadSettings();
    expect(getSettings().micConsent).toBe(true);
  });

  it('cờ: mặc định, ghi đè, về mặc định thì bỏ ghi đè, bản thử khác bản chính', async () => {
    await db.openDb('t');
    await loadSettings();
    expect(isOn('aiTutor')).toBe(false);
    expect(isOn('library')).toBe(true);
    const seen = vi.fn();
    on('flag:changed', seen);
    await setFlag('aiTutor', true);
    expect(isOn('aiTutor')).toBe(true);
    expect(seen).toHaveBeenCalledWith({ name: 'aiTutor', on: true });
    await setFlag('aiTutor', false);
    expect(getSettings().flags).toEqual({});
    setBetaMode(true);
    expect(isOn('library')).toBe(true);
    setBetaMode(false);
    expect(listFlags().find((f) => f.name === 'library')?.isDefault).toBe(true);
    await expect(setFlag('khongco' as any, true)).rejects.toThrow();
  });
});

describe('Điều hướng', () => {
  it('khớp đường dẫn, biến, query, ưu tiên đường dẫn cụ thể', () => {
    addRoute('/', 'home');
    addRoute('/math/:grade/:lesson', 'lesson', 'm11');
    addRoute('/math/review/final', 'final', 'm11');
    addRoute('/lib/*', 'lib', 'm15');
    expect(match('/')?.data).toBe('home');
    expect(match('#/')?.data).toBe('home');
    expect(match('/math/g1/l03?step=2')).toMatchObject({ data: 'lesson', params: { grade: 'g1', lesson: 'l03' }, query: { step: '2' } });
    expect(match('/math/review/final/')?.data).toBe('final');
    expect(match('/lib/a/b')?.params.rest).toBe('a/b');
    expect(match('/khong-co')).toBeNull();
  });

  it('trùng đường dẫn giữa 2 module thì báo lỗi', () => {
    addRoute('/map', 1, 'm08');
    expect(() => addRoute('/map', 2, 'm09')).toThrow('m08');
  });

  it('navigate đổi màn hình và báo người nghe', async () => {
    addRoute('/', 'home');
    addRoute('/p/:id', 'p');
    location.hash = '';
    startRouter();
    const seen = vi.fn();
    onRoute(seen);
    navigate('/p/7');
    await new Promise((r) => setTimeout(r, 20));
    expect(currentPath()).toBe('/p/7');
    expect(seen).toHaveBeenLastCalledWith(expect.objectContaining({ params: { id: '7' } }));
  });
});

describe('initCore', () => {
  it('ghi meta lần đầu và giữ ngày tạo ở lần mở sau', async () => {
    const a = await initCore({ dbName: 't', router: false, base: '/x/beta/' });
    expect(a.beta).toBe(true);
    expect(a.meta.dataVersion).toBe(1);
    const b = await initCore({ dbName: 't', router: false, base: '/x/beta/' });
    expect(b.meta.createdAt).toBe(a.meta.createdAt);
    expect(b.from).toBe(1);
  });
});
