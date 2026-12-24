/** Bước Viết đủ mọi từ đơn của bước Words, chia lượt ngắn theo nhóm từ (mẫu thử, cờ writeAll). */
import { useState } from 'preact/hooks';
import { Runner, type ActivityResult, type Media } from '../m06-games';
import type { Child } from '../m07-profiles';
import { Img } from './lively';
import { levelOf, showTextOf, type Lesson7, type Step } from './types';

export const WRITE_ALL = ['g1-u9']; // mã bài (lesson.id)

type Act = NonNullable<Step['activities']>[number];
export interface Round { key: string; name: string; img?: Media; activities: Act[] }

const slug = (w: string) => w.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Mỗi nhóm từ là một lượt ghép chữ; các câu viết khác sẵn có của bước (nếu có) dồn vào lượt cuối. */
export function writeRounds(lesson: Lesson7, step: Step): Round[] {
  const rounds = (lesson.groups ?? []).map((g) => ({
    key: g.id,
    name: g.name,
    img: g.img,
    activities: (lesson.words ?? [])
      .filter((w) => w.tags?.[0] === g.id && !w.word.includes(' '))
      .map((w) => ({ id: `wl-${slug(w.word)}`, type: 'write', mode: 'letters', word: w.word, vi: w.vi, img: w.img, audio: w.audio,
        prompt: 'Spell the word.', promptVi: 'Nghe rồi ghép chữ thành từ.' }) as Act),
  }));
  const rest = (step.activities ?? []).filter((a) => !(a.type === 'write' && a.mode === 'letters'));
  if (rest.length) rounds.push({ key: 'cau', name: 'Sentences', img: '✏️', activities: rest });
  return rounds.filter((r) => r.activities.length);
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
          const all = [...saved.results, ...r.results];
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
          {r.name} · {r.activities.length} words {done[r.key] != null && '✅'}
        </button>
      ))}
    </div>
  );
}
