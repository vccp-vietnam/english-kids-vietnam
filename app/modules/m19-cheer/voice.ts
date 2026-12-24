/** Giọng nói ngắn của Pu & Lucky: ưu tiên MP3 Kokoro trong gói ui-praise; chưa có thì dùng giọng máy Mỹ (en-US). */
import { playClip, sfxEnabled } from '../m02-audio';
import { contentUrl } from '../m04-packs';

const PACK = 'ui/praise';
const known = new Map<string, Promise<boolean>>();

function hasClip(url: string): Promise<boolean> {
  let p = known.get(url);
  if (!p) {
    p = fetch(url, { method: 'HEAD' }).then((r) => r.ok && (r.headers.get('content-type') ?? '').startsWith('audio')).catch(() => false);
    known.set(url, p);
  }
  return p;
}

/** Đọc bằng giọng của máy (tên bé, hoặc khi chưa có MP3). Xong hoặc lỗi đều trả về, không treo. */
export function machineSay(text: string, rate = 0.85): Promise<void> {
  return new Promise((resolve) => {
    const s = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
    if (!s || !sfxEnabled()) return resolve();
    try {
      s.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US'; u.rate = rate; u.pitch = 1.1;
      const v = s.getVoices().find((x) => x.lang === 'en-US');
      if (v) u.voice = v;
      u.onend = u.onerror = () => resolve();
      s.speak(u);
      setTimeout(resolve, 6000);
    } catch { resolve(); }
  });
}

/** Nói một câu mẫu: key là tên file trong gói (không có .mp3), text là câu dự phòng. */
export async function say(key: string, text: string, cancelled: () => boolean = () => false): Promise<void> {
  if (!sfxEnabled()) return;
  const url = contentUrl(`${PACK}/audio/${key}.mp3`);
  const ok = await hasClip(url);
  if (cancelled()) return; // đã bấm Later / Let's go trong lúc chờ kiểm file: không đọc chen vào màn hình khác
  return ok ? playClip(url) : machineSay(text);
}

/** Đọc file tiếng ở đường dẫn url; chưa có file thì dùng giọng máy đọc text. */
export async function sayUrl(url: string, text: string): Promise<void> {
  if (!sfxEnabled()) return;
  return (await hasClip(url)) ? playClip(url) : machineSay(text);
}

/** Dừng hẳn mọi lời đang đọc và hủy các câu đang chờ phát. */
export function stopVoice() {
  try { speechSynthesis?.cancel(); } catch { /* không có giọng máy */ }
}

/** Kiểm trước các file sắp đọc (chạy song song) để chuỗi chào không phải chờ mạng giữa các mảnh. */
export function warm(keys: string[]) { keys.forEach((k) => void hasClip(contentUrl(`${PACK}/audio/${k}.mp3`))); }
