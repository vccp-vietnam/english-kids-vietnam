/** Thêm app ra màn hình chính (M14): bắt lời mời cài của Chrome/Android, nhận biết iPhone và trình duyệt trong Zalo/Facebook. */
export const KEY = 'vk-install';
let deferred: any = null;
const subs = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; subs.forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { deferred = null; localStorage.setItem(KEY, 'installed'); subs.forEach((f) => f()); });
}

export type Platform = 'installed' | 'prompt' | 'ios' | 'ios-other' | 'inapp' | 'android' | 'desktop';
export function platform(ua = navigator.userAgent): Platform {
  if (matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone) return 'installed';
  if (/Zalo|FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\//i.test(ua)) return 'inapp';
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
/** Đã hỏi sau thiết lập chưa (chỉ tự hiện một lần). */
export const asked = () => !!localStorage.getItem(KEY);
export const markAsked = () => { if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, 'asked'); };
