/** Bước Viết đủ mọi từ đơn của bước Words, chia lượt ngắn theo nhóm từ (mẫu thử, cờ writeAll). */
import { useState } from 'preact/hooks';
import { Runner, type ActivityResult, type Media } from '../m06-games';
import type { Child } from '../m07-profiles';
import { Img } from './lively';
import { levelOf, showTextOf, type Lesson7, type Step } from './types';

type Act = NonNullable<Step['activities']>[number];
export interface Round { key: string; name: string; img?: Media; activities: Act[] }

const slug = (w: string) => w.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Bài tiếng Anh lớp 1–5 có danh sách từ. */
export const hasRounds = (l: Lesson7) => l.strand === 'B' && /^g[1-5]$/.test(l.grade) && !!l.words?.length;

/** Cắt danh sách thành các lượt đều nhau, mỗi lượt không quá `max`. */
function parts<T>(list: T[], max: number): T[][] {
  const n = Math.ceil(list.length / max);
  return Array.from({ length: n }, (_, i) => list.slice(Math.round((i * list.length) / n), Math.round(((i + 1) * list.length) / n)));
}

/** Mọi từ đơn của bước Words, mỗi nhóm một lượt ghép chữ (nhóm dài thì chia đôi); câu viết sẵn có của bước dồn vào các lượt cuối. */
export function writeRounds(lesson: Lesson7, step: Step): Round[] {
  const single = (lesson.words ?? []).filter((w) => !w.word.includes(' '));
  const groups: { id: string; name: string; img?: Media }[] = [...(lesson.groups ?? [])];
  const known = new Set(groups.map((g) => g.id));
  if (single.some((w) => !known.has(w.tags?.[0] ?? ''))) groups.push({ id: '', name: 'More words', img: '⭐' });
  const rounds: Round[] = groups.flatMap((g) => {
    const list = single.filter((w) => (known.has(w.tags?.[0] ?? '') ? w.tags![0] : '') === g.id);
    return parts(list, 8).map((ws, i, all) => ({
      key: all.length > 1 ? `${g.id}${i}` : g.id,
      name: all.length > 1 ? `${g.name} ${i + 1}` : g.name,
      img: g.img,
      activities: ws.map((w) => ({ id: `wl-${slug(w.word)}`, type: 'write', mode: 'letters', word: w.word, vi: w.vi, img: w.img, audio: w.audio,
        prompt: 'Spell the word.', promptVi: 'Nghe rồi ghép chữ thành từ.' }) as Act),
    }));
  });
  const covered = new Set(single.map((w) => w.word));
  const rest = (step.activities ?? []).filter((a) => !(a.type === 'write' && a.mode === 'letters' && covered.has(a.word)));
  parts(rest, 8).forEach((acts, i, all) => rounds.push({ key: `cau${i}`, name: all.length > 1 ? `Sentences ${i + 1}` : 'Sentences', img: '✏️', activities: acts }));
  return rounds;
}

export function RoundsStep(p: { step: Step; child: Child; lesson: Lesson7; resolve: (m: Media) => string; onFinish: (r: ActivityResult[], score: number) => void; onExit: () => void }) {
  const rounds = writeRounds(p.lesson, p.step);
  const store = `vk-rounds:${p.child.id}:${p.lesson.id}`;
  // Lượt đã xong (điểm + kết quả từng từ) được nhớ để bé nghỉ giữa chừng; làm đủ rồi mở lại thì làm từ đầu.
  const [saved, setSaved] = useState<{ done: Record<string, number>; results: ActivityResult[] }>(() => {
    const d = JSON.parse(localStorage.getItem(store) ?? 'null');
    return !d || rounds.every((r) => d.done[r.key] != null) ? { done: {}, results: [] } : d;
  });
  const done = saved.done;
  const [cur, setCur] = useState<Round | null>(null);
  if (cur)
    return (
      <Runner activities={cur.activities} level={levelOf(p.lesson.grade)} showText={showTextOf(p.lesson.grade)} resolve={p.resolve} title={cur.name} guide="pu" onExit={() => setCur(null)}
        onFinish={(r) => {
          const d = { ...done, [cur.key]: r.score };
          const all = [...saved.results.filter((x) => !r.results.some((y) => y.id === x.id)), ...r.results]; // làm lại lượt thì không cộng trùng
          localStorage.setItem(store, JSON.stringify({ done: d, results: all }));
          setSaved({ done: d, results: all }); setCur(null);
          if (rounds.every((x) => d[x.key] != null)) p.onFinish(all, rounds.reduce((s, x) => s + d[x.key], 0) / rounds.length);
        }} />
    );
  const next = rounds.find((r) => done[r.key] == null);
  return (
    <div class="play">
      <div class="play-top"><button class="xbtn" aria-label="Thoát" onClick={p.onExit}>✕</button><span class="muted">Pick a round!</span></div>
      {rounds.map((r) => (
        <button class={`btn wide ${done[r.key] != null ? 'ghost' : r === next ? 'lime' : ''}`} onClick={() => setCur(r)}>
          {r.img && <span class="rimg"><Img m={r.img} resolve={p.resolve} /></span>}
          {r.name} · {r.activities.length} {r.activities.length > 1 ? 'words' : 'word'} {done[r.key] != null && '✅'}
        </button>
      ))}
    </div>
  );
}
