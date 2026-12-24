import { toUS } from '../m04-packs/spelling';
/** So khớp câu con nói với câu mẫu (thuần, dễ thử tự động). */
export type Level = 'easy' | 'normal';

/** Ngưỡng đạt: dễ (lớp 1–2, Mầm non) và thường (lớp 3–5). */
export const PASS: Record<Level, number> = { easy: 0.6, normal: 0.8 };
/** Một từ được coi là đúng khi giống từ mẫu tới mức này. */
const WORD_SIM: Record<Level, number> = { easy: 0.6, normal: 0.75 };

const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const TENS: Record<number, string> = { 20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'one hundred' };
const CONTRACT: Record<string, string> = {
  "i'm": 'i am', "it's": 'it is', "that's": 'that is', "what's": 'what is', "he's": 'he is', "she's": 'she is',
  "there's": 'there is', "don't": 'do not', "doesn't": 'does not', "can't": 'can not', "cannot": 'can not',
  "isn't": 'is not', "aren't": 'are not', "let's": 'let us', "you're": 'you are', "they're": 'they are', "we're": 'we are',
  "where's": 'where is', "how's": 'how is', "who's": 'who is', "i've": 'i have', "o'clock": 'oclock',
  "i'd": 'i would', "you'd": 'you would', "i'll": 'i will', "we'll": 'we will', "you'll": 'you will', "he'll": 'he will', "she'll": 'she will', "they'll": 'they will', "it'll": 'it will', "won't": 'will not',
  "didn't": 'did not', "wasn't": 'was not', "weren't": 'were not', "shouldn't": 'should not', "couldn't": 'could not', "haven't": 'have not', "hasn't": 'has not',
};

function numWords(n: number): string {
  if (n <= 20) return NUM[n];
  if (TENS[n]) return TENS[n];
  if (n < 100) return `${TENS[Math.floor(n / 10) * 10]} ${NUM[n % 10]}`;
  return String(n);
}

/** Chuẩn hóa: chữ thường, bỏ dấu câu, mở rút gọn, đổi số thành chữ ("3" → "three"). */
export function normalize(s: string): string[] {
  let t = s.toLowerCase().replace(/[’‘`]/g, "'").replace(/\+/g, ' plus ').replace(/=/g, ' is ').replace(/(\d)\s*-\s*(\d)/g, '$1 minus $2');
  t = t.replace(/[a-z]+'[a-z]+/g, (w) => CONTRACT[w] ?? w.replace(/'s$/, 's').replace("'", ''));
  t = t.replace(/\d+/g, (d) => ` ${numWords(+d)} `);
  return toUS(t.replace(/[^a-z\s]/g, ' ')).split(/\s+/).filter(Boolean);
}

export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const m = a.length, n = b.length;
  if (!m || !n) return 0;
  let prev = [...Array(n + 1).keys()];
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[n] / Math.max(m, n);
}

export interface MatchResult {
  /** 0..1: tỉ lệ từ mẫu con nói đúng, theo đúng thứ tự. */
  score: number;
  ok: boolean;
  /** Từng từ mẫu: con nói đúng chưa (để tô màu, gom từ phát âm sai vào Sổ từ). */
  words: { word: string; ok: boolean }[];
  heard: string;
}

/** Chấm một câu nghe được với câu mẫu: căn từ theo thứ tự (LCS mềm). */
export function scoreOne(heard: string, expected: string, level: Level): MatchResult {
  const h = normalize(heard), e = normalize(expected);
  const th = WORD_SIM[level];
  const dp: number[][] = Array.from({ length: e.length + 1 }, () => Array(h.length + 1).fill(0));
  for (let i = 1; i <= e.length; i++)
    for (let j = 1; j <= h.length; j++)
      dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1] + (similarity(e[i - 1], h[j - 1]) >= th ? 1 : 0));
  const okIdx = new Set<number>();
  for (let i = e.length, j = h.length; i > 0 && j > 0; ) {
    if (similarity(e[i - 1], h[j - 1]) >= th && dp[i][j] === dp[i - 1][j - 1] + 1) { okIdx.add(i - 1); i--; j--; }
    else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  const score = e.length ? okIdx.size / e.length : 0;
  return { score, ok: score >= PASS[level], words: e.map((w, i) => ({ word: w, ok: okIdx.has(i) })), heard };
}

/** Chấm nhiều phương án máy nghe được với một hoặc nhiều câu mẫu đúng; lấy kết quả tốt nhất. */
export function bestMatch(heard: string[], expected: string | string[], level: Level): MatchResult {
  const exps = Array.isArray(expected) ? expected : [expected];
  let best: MatchResult = { score: 0, ok: false, words: normalize(exps[0] ?? '').map((w) => ({ word: w, ok: false })), heard: heard[0] ?? '' };
  for (const h of heard) for (const e of exps) {
    const r = scoreOne(h, e, level);
    if (r.score > best.score) best = r;
  }
  return best;
}

const isNeg = (s: string) => normalize(s).some((w) => w === 'not' || w === 'never' || w === 'no' || w === 'cannot');
/** Phương án máy nghe rõ nhất phải cùng ý khẳng định/phủ định với một câu mẫu ("can't" khác "can"). */
export function samePolarity(heard: string, expected: string[]): boolean {
  return expected.some((e) => isNeg(e) === isNeg(heard));
}
/** Từ ngắn (2–3 chữ) của câu mẫu phải nghe đúng y ở ít nhất một phương án ("bat" khác "cat", "he" khác "she"). */
export function shortWordsHeard(alternatives: string[], expected: string[]): boolean {
  const heard = new Set(alternatives.flatMap(normalize));
  return expected.some((e) => normalize(e).every((w) => w.length < 2 || w.length > 3 || w === 'the' || w === 'and' || heard.has(w)));
}
