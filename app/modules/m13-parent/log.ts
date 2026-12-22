/** Nhật ký học (M13): ghi mỗi ngày con học gì, bao lâu; tổng hợp báo cáo tuần và báo cáo quá trình. */
import { db, on, APP_VERSION } from '../../core';
import type { Progress } from '../m06-games';

export interface DayLog {
  childId: string;
  date: string;
  /** Phút theo mảng: A Mầm non, B Tiếng Anh, C Toán, listen nghe nền. */
  min: { A: number; B: number; C: number; listen: number };
  lessons: { id: string; strand: 'A' | 'B' | 'C'; score: number }[];
  /** Truyện đọc xong lần đầu trong ngày (Thư viện truyện). */
  stories?: string[];
}
export const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function addDays(day: string, n: number) { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); }
const blank = (childId: string, date: string): DayLog => ({ childId, date, min: { A: 0, B: 0, C: 0, listen: 0 }, lessons: [] });

let chain: Promise<unknown> = Promise.resolve();
/** Sửa nhật ký một ngày (lần lượt, không ghi đè nhau). */
export function logDay(childId: string, fn: (d: DayLog) => void, date = ymd()): Promise<DayLog> {
  const run = chain.then(async () => {
    const d = (await db.get<DayLog>('dailyLog', [childId, date])) ?? blank(childId, date);
    fn(d);
    await db.put('dailyLog', d);
    return d;
  });
  chain = run.catch(() => {});
  return run;
}

/** Gọi một lần khi mở app. */
export function startLog(): () => void {
  const a = on('study:done', (e) => logDay(e.childId, (d) => { d.min[e.strand] += Math.max(1, e.minutes); d.lessons.push({ id: e.lessonId, strand: e.strand, score: Math.round(e.score * 100) / 100 }); }));
  const b = on('listen:minutes', (e) => logDay(e.childId, (d) => { d.min.listen += e.minutes; }));
  const c = on('story:read', (e) => logDay(e.childId, (d) => { d.stories = [...(d.stories ?? []), e.storyId]; }));
  return () => { a(); b(); c(); };
}

export interface Week {
  days: { date: string; total: number; A: number; B: number; C: number; listen: number }[];
  total: number;
  study: number;
  listen: number;
  lessons: number;
  stories: number;
  activeDays: number;
  avgScore: number | null;
}
export async function weekReport(childId: string, end = ymd()): Promise<Week> {
  const logs = new Map((await db.byChild<DayLog>('dailyLog', childId)).map((l) => [l.date, l]));
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(end, i - 6);
    const l = logs.get(date) ?? blank(childId, date);
    return { date, ...l.min, total: l.min.A + l.min.B + l.min.C + l.min.listen };
  });
  const lessons = days.flatMap((d) => logs.get(d.date)?.lessons ?? []);
  return {
    days,
    total: days.reduce((s, d) => s + d.total, 0),
    study: days.reduce((s, d) => s + d.A + d.B + d.C, 0),
    listen: days.reduce((s, d) => s + d.listen, 0),
    lessons: lessons.length,
    stories: days.reduce((s, d) => s + (logs.get(d.date)?.stories?.length ?? 0), 0),
    activeDays: days.filter((d) => d.total > 0 || (logs.get(d.date)?.stories?.length ?? 0) > 0).length,
    avgScore: lessons.length ? lessons.reduce((s, l) => s + l.score, 0) / lessons.length : null,
  };
}

/** Kỹ năng: gom điểm các bước bài học theo Nghe / Nói / Đọc / Viết / Toán (0..1, null nếu chưa có). */
export const SKILL_STEPS: Record<'listen' | 'speak' | 'read' | 'write', string[]> = {
  listen: ['listen', 'listening', 'vocab', 'warmup'],
  speak: ['repeat', 'speak', 'patterns'],
  read: ['reading', 'phonics', 'game', 'play', 'move'],
  write: ['writing'],
};
export type Skills = { listen: number | null; speak: number | null; read: number | null; write: number | null; math: number | null };
export function skills(list: Progress[]): Skills {
  const acc = { listen: [] as number[], speak: [] as number[], read: [] as number[], write: [] as number[], math: [] as number[] };
  for (const p of list) {
    for (const [k, v] of Object.entries(p.steps ?? {})) {
      if (p.strand === 'C') { if (k !== 'warmup') acc.math.push(v); continue; }
      for (const s of ['listen', 'speak', 'read', 'write'] as const) if (SKILL_STEPS[s].includes(k)) acc[s].push(v);
    }
  }
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  return { listen: avg(acc.listen), speak: avg(acc.speak), read: avg(acc.read), write: avg(acc.write), math: avg(acc.math) };
}
export const SKILL_VI = { listen: '👂 Nghe', speak: '🗣️ Nói', read: '📖 Đọc – nhận biết', write: '✏️ Viết', math: '🔢 Toán' } as const;

/** Bài còn yếu: điểm tốt nhất dưới 0.6 hoặc có bước dưới 0.6. */
export function weakLessons(list: Progress[]): Progress[] {
  return list.filter((p) => p.tries > 0 && (p.bestScore < 0.6 || Object.values(p.steps ?? {}).some((v) => v < 0.6)));
}

/** Gợi ý cho bố mẹ (tiếng Việt), dựa trên tuần và kỹ năng. */
export function tips(w: Week, sk: Skills, due: number): string[] {
  const t: string[] = [];
  if (w.activeDays === 0) t.push('Tuần này con chưa học. Bắt đầu nhẹ nhàng 10 phút mỗi ngày, cùng con chọn một chủ đề con thích.');
  else if (w.activeDays < 4) t.push(`Con học ${w.activeDays}/7 ngày. Học đều 10–15 phút mỗi ngày hiệu quả hơn học dồn.`);
  else t.push(`Con học đều ${w.activeDays}/7 ngày, rất tốt! Hãy khen con cụ thể: "Con nói tiếng Anh to và rõ lắm."`);
  if (w.activeDays > 0 && w.stories === 0) t.push('Tuần này con chưa đọc truyện. Mở Cây truyện (Story Tree) trên bản đồ, cùng con đọc "Truyện hôm nay" trước giờ ngủ.');
  if (w.listen < 30) t.push('Bật bài nghe khi con chơi hoặc trên xe (tắt màn hình vẫn phát) để con quen tai, mục tiêu 15 phút/ngày.');
  if (sk.speak != null && sk.speak < 0.6) t.push('Phần Nói còn yếu: cùng con nhập vai hội thoại trong bài, bố mẹ hỏi, con trả lời.');
  if (sk.write != null && sk.write < 0.6) t.push('Phần Viết còn yếu: cho con chép mỗi ngày 3 từ đã học ra giấy, đọc to từng từ khi viết.');
  if (sk.math != null && sk.math < 0.6) t.push('Toán tiếng Anh còn yếu: đếm và cộng đồ vật trong nhà bằng tiếng Anh.');
  if (due > 0) t.push(`Có ${due} từ đến hạn ôn trong Sổ từ vựng, nhắc con ôn 3 phút.`);
  return t;
}

/** Danh sách "Có gì mới" hiện cho bố mẹ sau mỗi bản cập nhật. */
export const WHATS_NEW: { version: string; date: string; items: string[] }[] = [
  { version: APP_VERSION, date: '13/12/2026', items: [
    'Gia sư AI đổi thành Thầy Mía (mặc vest cầm micro, xưng "thầy", gọi con là "em"): nút "Ask" ở góc mọi bài, mở Thầy Mía trên claude.ai đã nạp sẵn đúng bài; thầy Mía chỉ nói trong bài, bố mẹ ngồi cùng con và chọn được giọng thầy.',
    'Tủ quà 🎁: con tích ngọc chăm chỉ để đổi quà, quà đẹp cần học đều nhiều ngày; bố mẹ thêm được quà thật trong Sổ liên lạc → Tủ quà.',
    'Bài ôn tập Review (rương báu 🎁) sau mỗi cụm Unit, như sách Global Success.',
    'Tab Góp ý trong Sổ liên lạc; bố mẹ có thể đồng ý chia sẻ tiến độ học tập của con với đội ngũ VietKids English.',
    'Làng Mầm Non đủ 12 chủ đề; Tiếng Anh lớp 1–5 đủ 92 Unit theo Global Success; Đảo Toán tiếng Anh Mầm non – lớp 5 bám Kết nối tri thức.',
    'Cây truyện: truyện cổ tích, ngụ ngôn, sách tập đọc phân cấp và truyện nề nếp Pu & Lucky, có "Truyện hôm nay".',
    'Linh vật mới Lucky (rồng-mèo xanh) cùng chó Pu. Giọng đọc chuẩn Mỹ, chant đọc chậm từng dòng.',
    'Sổ từ vựng tự ôn ngắt quãng; Sổ liên lạc có báo cáo tuần (kể cả truyện con đã đọc), chuyển máy bằng QR.',
  ] },
];
