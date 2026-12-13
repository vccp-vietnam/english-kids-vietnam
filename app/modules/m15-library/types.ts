/** Dữ liệu Thư viện truyện (M15). Mỗi truyện là một gói nội dung `lib-<id>` có story.json + audio/ (mỗi câu một MP3). */
import type { Activity } from '../m06-games';
import type { Grade } from '../m07-profiles';

export type Voice = 'narrator' | 'pu' | 'sam';
export interface StoryLine { who: Voice; en: string; vi: string; audio: string }
export type Scene = 'field' | 'forest' | 'home' | 'river' | 'night' | 'snow' | 'sea' | 'island' | 'palace' | 'hill' | 'sky';
/** art: hình cách nhau dấu cách; hậu tố + to, - nhỏ; tiền tố ^ bay trên trời, ~ bong bóng trên đầu hình trước. */
export interface StoryPage { scene: Scene; art: string; lines: StoryLine[] }
export interface StoryWord { word: string; vi: string; img: string; audio: string }
export interface Story {
  id: string;
  pack: string;
  title: string;
  titleVi: string;
  emoji: string;
  level: Grade;
  origin: string;
  originVi: string;
  titleAudio: string;
  moral: { en: string; vi: string; audio: string };
  words: StoryWord[];
  pages: StoryPage[];
  quiz: Activity[];
}
/** Dòng danh mục (sinh sẵn trong stories.gen.ts để hiện kệ sách mà không phải tải từng gói). */
export type Series = 'fable' | 'fairy' | 'folk' | 'vn' | 'values';
export const SERIES: Record<Series, string> = { fable: '🦊 Fable', fairy: '🏰 Fairy tale', folk: '🌏 Folk tale', vn: '🇻🇳 Viet Nam', values: '🌱 Good habits' };
export interface StoryMeta { id: string; series: Series; pack: string; title: string; titleVi: string; emoji: string; level: Grade; originVi: string; pages: number; lines: number }

/** Một mục trong hàng phát: 0 = tên truyện, 1..n = các câu, n+1 = bài học. */
export interface Item { page: number; line: number; kind: 'title' | 'line' | 'moral'; audio: string; text: string }

/** Trải phẳng truyện thành hàng phát. Trang -1 = bìa, trang pages.length = trang kết. */
export function flatten(s: Story): Item[] {
  const out: Item[] = [{ page: -1, line: -1, kind: 'title', audio: s.titleAudio, text: s.title }];
  s.pages.forEach((p, pi) => p.lines.forEach((l, li) => out.push({ page: pi, line: li, kind: 'line', audio: l.audio, text: l.en })));
  out.push({ page: s.pages.length, line: -1, kind: 'moral', audio: s.moral.audio, text: s.moral.en });
  return out;
}

/** Từ đang đọc trong câu, ước theo độ dài chữ (MP3 có 0,2 giây lặng ở hai đầu). */
export function wordAt(text: string, pos: number, dur: number, pad = 0.2): number {
  const words = text.split(/\s+/).filter(Boolean);
  if (!dur || pos <= pad) return -1;
  const p = Math.min(1, Math.max(0, (pos - pad) / Math.max(0.1, dur - 2 * pad)));
  const w = words.map((x) => x.replace(/[^\p{L}\p{N}]/gu, '').length + 2);
  const total = w.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < w.length; i++) { acc += w[i]; if (p * total < acc) return i; }
  return words.length - 1;
}

export const LEVEL_EN: Record<Grade, string> = { k: 'Kinder', g1: 'Grade 1', g2: 'Grade 2', g3: 'Grade 3', g4: 'Grade 4', g5: 'Grade 5' };

/** Kiểm tra một truyện (dùng trong thử tự động). */
export function validateStory(s: Story): string[] {
  const e: string[] = [];
  if (!s.pages.length) e.push(`${s.id}: không có trang`);
  for (const p of s.pages) {
    if (!p.art) e.push(`${s.id}: trang thiếu hình`);
    if (!p.lines.length) e.push(`${s.id}: trang trống`);
    for (const l of p.lines) if (!l.en || !l.vi || !l.audio) e.push(`${s.id}: câu thiếu chữ/nghĩa/tiếng: ${l.en}`);
  }
  if (s.quiz.length < 3) e.push(`${s.id}: cần ít nhất 3 câu hỏi`);
  if (!s.moral?.en || !s.moral?.vi) e.push(`${s.id}: thiếu bài học`);
  return e;
}
