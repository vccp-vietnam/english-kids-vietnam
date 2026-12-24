/** Sổ từ vựng (M12): mỗi từ một thẻ, ôn ngắt quãng 1 → 2 → 4 → 7 → 14 ngày; sai thì ôn lại từ đầu. */
import { db, emit, on } from '../../core';
import { listPacks, readJson, type PackInfo } from '../m04-packs';
import { toUK, toUS } from '../m04-packs/spelling';

export const INTERVALS = [1, 2, 4, 7, 14];
/** Ô cuối: đã thuộc (ôn lại sau 30 ngày cho chắc). */
export const MASTERED = INTERVALS.length;

export interface Card {
  childId: string;
  wordId: string;
  word: string;
  vi?: string;
  img?: string;
  audio?: string;
  /** Gói chứa hình/âm (để mở đường dẫn). */
  pack?: string;
  strand: 'A' | 'B' | 'C';
  /** 0 = mới/ôn lại từ đầu … 5 = đã thuộc. */
  box: number;
  due: string;
  addedAt: string;
  lastAt?: string;
  right: number;
  wrong: number;
  /** Nhãn lỗi phát âm (final-s, th, sh…) để gom bài luyện. */
  tags?: string[];
  /** Con từng nói chưa rõ từ này. */
  missed?: boolean;
}
export interface WordIn { word: string; vi?: string; img?: string; audio?: string; tags?: string[] }

export const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function addDays(day: string, n: number): string { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
export const wordId = (w: string) => w.trim().toLowerCase().replace(/[.!?,]/g, '');

/** Kết quả một lần ôn: đúng thì lên ô và giãn ngày; sai thì về ô 0, ôn lại ngày mai. */
export function grade(c: Card, ok: boolean, day = ymd()): Card {
  const n = { ...c, lastAt: day };
  if (ok) { n.right++; n.box = Math.min(MASTERED, c.box + 1); n.due = addDays(day, c.box < INTERVALS.length ? INTERVALS[c.box] : 30); }
  else { n.wrong++; n.box = 0; n.due = addDays(day, 1); }
  return n;
}

export async function listCards(childId: string): Promise<Card[]> { return db.byChild<Card>('vocab', childId); }
export async function dueCards(childId: string, day = ymd(), max = 8): Promise<Card[]> {
  const all = (await listCards(childId)).filter((c) => c.due <= day);
  return all.sort((a, b) => a.box - b.box || a.due.localeCompare(b.due)).slice(0, max);
}
export async function saveReview(c: Card, ok: boolean, day = ymd()): Promise<Card> {
  const n = grade(c, ok, day);
  await db.put('vocab', n);
  if (n.box === MASTERED && c.box < MASTERED) emit('word:learned', { childId: c.childId, wordId: c.wordId, source: 'review' });
  emit('vocab:changed', { childId: c.childId });
  return n;
}

/** Thêm từ vào sổ (từ đã có thì giữ tiến độ). Từ con nói chưa rõ thì về ô 0, ôn ngay hôm nay. */
export async function addWords(childId: string, words: WordIn[], o: { strand: Card['strand']; pack?: string; missed?: string[]; day?: string }): Promise<number> {
  const day = o.day ?? ymd();
  const missed = new Set((o.missed ?? []).map(wordId));
  let added = 0;
  const byId = new Map(words.map((w) => [wordId(w.word), w]));
  for (const m of missed) if (!byId.has(m)) byId.set(m, { word: m });
  for (const [id, w] of byId) {
    // Thẻ cũ có thể viết kiểu Anh hoặc Mỹ: vẫn là một từ, giữ tiến độ.
    let old: Card | undefined;
    for (const k of new Set([id, toUS(id), toUK(id)])) old ??= await db.get<Card>('vocab', [childId, k]);
    if (old) {
      if (missed.has(id)) await db.put('vocab', { ...old, box: 0, due: day, missed: true });
      continue;
    }
    await db.put('vocab', { childId, wordId: id, word: w.word, vi: w.vi, img: w.img, audio: w.audio, pack: o.pack, strand: o.strand, box: 0, due: addDays(day, missed.has(id) ? 0 : 1), addedAt: day, right: 0, wrong: 0, tags: w.tags, missed: missed.has(id) || undefined } satisfies Card);
    added++;
  }
  emit('vocab:changed', { childId });
  return added;
}

export async function removeCard(childId: string, id: string): Promise<void> { await db.del('vocab', [childId, id]); emit('vocab:changed', { childId }); }

/** Từ của một bài: words.json (Mầm non) hoặc lesson.words (bài 7 bước). */
export async function wordsOfLesson(lessonId: string): Promise<{ pack: PackInfo; words: WordIn[] } | null> {
  for (const p of await listPacks()) {
    if (p.id.startsWith('lib-') || p.id.startsWith('tutor-') || p.id.endsWith('-demo') || p.id.includes('-test') || p.path.startsWith('ui/')) continue; // truyện Thư viện: M15 tự thêm; gói thử không có lesson.json (tránh lỗi 404)
    let L: any;
    try { L = await readJson(p, 'lesson.json'); } catch { continue; }
    if (L?.id !== lessonId && p.id !== lessonId) continue;
    let ws: any[] = L.words ?? [];
    if (!ws.length) try { ws = await readJson<any[]>(p, 'words.json'); } catch {}
    return { pack: p, words: ws.map((w) => ({ word: w.word ?? w.en, vi: w.vi, img: w.img, audio: w.audio, tags: w.tags })) };
  }
  return null;
}

export interface Stats { total: number; due: number; mastered: number; learning: number; newOnes: number }
export function stats(cards: Card[], day = ymd()): Stats {
  return { total: cards.length, due: cards.filter((c) => c.due <= day).length, mastered: cards.filter((c) => c.box >= MASTERED).length, learning: cards.filter((c) => c.box > 0 && c.box < MASTERED).length, newOnes: cards.filter((c) => c.box === 0).length };
}

/** Gọi một lần khi mở app: học xong bài → từ của bài vào sổ. */
export function startVocab(): () => void {
  return on('study:done', async (e) => {
    const w = await wordsOfLesson(e.lessonId).catch(() => null);
    await addWords(e.childId, w?.words ?? [], { strand: e.strand, pack: w?.pack.id, missed: e.missedWords });
  });
}

declare module '../../core/events' {
  interface CoreEvents {
    'vocab:changed': { childId: string };
  }
}
