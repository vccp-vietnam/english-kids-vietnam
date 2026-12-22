/**
 * Giọng Thầy Mía: lời soạn sẵn đọc trước bằng giọng nam Mỹ (Kokoro am_michael), dồn thành v.bin + v.json trong gói (tools/pack.mjs).
 * Mỗi câu đơn một đoạn. Câu có lời riêng của bé (câu được sửa…) không có sẵn thì dùng giọng đọc của máy, ép về giọng nam.
 */
import { contentUrl } from '../../m04-packs';
import { playClip, stopClip } from '../../m02-audio';

/** Tách lời thành từng câu; giống split() trong tools/gen/tutor_voice.py. */
export const split = (s: string): string[] =>
  s.replace(/([.!?]["”']?)\s+(?=["“A-Z0-9])/g, '$1\n').replace(/: /g, ':\n').replace(/\b(Mrs?)\.\n/g, '$1. ').split('\n').map((x) => x.trim()).filter(Boolean);

/** Mã câu (FNV-1a), không phân biệt hoa thường và dấu cuối câu; "?" giữ lại vì ngữ điệu khác. */
export function key(s: string): string {
  let h = 0x811c9dc5;
  for (const b of new TextEncoder().encode(s.toLowerCase().replace(/[.!:,]+$/, ''))) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}

type Bank = { at: Record<string, [number, number]>; bin: Blob };
export type Voice = (text: string) => Blob | undefined;

/** Nạp giọng của các gói; gói nào chưa có giọng thì bỏ qua (thầy vẫn nói bằng giọng máy). */
export async function loadVoice(units: string[]): Promise<Voice> {
  const banks = (await Promise.all(units.map(async (u): Promise<Bank | null> => {
    try {
      const [i, b] = await Promise.all([fetch(contentUrl(`tutor/${u}/v.json`)), fetch(contentUrl(`tutor/${u}/v.bin`))]);
      return i.ok && b.ok ? { at: await i.json(), bin: await b.blob() } : null;
    } catch { return null; }
  }))).filter((x): x is Bank => !!x);
  return (text) => {
    const k = key(text), bank = banks.find((x) => x.at[k]);
    return bank && bank.bin.slice(bank.at[k][0], bank.at[k][0] + bank.at[k][1], 'audio/mpeg');
  };
}

// ---------- Giọng đọc của máy ----------
const MALE = /\b(male|guy|aaron|alex|fred|tom|evan|davis|eric|roger|steffan|christopher|nathan|reed|eddy|mark|david)\b|en-us-x-(iol|iom|tpd)/i;
const isMale = (v: SpeechSynthesisVoice) => MALE.test(`${v.name} ${v.voiceURI}`) && !/female/i.test(v.name);
let run = 0;

function device(text: string, slow: boolean): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === 'undefined') return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = slow ? 0.65 : 0.88;
    const us = speechSynthesis.getVoices().filter((v) => /^en[-_]US/i.test(v.lang));
    const v = us.find(isMale) ?? us.find((x) => x.localService) ?? us[0];
    if (v) u.voice = v;
    // Máy chỉ có giọng nữ: hạ cao độ cho thành giọng trầm.
    if (!v || !isMale(v)) u.pitch = 0.55;
    // Có máy không bao giờ báo đọc xong: tự đi tiếp theo độ dài câu.
    const t = setTimeout(resolve, 2500 + text.length * (slow ? 140 : 100));
    u.onend = u.onerror = () => { clearTimeout(t); resolve(); };
    speechSynthesis.speak(u);
  });
}

/** Ngừng nói ngay. */
export function hush() { run++; stopClip(); try { speechSynthesis?.cancel(); } catch { /* máy không có giọng đọc */ } }

/** Thầy nói; tên bé chỉ hiện trên màn hình, không đọc, để cả câu là giọng thầy. */
export async function say(voice: Voice | null, text: string, slow: boolean, name = ''): Promise<void> {
  const me = run;
  for (const s of split(name ? text.replace(`, ${name}!`, '!') : text)) {
    if (me !== run) return;
    const clip = voice?.(s);
    if (!clip) { await device(s, slow); continue; }
    const url = URL.createObjectURL(clip);
    await playClip(url, slow ? 0.75 : 1);
    URL.revokeObjectURL(url);
  }
}
