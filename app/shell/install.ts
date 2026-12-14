/** Thêm app ra màn hình chính (M14): bắt lời mời cài của Chrome/Android, nhận biết iPhone và trình duyệt trong Zalo/Facebook. */
/** Bản thử /beta/ nhớ riêng, không lẫn với bản chính (cùng tên miền). */
export const KEY = (import.meta.env?.BASE_URL ?? '/').includes('/beta/') ? 'vk-beta-install' : 'vk-install';
let deferred: any = null;
const subs = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; subs.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { deferred = null; localStorage.setItem(KEY, 'installed'); subs.forEach((f) => f()); });
}

/** Trình duyệt nhúng trong app khác (Zalo, Facebook, Messenger, Claude, TikTok…): kho dữ liệu riêng, dễ mất → không cho tạo dữ liệu ở đó. */
export function isEmbedded(ua = navigator.userAgent): boolean {
  if (/Zalo|FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger|Line\/|MicroMessenger|TikTok|musical_ly|Bytedance|Snapchat|Claude|Telegram|KAKAOTALK|GSA\//i.test(ua)) return true;
  if (/Android/i.test(ua) && /; wv\)/.test(ua)) return true; // Android WebView
  const ios = /iPhone|iPad|iPod/i.test(ua);
  if (ios && !/Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)) return true; // WKWebView trong app khác
  return false;
}
/** Tên ứng dụng đang nhúng trang (để lời nhắc nói đúng tên). */
export function embeddedName(ua = navigator.userAgent): string {
  if (/Zalo/i.test(ua)) return 'Zalo';
  if (/Messenger|FB_IAB\/Orca|FBAN\/Messenger/i.test(ua)) return 'Messenger';
  if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return 'Facebook';
  if (/Instagram/i.test(ua)) return 'Instagram';
  if (/TikTok|musical_ly|Bytedance/i.test(ua)) return 'TikTok';
  if (/Telegram/i.test(ua)) return 'Telegram';
  if (/MicroMessenger/i.test(ua)) return 'WeChat';
  if (/Line\//i.test(ua)) return 'Line';
  if (/Claude/i.test(ua)) return 'Claude';
  if (/GSA\//i.test(ua)) return 'Google';
  return 'ứng dụng khác';
}
export const isAndroid = (ua = navigator.userAgent) => /Android/i.test(ua);
export const isIOS = (ua = navigator.userAgent) => /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
/** Link mở thẳng trang hiện tại bằng Chrome trên Android. */
export function chromeIntent(href = location.href): string {
  const u = new URL(href);
  return `intent://${u.host}${u.pathname}${u.search}${u.hash}#Intent;scheme=${u.protocol.replace(':', '')};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}

/** iPhone (iOS 17+): lược đồ x-safari-https:// mở thẳng trang bằng Safari từ trình duyệt nhúng. */
export function safariUrl(href = location.href): string {
  return 'x-safari-' + href;
}

/** Máy đã có biểu tượng ngoài màn hình (cài từ trình duyệt này) nhưng đang mở bằng tab trình duyệt. */
export function hasIconButInTab(ua = navigator.userAgent): boolean {
  return localStorage.getItem(KEY) === 'installed' && platform(ua) !== 'installed' && !isEmbedded(ua);
}
const TIP = KEY + '-tip';
/** Lời nhắc "lần sau chạm biểu tượng": tắt thì 7 ngày sau mới nhắc lại. */
export function shouldTipIcon(now = Date.now(), ua = navigator.userAgent): boolean {
  if (!hasIconButInTab(ua)) return false;
  return now - Number(localStorage.getItem(TIP) ?? 0) >= 7 * 86_400_000;
}
export const hideTipIcon = (now = Date.now()) => localStorage.setItem(TIP, String(now));

export type Platform = 'installed' | 'prompt' | 'ios' | 'ios-other' | 'inapp' | 'android' | 'desktop';
export function platform(ua = navigator.userAgent): Platform {
  if (matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone) return 'installed';
  if (isEmbedded(ua)) return 'inapp';
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS/i.test(ua) ? 'ios-other' : 'ios';
  if (deferred) return 'prompt';
  return /Android/i.test(ua) ? 'android' : 'desktop';
}
export const canPrompt = () => !!deferred;
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  deferred.prompt();
  const r = await deferred.userChoice.catch(() => ({ outcome: 'dismissed' }));
  deferred = null;
  if (r.outcome === 'accepted') localStorage.setItem(KEY, 'installed');
  return r.outcome === 'accepted';
}
export function onInstallChange(f: () => void) { subs.add(f); return () => subs.delete(f); }
/** Đã hỏi sau thiết lập chưa (màn hướng dẫn to chỉ tự hiện một lần). */
export const asked = () => !!localStorage.getItem(KEY);
export const markAsked = () => { if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, 'asked'); };

/** Bố mẹ bấm "Để sau": nhắc lại sau ngần này ngày. */
export const SNOOZE_DAYS = 3;
export const snooze = (now = Date.now()) => { if (localStorage.getItem(KEY) !== 'installed') localStorage.setItem(KEY, `later:${now}`); };
/** Có nên hiện thẻ nhỏ "Tạo biểu tượng ngoài màn hình" không (màn chọn con, bản đồ). */
export function shouldNudge(now = Date.now(), ua = navigator.userAgent): boolean {
  const pf = platform(ua);
  if (pf === 'installed' || pf === 'inapp') return false;
  const v = localStorage.getItem(KEY) ?? '';
  if (v === 'installed') return false;
  const m = /^later:(\d+)$/.exec(v);
  return !m || now - Number(m[1]) >= SNOOZE_DAYS * 86_400_000;
}
/** Trình duyệt máy tính, để hướng dẫn đúng menu. */
export type Desktop = 'edge' | 'chrome' | 'firefox' | 'safari' | 'other';
export function desktopBrowser(ua = navigator.userAgent): Desktop {
  if (/Edg\//.test(ua)) return 'edge';
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Chrome\/|Chromium\//.test(ua)) return /OPR\/|YaBrowser|SamsungBrowser/.test(ua) ? 'other' : 'chrome';
  if (/Safari\//.test(ua) && /Macintosh/.test(ua)) return 'safari';
  return 'other';
}
