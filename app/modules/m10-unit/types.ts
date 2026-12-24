/** Kiểu dữ liệu bài 7 bước (M10), dùng chung cho Unit tiếng Anh (Mảng B) và bài Toán tiếng Anh (Mảng C, M11). */
import type { Activity, Media } from '../m06-games';
import type { Grade } from '../m07-profiles';

export interface Line { who: 'pu' | 'sam'; text: string; vi?: string; audio?: Media; /** Hình minh họa câu thoại (emoji hoặc file) */ img?: Media }
/** Tình huống mở đầu hội thoại: câu dẫn + hình */
export interface Scene { text: string; vi?: string; img?: Media; audio?: Media }
export interface Step {
  /** Mảng B: warmup, vocab, patterns, phonics, speak, game. Mảng C: warmup, terms, patterns, practice, problem, speak. */
  kind: string;
  icon: string;
  title: string;
  vi: string;
  /** Ghi chú cho bố mẹ (tiếng Việt). */
  note?: string;
  chant?: { audio: Media; lines: string[] };
  dialogue?: Line[];
  scene?: Scene;
  /** Bài toán có lời văn: một đoạn ngắn có hình + audio, đọc trước khi làm. */
  story?: { text: string; vi?: string; img?: Media; audio?: Media };
  activities?: Activity[];
}
export interface Word { word: string; vi: string; img?: Media; audio?: Media; tags?: string[] }
export interface Lesson7 {
  id: string;
  strand: 'B' | 'C';
  grade: Grade;
  unit?: number;
  title: string;
  titleVi: string;
  emoji: string;
  words?: Word[];
  /** Nhóm từ theo chủ đề nhỏ (sơ đồ tư duy hiện từng nhóm); từ thuộc nhóm qua tags[0] */
  groups?: { id: string; name: string; vi?: string; img?: Media; audio?: Media }[];
  patterns?: string[];
  /** Gợi ý ôn ở nhà cho bố mẹ (tiếng Việt). */
  review?: string;
  steps: Step[];
}

/** Lớp 1–2 chấm dễ, lớp 3–5 chấm thường; Mầm non chỉ khen. */
export const levelOf = (g: Grade) => (g === 'k' ? 'kinder' : g === 'g1' || g === 'g2' ? 'easy' : 'normal') as 'kinder' | 'easy' | 'normal';
/** Hiện chữ lời đề từ lớp 3. */
export const showTextOf = (g: Grade) => g === 'g3' || g === 'g4' || g === 'g5';

/** Lời khen theo số sao. */
export const PRAISE: Record<1 | 2 | 3, string[]> = {
  3: ['Amazing!', 'Superstar!', 'Perfect!'],
  2: ['Great job!', 'Well done!', 'Nice work!'],
  1: ['Good try!', 'Keep going!', 'You can do it!'],
};

/** Sao của cả Unit: trung bình điểm cao nhất của mọi bước (cả bước học hôm trước); bước chưa học tính 0. */
export function unitStars(scores: Record<string, number>, steps: Step[]): { score: number; stars: 1 | 2 | 3 } {
  const score = steps.length ? steps.reduce((t, s) => t + (scores[s.kind] ?? 0), 0) / steps.length : 0;
  const n = score + 1e-9; // tránh 0.8999999… bị mất sao
  return { score, stars: n >= 0.9 ? 3 : n >= 0.6 ? 2 : 1 };
}

/** Bước nên học lại khi chưa đủ 3 sao: bước chưa học hoặc dưới 0.6; không có thì bước thấp điểm nhất. */
export function redoSteps(scores: Record<string, number>, steps: Step[]): Step[] {
  const low = steps.filter((s) => (scores[s.kind] ?? 0) < 0.6);
  if (low.length || !steps.length || unitStars(scores, steps).stars === 3) return low;
  return [steps.reduce((a, b) => (scores[b.kind] < scores[a.kind] ? b : a))];
}

/** Bước còn yếu: điểm dưới 0.6 (gợi ý ôn). */
export function weakSteps(scores: Record<string, number>, steps: Step[]): Step[] {
  return steps.filter((s) => s.activities?.some((a) => a.type !== 'flashcard' && a.type !== 'read') && (scores[s.kind] ?? 1) < 0.6);
}

/** Biến lời thoại của vai con chọn thành hoạt động nói theo (nhập vai). */
export function rolePlay(lines: Line[], role: 'pu' | 'sam'): Activity[] {
  return lines.filter((l) => l.who === role).map((l, i) => ({ id: `role-${role}-${i}`, type: 'speak' as const, say: l.text, promptVi: l.vi, audio: l.audio, img: l.img ?? (role === 'pu' ? '🐶' : '🐦') }));
}

export function validateLesson(L: Lesson7): string[] {
  const e: string[] = [];
  if (!L.steps?.length) e.push('không có bước nào');
  const ids = new Set<string>();
  for (const s of L.steps) for (const a of s.activities ?? []) { if (ids.has(a.id)) e.push('trùng id ' + a.id); ids.add(a.id); }
  return e;
}
