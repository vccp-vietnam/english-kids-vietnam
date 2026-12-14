// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest';
import { KEY, shouldNudge, snooze, SNOOZE_DAYS, desktopBrowser } from '../app/shell/install';

const WIN_CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const WIN_EDGE = WIN_CHROME + ' Edg/131.0.0.0';
const ZALO = 'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 Zalo android';

describe('Thẻ nhắc tạo biểu tượng ngoài màn hình', () => {
  beforeEach(() => localStorage.clear());
  it('chưa hỏi lần nào: hiện', () => expect(shouldNudge(Date.now(), WIN_CHROME)).toBe(true));
  it('đã thấy màn hướng dẫn mà chưa cài: vẫn nhắc', () => { localStorage.setItem(KEY, 'asked'); expect(shouldNudge(Date.now(), WIN_CHROME)).toBe(true); });
  it('bấm Để sau: ẩn, hết hạn thì nhắc lại', () => {
    const t = Date.now(); snooze(t);
    expect(shouldNudge(t + 86_400_000, WIN_CHROME)).toBe(false);
    expect(shouldNudge(t + SNOOZE_DAYS * 86_400_000, WIN_CHROME)).toBe(true);
  });
  it('đã cài: không nhắc, Để sau không ghi đè', () => { localStorage.setItem(KEY, 'installed'); snooze(); expect(localStorage.getItem(KEY)).toBe('installed'); expect(shouldNudge(Date.now(), WIN_CHROME)).toBe(false); });
  it('trong Zalo/Facebook: không nhắc', () => expect(shouldNudge(Date.now(), ZALO)).toBe(false));
  it('nhận đúng trình duyệt máy tính', () => {
    expect(desktopBrowser(WIN_CHROME)).toBe('chrome');
    expect(desktopBrowser(WIN_EDGE)).toBe('edge');
    expect(desktopBrowser('Mozilla/5.0 (Windows NT 10.0; rv:133.0) Gecko/20100101 Firefox/133.0')).toBe('firefox');
  });
});
