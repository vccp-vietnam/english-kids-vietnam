/**
 * M3 · Giọng nói — nhận dạng giọng nói có sẵn trong trình duyệt, so khớp với câu mẫu.
 * Chỉ chạy khi máy hỗ trợ + phụ huynh đã đồng ý + cờ speech bật. Không ghi âm, không lưu giọng.
 */
import { getSetting, isOn } from '../../core';
import { bestMatch, type Level, type MatchResult } from './match';

export { bestMatch, normalize, scoreOne, samePolarity, shortWordsHeard, PASS, type Level, type MatchResult } from './match';
export const M03_VERSION = 'm03-v0.1';

export type Reason = 'unsupported' | 'no-consent' | 'off' | 'denied' | 'no-speech' | 'busy' | 'error';
export interface ListenResult extends MatchResult {
  /** Có lỗi thì không chấm; giao diện hiện lời nhắc theo reason. */
  reason?: Reason;
  alternatives: string[];
}

const Ctor = (): any => (globalThis as any).SpeechRecognition ?? (globalThis as any).webkitSpeechRecognition;

/** Máy/trình duyệt có nhận dạng giọng nói không (Firefox: không). */
export function isSupported(): boolean {
  return typeof Ctor() === 'function';
}

/** Có được hiện nút micro không. */
export function canUse(): boolean {
  return isSupported() && getSetting('micConsent') && isOn('speech');
}

/** Lý do không hiện nút micro (để Sổ liên lạc giải thích cho phụ huynh). */
export function whyNot(): Reason | null {
  if (!isSupported()) return 'unsupported';
  if (!isOn('speech')) return 'off';
  if (!getSetting('micConsent')) return 'no-consent';
  return null;
}

export const REASON_VI: Record<Reason, string> = {
  unsupported: 'Trình duyệt này chưa nghe được giọng nói. Dùng Chrome (Android) hoặc Safari (iPhone).',
  'no-consent': 'Phụ huynh chưa đồng ý dùng micro (bật trong Sổ liên lạc).',
  off: 'Tính năng luyện nói đang tắt.',
  denied: 'Máy chưa cho phép dùng micro. Vào Cài đặt của máy, cho trình duyệt dùng micro.',
  'no-speech': 'Pu chưa nghe thấy gì. Con nói to hơn một chút nhé!',
  busy: 'Đang nghe rồi.',
  error: 'Có lỗi khi nghe. Con thử lại nhé.',
};

let current: any = null;

/**
 * Nghe con nói một lần và chấm với câu mẫu.
 * Gọi từ một lần chạm. Tự dừng khi con ngừng nói hoặc sau timeoutMs.
 */
export function listen(opts: { expected: string | string[]; level?: Level; lang?: string; timeoutMs?: number; onStart?: () => void }): Promise<ListenResult> {
  const level = opts.level ?? 'normal';
  const fail = (reason: Reason): ListenResult => ({ ...bestMatch([], opts.expected, level), reason, alternatives: [] });
  const why = whyNot();
  if (why) return Promise.resolve(fail(why));
  if (current) return Promise.resolve(fail('busy'));

  return new Promise((resolve) => {
    const R = Ctor();
    const rec = new R();
    current = rec;
    rec.lang = opts.lang ?? 'en-US';
    rec.interimResults = false;
    rec.continuous = false;
    rec.maxAlternatives = 5;
    let alts: string[] = [];
    let reason: Reason | undefined;
    let settled = false;
    const finish = (r: ListenResult) => { if (settled) return; settled = true; clearTimeout(timer); clearTimeout(hard); current = null; resolve(r); };
    const timer = setTimeout(() => { try { rec.stop(); } catch {} }, opts.timeoutMs ?? 7000);
    // Một số máy (iPhone, trình duyệt nhúng) gọi stop() mà không bao giờ báo onend: tự kết thúc để con không bị kẹt ở nút micro.
    const hard = setTimeout(() => { try { rec.abort(); } catch {} finish(fail(reason ?? 'error')); }, (opts.timeoutMs ?? 7000) + 2500);
    rec.onstart = () => opts.onStart?.();
    rec.onresult = (ev: any) => {
      for (let i = ev.resultIndex ?? 0; i < ev.results.length; i++)
        for (let k = 0; k < ev.results[i].length; k++) alts.push(ev.results[i][k].transcript);
    };
    rec.onerror = (ev: any) => {
      reason = ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'denied' : ev.error === 'no-speech' ? 'no-speech' : ev.error === 'aborted' ? reason : 'error';
    };
    rec.onend = () => {
      alts = [...new Set(alts.map((a) => a.trim()).filter(Boolean))];
      if (!alts.length) return finish(fail(reason ?? 'no-speech'));
      finish({ ...bestMatch(alts, opts.expected, level), alternatives: alts });
    };
    try {
      rec.start();
    } catch {
      finish(fail('error'));
    }
  });
}

/** Dừng nghe sớm (con bấm lại nút micro). */
export function stop(): void {
  try { current?.stop(); } catch {}
}
export const isListening = () => !!current;
