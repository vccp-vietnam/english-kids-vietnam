import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../app/core';
import * as T from '../app/modules/m13-parent/transfer';
import { isEmbedded, chromeIntent } from '../app/shell/install';

beforeEach(async () => { await db.closeDb(); (globalThis as any).indexedDB = new IDBFactory(); await db.openDb('t'); });

describe('Chuyển máy bằng QR', () => {
  it('khóa bằng mã ghép, sai mã thì không mở được', async () => {
    const obj = { a: 'Bống', n: [1, 2, 3], long: 'x'.repeat(5000) };
    const p = await T.seal(obj, '123456');
    expect(p.length).toBeLessThan(2000); // có nén
    expect(await T.open(p, '123456')).toEqual(obj);
    await expect(T.open(p, '000000')).rejects.toThrow(/Mã ghép không đúng/);
    await expect(T.open('@@@', '123456')).rejects.toThrow(/định dạng/);
  });
  it('chia khung, nhận lộn xộn và trùng vẫn ghép đúng; đổi phiên thì làm lại', () => {
    const s = 'abc'.repeat(700);
    const f = T.toFrames(s, 500);
    expect(f.length).toBe(5);
    const c = new T.Collector();
    for (const x of [f[3], f[0], f[3], 'rác', f[4], f[1]]) c.add(x);
    expect(c.done).toBe(false);
    expect(c.missing()).toEqual([3]);
    c.add(f[2]);
    expect(c.done).toBe(true);
    expect(c.join()).toBe(s);
    const g = T.toFrames('khác', 500);
    c.add(g[0]);
    expect(c.join()).toBe('khác');
  });
  it('chuyển toàn bộ dữ liệu gia đình sang máy mới', async () => {
    await db.put('children', { id: 'c1', name: 'Su' });
    await db.put('vocab', { childId: 'c1', wordId: 'cat', box: 2 });
    const code = T.makePairCode();
    expect(code).toMatch(/^\d{6}$/);
    const { packed, frames } = await T.exportFamily(code);
    const c = new T.Collector(); frames.forEach((x) => c.add(x));
    await db.clearAll();
    expect(await T.importFamily(c.join(), code)).toBe(1);
    expect(await db.get('vocab', ['c1', 'cat'])).toMatchObject({ box: 2 });
    expect(packed).toBe(c.join());
    // Dán cả tin nhắn Zalo/email (có dòng tiêu đề) vẫn nhận được.
    expect(await T.importFamily(`Mã sao lưu VietKids English (mã ghép gửi riêng):\n${packed}`, code)).toBe(1);
  });
});

describe('Trình duyệt nhúng', () => {
  it('nhận ra Zalo, Facebook, WebView; Chrome/Safari thật thì không', () => {
    expect(isEmbedded('Mozilla/5.0 (Linux; Android 13; SM-A505F) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 Zalo android/12')).toBe(true);
    expect(isEmbedded('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/FBIOS;FBAV/440]')).toBe(true);
    expect(isEmbedded('Mozilla/5.0 (Linux; Android 13; Pixel; wv) AppleWebKit/537.36 Version/4.0 Chrome/120 Mobile Safari/537.36')).toBe(true);
    expect(isEmbedded('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148')).toBe(true);
    expect(isEmbedded('Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36')).toBe(false);
    expect(isEmbedded('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')).toBe(false);
    expect(chromeIntent('https://vccp-vietnam.github.io/english-kids-vietnam/beta/#/about')).toMatch(/^intent:\/\/vccp-vietnam\.github\.io\/english-kids-vietnam\/beta\/#\/about#Intent;scheme=https;package=com\.android\.chrome;/);
  });
});
