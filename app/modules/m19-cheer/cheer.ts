/** Khen bằng giọng khi đúng, nhắc nhẹ khi sai (mục 6). Không bao giờ phát tiếng bíp chê. */
import { sfxEnabled } from '../m02-audio';
import { say } from './voice';

export const PRAISE: [string, string][] = [
  ['p-excellent', 'Excellent!'], ['p-goodjob', 'Good job!'], ['p-super', 'Super!'], ['p-welldone', 'Well done!'], ['p-amazing', 'Amazing!'],
  ['p-great', 'Great!'], ['p-fantastic', 'Fantastic!'], ['p-wonderful', 'Wonderful!'], ['p-perfect', 'Perfect!'], ['p-brilliant', 'Brilliant!'],
];
let streak = 0;
let lastKey = '';

export const resetStreak = () => { streak = 0; };
export const rightStreak = () => streak;

/** Chọn câu khen: đúng liên tiếp 3 lần → "You're a star!", còn lại ngẫu nhiên, không trùng câu trước. */
export function pickPraise(n: number, rnd = Math.random): [string, string] {
  if (n > 0 && n % 3 === 0) return ['p-star', "You're a star!"];
  let p: [string, string];
  do { p = PRAISE[Math.floor(rnd() * PRAISE.length)]; } while (p[0] === lastKey && PRAISE.length > 1);
  return p;
}

/** Bé trả lời đúng: vỗ tay + khen bằng giọng. Trả về chữ để hiện và lời hứa "đọc xong". */
export function cheerRight(): { text: string; star: boolean; spoken: Promise<void> } {
  streak++;
  const [key, text] = pickPraise(streak);
  lastKey = key;
  clap();
  return { text, star: key === 'p-star', spoken: say(key, text) };
}

/** Bé trả lời sai: giọng nhẹ "Try again!", không tiếng chê. */
export function cheerWrong(): Promise<void> {
  streak = 0;
  return say('p-try', 'Try again!');
}

let ctx: AudioContext | null = null;
/** Tiếng vỗ tay tổng hợp bằng WebAudio (không cần file): vài nhịp nhiễu ngắn. */
export function clap() {
  if (!sfxEnabled() || typeof AudioContext === 'undefined') return;
  try {
    ctx ??= new AudioContext();
    const c = ctx;
    for (let i = 0; i < 6; i++) {
      const t = c.currentTime + i * 0.07 + Math.random() * 0.03;
      const len = Math.floor(c.sampleRate * 0.06);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let k = 0; k < len; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / len) ** 2;
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 1200; f.Q.value = 0.8;
      const g = c.createGain(); g.gain.value = 0.35;
      src.connect(f); f.connect(g); g.connect(c.destination); src.start(t);
    }
  } catch { /* trình duyệt chưa cho phát tiếng */ }
}

/** Nhạc chiến thắng ngắn (lễ trao cúp). */
export function fanfare() {
  if (!sfxEnabled() || typeof AudioContext === 'undefined') return;
  try {
    ctx ??= new AudioContext();
    const c = ctx;
    [523, 659, 784, 1047, 784, 1047].forEach((hz, i) => {
      const t = c.currentTime + i * 0.16;
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = hz;
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 5 ? 0.6 : 0.15));
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.7);
    });
  } catch { /* bỏ qua */ }
}
