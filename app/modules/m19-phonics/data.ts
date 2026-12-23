/** Dữ liệu Phonics (M19): 5 chặng, kiểu bài trong gói content/phonics/ph-N. */
export interface PLetter { l: string; word: string; emoji: string; vi: string; hint: string; strokes: string[]; /** gói chứa âm này (do bộ ôn gắn khi gộp các chặng) */ pk?: string }
export interface PBlend { w: string; /** các âm của từ khi có cặp chữ (sh, ee…); không có thì mỗi chữ một âm */ g?: string[]; emoji: string; vi: string; real: boolean; pk?: string; /** mốc kết thúc (giây) của từng âm trong file b-<từ>.mp3 */ t?: number[] }
export interface PNonsense { w: string; d: string; g?: string[]; dg?: string[] }
/** Từ khó học thuộc (tricky words): không đọc theo âm từng chữ. `s` = câu mẫu (file t-<từ>.mp3). */
export interface PTricky { w: string; vi: string; s: string; /** gói chứa từ này (do bộ ôn gắn khi gộp các chặng) */ pk?: string }
/** Chữ hoa: chữ đầu viết hoa (sh → Sh). */
export const cap = (l: string) => l.charAt(0).toUpperCase() + l.slice(1);
export interface PLesson { id: string; stage: number; title: string; titleVi: string; letters: PLetter[]; blends: PBlend[]; nonsense: PNonsense[]; tricky?: PTricky[] }

/** 5 chặng (Systematic Synthetic Phonics, thứ tự âm kiểu Anh). `pack` có giá trị khi đã làm nội dung. */
export const STAGES: { n: number; sounds: string; vi: string; grade: string; pack?: string }[] = [
  { n: 1, sounds: 's a t p i n', vi: 'Chặng 1 · Mầm non', grade: 'Mầm non', pack: 'ph-1' },
  { n: 2, sounds: 'm d g o c k', vi: 'Chặng 2 · Mầm non', grade: 'Mầm non', pack: 'ph-2' },
  { n: 3, sounds: 'ck e u r h b f l', vi: 'Chặng 3 · Lớp 1', grade: 'Lớp 1', pack: 'ph-3' },
  { n: 4, sounds: 'j v w x y z qu', vi: 'Chặng 4 · Lớp 1', grade: 'Lớp 1', pack: 'ph-4' },
  { n: 5, sounds: 'sh ch th ng ee oo ar or', vi: 'Chặng 5 · Lớp 2', grade: 'Lớp 2', pack: 'ph-5' },
];
