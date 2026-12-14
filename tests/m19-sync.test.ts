// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../app/core';
import * as S from '../app/modules/m19-sync/sync';
import { mergeDumps, sameData, unifyChildren, mergeGifts, GONE } from '../app/modules/m19-sync/merge';
import { makeGas } from './gas-fake';

const dump = (stores: Record<string, any[]>): db.Dump => ({ app: 'vietkids', dataVersion: 1, exportedAt: '', stores: { meta: [], parent: [], settings: [], children: [], progress: [], vocab: [], rewards: [], dailyLog: [], ...stores } });
const kid = (id: string, name: string, extra: any = {}) => ({ id, name, avatar: '🦊', grade: 'g3', level: 'g3', placedAt: null, color: 0, createdAt: '2026-12-01T00:00:00Z', ...extra });

describe('Mã gia đình: mã', () => {
  it('tạo mã đúng dạng, không có chữ dễ nhầm', () => {
    for (let i = 0; i < 50; i++) expect(S.newCode()).toMatch(/^VK-[A-HJ-KM-NP-Z2-9]{4}-[A-HJ-KM-NP-Z2-9]{4}-[A-HJ-KM-NP-Z2-9]{4}$/);
  });
  it('chuẩn hóa mã bố mẹ gõ', () => {
    expect(S.normCode('vk 7k3p m2qx 9hda')).toBe('VK-7K3P-M2QX-9HDA');
    expect(S.normCode('7K3PM2QX9HDA')).toBe('VK-7K3P-M2QX-9HDA');
    expect(S.normCode('VK-7K3P-M2QX-9HD')).toBeNull();
    expect(S.normCode('VK-7K3P-M2QX-9HD0')).toBeNull(); // số 0 không có trong bảng chữ
  });
  it('mã băm gửi máy chủ không chứa mã gốc', async () => {
    const id = await S.idOf('VK-7K3P-M2QX-9HDA');
    expect(id).toMatch(/^[a-f0-9]{40}$/);
    expect(id).not.toContain('7K3P');
  });
});

describe('Mã gia đình: hòa trộn không mất tiến độ', () => {
  it('bài học lấy điểm/sao cao hơn, bước nào cũng giữ', () => {
    const a = dump({ progress: [{ childId: 'c1', lessonId: 'L1', stars: 2, bestScore: 0.7, tries: 1, steps: { s1: 1 }, missedWords: [], firstDoneAt: '2026-12-02', lastDoneAt: '2026-12-02' }] });
    const b = dump({ progress: [{ childId: 'c1', lessonId: 'L1', stars: 3, bestScore: 0.9, tries: 2, steps: { s2: 0.5 }, missedWords: ['cat'], firstDoneAt: '2026-12-01', lastDoneAt: '2026-12-05' }, { childId: 'c1', lessonId: 'L2', stars: 1, bestScore: 0.3, tries: 1, steps: {}, missedWords: [], firstDoneAt: 'x', lastDoneAt: 'x' }] });
    const m = mergeDumps(a, b);
    const p = (m.stores.progress as any[]).find((x) => x.lessonId === 'L1');
    expect(p).toMatchObject({ stars: 3, bestScore: 0.9, tries: 2, steps: { s1: 1, s2: 0.5 }, firstDoneAt: '2026-12-01', lastDoneAt: '2026-12-05', missedWords: ['cat'] });
    expect(m.stores.progress).toHaveLength(2);
    expect(sameData(mergeDumps(m, a), m)).toBe(true); // gộp lại lần nữa không đổi
  });
  it('ngọc: đã kiếm lấy cao hơn, đã tiêu lấy cao hơn; quà gộp', () => {
    const a = { childId: 'gift:c1', gems: 50, earned: 200, days: ['2026-12-01', '2026-12-02'], streak: 2, lastDay: '2026-12-02', owned: [{ id: 'balloon', at: '1' }], pending: [], delivered: [], log: [], listenCarry: 0 };
    const b = { childId: 'gift:c1', gems: 120, earned: 180, days: ['2026-12-03'], streak: 1, lastDay: '2026-12-03', owned: [{ id: 'ball', at: '2' }], pending: [], delivered: [], log: [], listenCarry: 0 };
    const m = mergeGifts(a, b);
    expect(m.earned).toBe(200);
    expect(m.gems).toBe(50); // tiêu nhiều nhất 150
    expect(m.days).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
    expect(m.owned.map((o: any) => o.id).sort()).toEqual(['ball', 'balloon']);
    expect(m.lastDay).toBe('2026-12-03');
  });
  it('quà thật đã trao ở máy kia thì hết "chờ trao"', () => {
    const a = { childId: 'gift:c1', gems: 0, earned: 0, days: [], owned: [], pending: [{ id: 'f1', at: '1' }], delivered: [], log: [] };
    const b = { childId: 'gift:c1', gems: 0, earned: 0, days: [], owned: [], pending: [], delivered: [{ id: 'f1', at: '9' }], log: [] };
    const m = mergeGifts(a, b);
    expect(m.pending).toEqual([]);
    expect(m.delivered).toHaveLength(1);
  });
  it('tên con sửa sau cùng thắng; hồ sơ đã xóa không hồi sinh', () => {
    const a = dump({ children: [kid('c1', 'Su', { updatedAt: '2026-12-10' }), kid('c2', 'Bin')], rewards: [{ childId: GONE, ids: { c2: '2026-12-11' } }] });
    const b = dump({ children: [kid('c1', 'Su Su', { updatedAt: '2026-12-12' }), kid('c2', 'Bin')], progress: [{ childId: 'c2', lessonId: 'L', steps: {} }] });
    const m = mergeDumps(a, b);
    expect((m.stores.children as any[]).map((c) => c.name)).toEqual(['Su Su']);
    expect(m.stores.progress).toEqual([]);
  });
  it('PIN theo lần đổi gần nhất, khóa tạm giữ của máy này', () => {
    const a = dump({ parent: [{ pin: { hash: 'A' }, updatedAt: '2026-12-01', fails: 3, lockLevel: 1, lockUntil: 5, resetStartedAt: null }] });
    const b = dump({ parent: [{ pin: { hash: 'B' }, updatedAt: '2026-12-09', fails: 0, lockLevel: 0, lockUntil: 0, resetStartedAt: null }] });
    expect(mergeDumps(a, b).stores.parent[0]).toMatchObject({ pin: { hash: 'B' }, fails: 3, lockUntil: 5 });
  });
  it('hồ sơ cùng tên ở hai trình duyệt gộp thành một bé khi nhập mã', () => {
    const local = dump({ children: [kid('cA', 'Su')], progress: [{ childId: 'cA', lessonId: 'L1', stars: 3, steps: {} }], rewards: [{ childId: 'cA', stars: 30 }, { childId: 'gift:cA', gems: 5, earned: 5 }] });
    const remote = dump({ children: [kid('cB', ' su ')], progress: [{ childId: 'cB', lessonId: 'L2', stars: 2, steps: {} }], rewards: [{ childId: 'cB', stars: 10 }] });
    const m = mergeDumps(unifyChildren(local, remote), remote);
    expect((m.stores.children as any[]).map((c) => c.id)).toEqual(['cB']);
    expect((m.stores.progress as any[]).map((p) => p.childId)).toEqual(['cB', 'cB']);
    expect((m.stores.rewards as any[]).find((r) => r.childId === 'cB').stars).toBe(30);
    expect((m.stores.rewards as any[]).some((r) => r.childId === 'gift:cB')).toBe(true);
  });
});

describe('Mã gia đình: hai trình duyệt đồng bộ qua máy chủ Apps Script', () => {
  let gas: ReturnType<typeof makeGas>;
  const ls: Record<string, Record<string, string>> = {};
  /** Chuyển sang "trình duyệt" khác: kho IndexedDB + localStorage riêng. */
  async function use(name: string) {
    for (const k of Object.keys(localStorage)) { (ls[cur] ??= {})[k] = localStorage.getItem(k)!; }
    localStorage.clear();
    for (const [k, v] of Object.entries(ls[name] ?? {})) localStorage.setItem(k, v);
    cur = name;
    await db.openDb('vk-' + name);
  }
  let cur = 'chrome';
  beforeEach(async () => {
    await db.closeDb(); (globalThis as any).indexedDB = new IDBFactory();
    localStorage.clear(); for (const k of Object.keys(ls)) delete ls[k]; cur = 'chrome';
    gas = makeGas();
    vi.stubGlobal('fetch', gas.fetch);
    S._setUrl('https://script.google.com/macros/s/x/exec');
    await db.openDb('vk-chrome');
  });

  it('Chrome tạo mã → Brave nhập mã nhận đủ → học thêm hai bên → cả hai giống nhau', async () => {
    await db.put('parent', { pin: { hash: 'P' }, updatedAt: '2026-12-01', fails: 0, lockLevel: 0, lockUntil: 0, resetStartedAt: null });
    await db.put('children', kid('c1', 'Bống'));
    await db.put('progress', { childId: 'c1', lessonId: 'L1', stars: 2, bestScore: 0.6, tries: 1, steps: {}, missedWords: [], firstDoneAt: 'a', lastDoneAt: 'a' });
    const s = await S.createFamily();
    expect(S.normCode(s.code)).toBe(s.code);
    // Máy chủ chỉ có mã băm + dữ liệu mã hóa
    const sheet = gas.book.getSheetByName('Đồng bộ')!;
    expect(sheet.rows).toHaveLength(2);
    expect(JSON.stringify(sheet.rows)).not.toContain('Bống'); // tên con không lộ (base64 không có chữ có dấu)
    expect(JSON.stringify(sheet.rows)).not.toContain('"children"');
    expect(JSON.stringify(sheet.rows)).not.toContain(s.code);

    await use('brave');
    await expect(S.joinFamily('VK-AAAA-BBBB-CCCC')).rejects.toThrow(/Không tìm thấy/);
    expect(await S.joinFamily(s.code.toLowerCase())).toBe(1);
    expect((await db.get('parent')).pin.hash).toBe('P');
    await db.put('progress', { childId: 'c1', lessonId: 'L2', stars: 3, bestScore: 1, tries: 1, steps: {}, missedWords: [], firstDoneAt: 'b', lastDoneAt: 'b' });
    await S.syncNow();

    await use('chrome');
    await db.put('progress', { childId: 'c1', lessonId: 'L1', stars: 3, bestScore: 0.9, tries: 2, steps: {}, missedWords: [], firstDoneAt: 'a', lastDoneAt: 'c' });
    await S.syncNow();
    const chrome = await db.all('progress');
    await use('brave');
    await S.syncNow();
    const brave = await db.all('progress');
    expect(brave).toEqual(chrome);
    expect(chrome.map((p: any) => [p.lessonId, p.stars])).toEqual([['L1', 3], ['L2', 3]]);
  });

  it('gửi cùng lúc (xung đột): máy gửi sau hòa trộn lại, không mất bài nào', async () => {
    await db.put('children', kid('c1', 'Su'));
    const { code } = await S.createFamily();
    await use('ipad'); await S.joinFamily(code);
    // iPad học L9 và gửi trước
    await db.put('progress', { childId: 'c1', lessonId: 'L9', stars: 1, steps: {} });
    await S.syncNow();
    // Chrome vẫn giữ phiên bản cũ, học L8 rồi gửi → máy chủ báo xung đột, Chrome tự gộp
    await use('chrome');
    await db.put('progress', { childId: 'c1', lessonId: 'L8', stars: 1, steps: {} });
    await S.syncNow();
    expect((await db.all('progress')).map((p: any) => p.lessonId).sort()).toEqual(['L8', 'L9']);
    expect(S.state()!.err).toBeNull();
  });

  it('dữ liệu lớn chia nhiều ô bảng tính, đọc lại đủ', async () => {
    await db.put('children', kid('c1', 'Su'));
    for (let i = 0; i < 1500; i++) await db.put('vocab', { childId: 'c1', wordId: 'w' + i, word: Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16)).join(''), box: 0, due: '', addedAt: '', right: 0, wrong: 0, strand: 'B' });
    const { code } = await S.createFamily();
    const row = gas.book.getSheetByName('Đồng bộ')!.rows[1];
    expect(row.length).toBeGreaterThan(5); // nhiều ô
    await use('edge'); await S.joinFamily(code);
    expect(await db.all('vocab')).toHaveLength(1500);
  });

  it('Apps Script chưa cập nhật: báo rõ, không hỏng app', async () => {
    vi.stubGlobal('fetch', async () => new Response('ok'));
    await expect(S.createFamily()).rejects.toThrow(/chưa sẵn sàng/);
    expect(S.isOn()).toBe(false);
  });

  it('máy chủ vẫn nhận Tiến độ học tập/Góp ý như cũ, chặn rác', () => {
    expect(gas.doPost({ postData: { contents: JSON.stringify({ kind: 'feedback', inst: 'abc', text: 'hay' }) } }).s).toBe('ok');
    expect(gas.doPost({ postData: { contents: '=HYPERLINK(1)' } }).s).toBe('bad');
    expect(gas.doPost({ postData: { contents: JSON.stringify({ kind: 'sync', op: 'pull', id: 'không hợp lệ' }) } }).s).toContain('"bad"');
    expect(gas.book.getSheets()[0].rows).toHaveLength(1);
  });
});
