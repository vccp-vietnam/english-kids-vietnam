import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db, on } from '../app/core';
import { loadSettings } from '../app/core/settings';
import * as P from '../app/modules/m05-setup/pin';

let t = 1_000_000;
beforeEach(async () => {
  await db.closeDb();
  (globalThis as any).indexedDB = new IDBFactory();
  await db.openDb('t');
  await loadSettings();
  t = 1_000_000;
  P._setClock(() => t);
});

const setup = () => P.setupParent({ pin: '2468', question: P.SECURITY_QUESTIONS[0], answer: 'Trường Lê Lợi' });

describe('PIN', () => {
  it('không lưu PIN, câu trả lời, mã khôi phục gốc', async () => {
    const code = await setup();
    const raw = JSON.stringify(await db.get('parent'));
    expect(raw).not.toContain('2468');
    expect(raw).not.toContain('loi');
    expect(raw).not.toContain(code.replace('-', ''));
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
  });
  it('PIN 4–6 số', async () => {
    await expect(P.setupParent({ pin: '12', question: 'q', answer: 'a' })).rejects.toThrow();
    await expect(P.setupParent({ pin: '1234567', question: 'q', answer: 'a' })).rejects.toThrow();
    expect(P.isValidPin('123456')).toBe(true);
  });
  it('đúng thì mở, sai thì báo còn mấy lần', async () => {
    await setup();
    expect(await P.verifyPin('2468')).toEqual({ ok: true });
    expect(await P.verifyPin('0000')).toMatchObject({ ok: false, locked: false, triesLeft: 4 });
  });
  it('sai 5 lần khóa 30 giây → 2 phút → 5 phút → vẫn 5 phút; đúng thì về 0', async () => {
    await setup();
    const fail5 = async () => { let r: any; for (let i = 0; i < 5; i++) r = await P.verifyPin('1111'); return r; };
    expect((await fail5()).remainingMs).toBe(30_000);
    expect(await P.verifyPin('2468')).toMatchObject({ ok: false, locked: true }); // đúng PIN nhưng đang khóa
    t += 30_000;
    expect((await fail5()).remainingMs).toBe(120_000);
    t += 120_000;
    expect((await fail5()).remainingMs).toBe(300_000);
    t += 300_000;
    expect((await fail5()).remainingMs).toBe(300_000);
    t += 300_000;
    expect(await P.verifyPin('2468')).toEqual({ ok: true });
    expect((await fail5()).remainingMs).toBe(30_000);
  });
  it('đổi PIN cần PIN cũ', async () => {
    await setup();
    expect(await P.changePin('0000', '1357')).toBe(false);
    expect(await P.changePin('2468', '1357')).toBe(true);
    expect((await P.verifyPin('1357')).ok).toBe(true);
  });
});

describe('Khôi phục 3 lớp', () => {
  it('lớp 1: câu trả lời không phân biệt dấu, hoa thường, khoảng trắng', async () => {
    await setup();
    expect(await P.recoverWithAnswer('truong le loi', '9999')).toBe(true);
    expect((await P.verifyPin('9999')).ok).toBe(true);
    expect(await P.recoverWithAnswer('trường khác', '1111')).toBe(false);
  });
  it('lớp 2: mã khôi phục, gõ thường hoặc thiếu gạch vẫn được; mã mới thay mã cũ', async () => {
    const code = await setup();
    expect(await P.recoverWithCode(code.toLowerCase().replace('-', ' '), '5555')).toBe(true);
    const code2 = (await P.regenerateRecovery('5555'))!;
    expect(await P.recoverWithCode(code, '1111')).toBe(false);
    expect(await P.recoverWithCode(code2, '1111')).toBe(true);
  });
  it('lớp 3: chờ đủ 15 phút mới đặt được PIN mới, tính cả khi đóng app', async () => {
    await setup();
    const readyAt = await P.startReset();
    expect(readyAt).toBe(t + 15 * 60_000);
    t += 14 * 60_000;
    expect(await P.completeReset('7777')).toBe(false);
    expect((await P.resetState()).ready).toBe(false);
    t += 60_000;
    expect((await P.resetState()).ready).toBe(true);
    expect(await P.completeReset('7777')).toBe(true);
    expect((await P.verifyPin('7777')).ok).toBe(true);
  });
  it('khôi phục được cả khi đang khóa tạm, và báo sự kiện', async () => {
    await setup();
    for (let i = 0; i < 5; i++) await P.verifyPin('0000');
    const seen = vi.fn();
    on('parent:changed', seen);
    expect(await P.recoverWithAnswer('Trường Lê Lợi', '8080')).toBe(true);
    expect((await P.verifyPin('8080')).ok).toBe(true);
    expect(seen).toHaveBeenCalledWith({ what: 'recover-answer' });
  });
  it('dữ liệu của con không bị đụng tới khi khôi phục', async () => {
    await setup();
    await db.put('children', { id: 'c1', name: 'Bống' });
    await P.startReset(); t += 15 * 60_000; await P.completeReset('1212');
    expect(await db.all('children')).toEqual([{ id: 'c1', name: 'Bống' }]);
  });
});

describe('Đọc số bằng chữ (thử thách người lớn)', () => {
  it.each([
    [427, 'bốn trăm hai mươi bảy'], [105, 'một trăm linh năm'], [115, 'một trăm mười lăm'],
    [221, 'hai trăm hai mươi mốt'], [354, 'ba trăm năm mươi tư'], [510, 'năm trăm mười'], [990, 'chín trăm chín mươi'], [725, 'bảy trăm hai mươi lăm'],
  ])('%i → %s', (n, w) => expect(P.vietNumber(n)).toBe(w));
  it('câu trả lời được chuẩn hóa', () => expect(P.normalizeAnswer(' Đà Nẵng! ')).toBe('danang'));
});
