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

describe('Mở bằng Chrome/Safari khi đang trong Zalo/Facebook', async () => {
  const I = await import('../app/shell/install');
  const FB_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/470.0]';
  const MSG = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 [FBAN/MessengerForiOS;FBAV/460.0]';
  const BRAVE_AND = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  beforeEach(() => localStorage.clear());
  it('gọi đúng tên app', () => {
    expect(I.embeddedName(ZALO)).toBe('Zalo');
    expect(I.embeddedName(FB_IOS)).toBe('Facebook');
    expect(I.embeddedName(MSG)).toBe('Messenger');
  });
  it('nhận trình duyệt nhúng, không nhầm Chrome/Brave thật', () => {
    expect(I.isEmbedded(ZALO)).toBe(true);
    expect(I.isEmbedded(FB_IOS)).toBe(true);
    expect(I.isEmbedded(BRAVE_AND)).toBe(false);
  });
  it('link Safari và Chrome giữ nguyên đường dẫn + #route', () => {
    const href = 'https://vccp-vietnam.github.io/english-kids-vietnam/#/join?c=VK-ABCD';
    expect(I.safariUrl(href)).toBe('x-safari-' + href);
    expect(I.chromeIntent(href)).toContain('intent://vccp-vietnam.github.io/english-kids-vietnam/#/join?c=VK-ABCD#Intent;scheme=https;package=com.android.chrome');
  });
  it('đã có biểu tượng mà mở bằng tab: nhắc, Đã hiểu thì 7 ngày sau mới nhắc', () => {
    expect(I.shouldTipIcon(Date.now(), WIN_CHROME)).toBe(false);
    localStorage.setItem(KEY, 'installed');
    const t = Date.now();
    expect(I.shouldTipIcon(t, WIN_CHROME)).toBe(true);
    expect(I.shouldTipIcon(t, ZALO)).toBe(false);
    I.hideTipIcon(t);
    expect(I.shouldTipIcon(t + 86_400_000, WIN_CHROME)).toBe(false);
    expect(I.shouldTipIcon(t + 7 * 86_400_000, WIN_CHROME)).toBe(true);
  });
});
