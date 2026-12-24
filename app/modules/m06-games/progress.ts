/** Lưu kết quả một bài (dùng chung cho M9, M10, M11): giữ điểm cao nhất, báo lesson:done. */
import { db, emit } from '../../core';
import type { ActivityResult } from './types';

export interface Progress {
  childId: string;
  lessonId: string;
  strand: 'A' | 'B' | 'C';
  stars: number;
  bestScore: number;
  tries: number;
  /** Điểm từng bước (tên bước → 0..1). */
  steps: Record<string, number>;
  /** Bước đã luyện nhưng chưa chấm (chưa bật micro): không tính sao, không tính kỹ năng. */
  ungraded?: string[];
  /** Từ còn phát âm chưa chuẩn lần gần nhất. */
  missedWords: string[];
  firstDoneAt: string;
  lastDoneAt: string;
}

export async function getProgress(childId: string, lessonId: string): Promise<Progress | undefined> {
  return db.get<Progress>('progress', [childId, lessonId]);
}
export async function listProgress(childId: string): Promise<Progress[]> {
  return db.byChild<Progress>('progress', childId);
}

/** Lưu một bước (để con nghỉ giữa chừng không mất tiến độ). */
export async function saveStep(childId: string, lessonId: string, strand: Progress['strand'], step: string, score: number, isGraded = true): Promise<void> {
  const now = new Date().toISOString();
  const p = (await getProgress(childId, lessonId)) ?? { childId, lessonId, strand, stars: 0, bestScore: 0, tries: 0, steps: {}, missedWords: [], firstDoneAt: '', lastDoneAt: '' };
  const first = p.steps[step] == null;
  const was = p.ungraded?.includes(step) ?? false;
  if (isGraded) {
    p.steps[step] = was ? score : Math.max(p.steps[step] ?? 0, score);
    if (was) p.ungraded = p.ungraded!.filter((x) => x !== step);
  } else if (first) {
    p.steps[step] = 1;
    p.ungraded = [...(p.ungraded ?? []), step];
  }
  await db.put('progress', { ...p, lastDoneAt: p.stars ? p.lastDoneAt : now });
  emit('step:done', { childId, lessonId, step, first });
}

/** Xong cả bài: lưu, báo lesson:done (M8 trao sao, M13 ghi sổ), báo study:done kèm thời gian và từ chưa chuẩn (M12, M13). */
export async function finishLesson(o: {
  childId: string; lessonId: string; strand: Progress['strand']; stars: number; score: number;
  results?: ActivityResult[]; minutes?: number;
}): Promise<Progress> {
  const now = new Date().toISOString();
  const old = await getProgress(o.childId, o.lessonId);
  const missed = [...new Set((o.results ?? []).flatMap((r) => r.missedWords ?? []))];
  const p: Progress = {
    childId: o.childId, lessonId: o.lessonId, strand: o.strand,
    stars: Math.max(old?.stars ?? 0, o.stars), bestScore: Math.max(old?.bestScore ?? 0, o.score),
    tries: (old?.tries ?? 0) + 1, steps: old?.steps ?? {}, ungraded: old?.ungraded, missedWords: missed,
    firstDoneAt: old?.firstDoneAt || now, lastDoneAt: now,
  };
  await db.put('progress', p);
  // Lần đầu xong thì được đủ sao; làm lại chỉ được thêm phần sao vượt kỷ lục cũ (không "cày" sao).
  const gain = Math.max(0, o.stars - (old?.stars ?? 0)) || (old ? 0 : o.stars);
  emit('lesson:done', { childId: o.childId, lessonId: o.lessonId, stars: gain, strand: o.strand });
  emit('study:done', { childId: o.childId, lessonId: o.lessonId, strand: o.strand, score: o.score, minutes: o.minutes ?? 0, missedWords: missed });
  return p;
}

declare module '../../core/events' {
  interface CoreEvents {
    /** Xong một bài, kèm điểm, số phút và từ phát âm chưa chuẩn. */
    /** Xong một bước trong bài (first = lần đầu xong bước này). */
    'step:done': { childId: string; lessonId: string; step: string; first: boolean };
    'study:done': { childId: string; lessonId: string; strand: 'A' | 'B' | 'C'; score: number; minutes: number; missedWords: string[] };
  }
}
