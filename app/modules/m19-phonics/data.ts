/** Dữ liệu Phonics (M19): 5 chặng, kiểu bài trong gói content/phonics/ph-N. */
export interface PLetter { l: string; ph: string; word: string; emoji: string; vi: string; hint: string; strokes: string[] }
export interface PBlend { w: string; emoji: string; vi: string; real: boolean }
export interface PLesson { id: string; stage: number; title: string; titleVi: string; letters: PLetter[]; blends: PBlend[]; nonsense: string[]; tricky: string[] }

/** 5 chặng (Systematic Synthetic Phonics, thứ tự âm kiểu Anh). `pack` có giá trị khi đã làm nội dung. */
export const STAGES: { n: number; sounds: string; vi: string; grade: string; pack?: string }[] = [
  { n: 1, sounds: 's a t p i n', vi: 'Chặng 1 · Mầm non', grade: 'Mầm non', pack: 'ph-1' },
  { n: 2, sounds: 'm d g o c k', vi: 'Chặng 2 · Mầm non', grade: 'Mầm non' },
  { n: 3, sounds: 'ck e u r h b f l', vi: 'Chặng 3 · Lớp 1', grade: 'Lớp 1' },
  { n: 4, sounds: 'j v w x y z qu', vi: 'Chặng 4 · Lớp 1', grade: 'Lớp 1' },
  { n: 5, sounds: 'sh ch th ng ee oo ar or', vi: 'Chặng 5 · Lớp 2', grade: 'Lớp 2' },
];

/** Từ không nghĩa: đổi nguyên âm sang một từ gần giống để làm đáp án nhiễu. */
export function lookalike(w: string, vowels = 'ai'): string {
  const v = [...w].findIndex((c) => 'aeiou'.includes(c));
  if (v < 0) return w + 's';
  const other = [...vowels].find((c) => c !== w[v]) ?? 'a';
  return w.slice(0, v) + other + w.slice(v + 1);
}
