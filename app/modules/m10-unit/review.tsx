/**
 * Bài Review (rương báu) sau mỗi cụm Unit, như sách Global Success:
 * lớp 1–2 (16 Unit) sau Unit 4/8/12/16, lớp 3–5 (20 Unit) sau Unit 5/10/15/20.
 * Không cần gói riêng: lấy hoạt động có sẵn của các Unit trong cụm (từ vựng, âm, mẫu câu, trò chơi),
 * trộn lại thành một lượt ôn ~12 câu, có tiếng và hình của chính Unit đó.
 */
import { isOn } from '../../core/flags';
import { useEffect, useState } from 'preact/hooks';
import { fileUrl } from '../m04-packs';
import { Runner, finishLesson, shuffle, type Activity } from '../m06-games';
import type { Child, Grade } from '../m07-profiles';
import { loadLesson } from './player';
import { levelOf, showTextOf } from './types';
import { unitsOf } from './units';
import '../../ui/kit.css';
import '../../ui/play.css';

const base = import.meta.env.BASE_URL;

/** Các Unit có bài Review ngay sau (theo số Unit của lớp). */
export function reviewAfter(g: Grade): number[] {
  const n = unitsOf(g).length;
  return n === 16 ? [4, 8, 12, 16] : n === 20 ? [5, 10, 15, 20] : [];
}
/** Các Unit thuộc Review thứ k (1..4). */
export function reviewUnits(g: Grade, k: number): number[] {
  const at = reviewAfter(g);
  const from = k > 1 ? at[k - 2] + 1 : 1;
  return Array.from({ length: (at[k - 1] ?? 0) - from + 1 }, (_, i) => from + i);
}
export const reviewId = (g: Grade, k: number) => `${g}-review${k}`;

const MEDIA = /^(audio|img|images?)\/|\.(mp3|m4a|ogg|png|svg|webp|jpe?g)$/i;
/** Đổi mọi đường dẫn tệp trong hoạt động thành địa chỉ đầy đủ của gói gốc. */
export function absolutize<T>(x: T, url: (m: string) => string): T {
  if (typeof x === 'string') return (MEDIA.test(x) ? url(x) : x) as T;
  if (Array.isArray(x)) return x.map((v) => absolutize(v, url)) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, absolutize(v, url)])) as T;
  return x;
}

/** Chọn hoạt động ôn: mỗi Unit lấy từ các bước vocab/phonics/patterns/game (bỏ nói và thẻ lật), tối đa `max` câu. */
export function pickReview(perUnit: { unit: number; steps: { kind: string; activities?: Activity[] }[] }[], max = 12, rnd = Math.random): Activity[] {
  // Rương ôn luôn có đúng một lượt "Tìm hình" (của một Unit bất kỳ trong cụm), nếu cụm có.
  const finds = perUnit.flatMap((u) => u.steps.flatMap((s) => (s.activities ?? []).filter((a) => a.type === 'find').map((a) => ({ ...a, id: `u${u.unit}-${a.id}` }) as Activity)));
  const find = shuffle(finds, rnd)[0];
  if (find) max--;
  const KINDS = ['game', 'phonics', 'patterns', 'vocab'];
  const pools = perUnit.map((u) =>
    shuffle(u.steps.filter((s) => KINDS.includes(s.kind)).flatMap((s) => (s.activities ?? []).filter((a) => a.type !== 'speak' && a.type !== 'flashcard' && a.type !== 'find').map((a) => ({ ...a, id: `u${u.unit}-${a.id}` }) as Activity)), rnd),
  );
  const out: Activity[] = [];
  // Lấy lần lượt từng Unit cho đều.
  for (let r = 0; out.length < max && pools.some((p) => p.length > r); r++) for (const p of pools) if (p[r] && out.length < max) out.push(p[r]);
  return shuffle(find ? [...out, find] : out, rnd);
}

export function ReviewPlayer(p: { child: Child; grade: Grade; k: number; onExit: () => void }) {
  const [acts, setActs] = useState<Activity[] | null>(null);
  const [err, setErr] = useState('');
  const [go, setGo] = useState(false);
  const [t0] = useState(Date.now());
  const units = reviewUnits(p.grade, p.k);
  useEffect(() => {
    const list = unitsOf(p.grade);
    Promise.all(units.map(async (n) => {
      const u = list.find((x) => x.n === n);
      if (!u?.pack) return null;
      const { pack, lesson } = await loadLesson(u.pack);
      return { unit: n, steps: absolutize(lesson.steps as any, (m: string) => fileUrl(pack, m)) };
    })).then((x) => {
      const ok = x.filter(Boolean) as any[];
      if (!ok.length) throw new Error('chưa có bài trong cụm này');
      setActs(pickReview(ok));
    }).catch((e) => setErr(e.message));
  }, [p.grade, p.k]);

  if (err) return <div class="play"><p class="msg">Chưa tải được bài ôn: {err}</p><button class="btn" onClick={p.onExit}>←</button></div>;
  if (!acts) return <div class="play"><p class="muted" style={{ textAlign: 'center' }}>Loading… 🎁</p></div>;
  if (!go)
    return (
      <div class="play">
        <div class="play-top"><button class="xbtn" aria-label="Quay lại" onClick={p.onExit}>←</button><h2 style={{ flex: 1, fontSize: '24px', color: 'var(--glow-ink)' }}>🎁 Review {p.k}</h2></div>
        <div class="glass" style={{ padding: '20px', borderRadius: '24px', textAlign: 'center' }}>
          <img class="mascot" src={`${base}img/pu.svg`} alt="" />
          <h3 style={{ margin: '6px 0' }}>Treasure chest! Let's review.</h3>
          <p class="muted">{isOn('enUI') ? `Units ${units[0]}–${units[units.length - 1]}: words, sounds, sentences · ${acts.length} questions` : `Ôn lại Unit ${units[0]}–${units[units.length - 1]}: từ vựng, âm, mẫu câu · ${acts.length} câu`}</p>
        </div>
        <button class="btn lime wide" style={{ fontSize: '24px' }} onClick={() => setGo(true)}>▶ Start</button>
      </div>
    );
  return (
    <Runner activities={acts} level={levelOf(p.grade)} showText={showTextOf(p.grade)} title={`Review ${p.k}`} guide="pu" onExit={p.onExit}
      onFinish={async (r) => {
        await finishLesson({ childId: p.child.id, lessonId: reviewId(p.grade, p.k), strand: 'B', stars: r.stars, score: r.score, results: r.results, minutes: Math.max(1, Math.round((Date.now() - t0) / 60000)) });
        p.onExit();
      }} />
  );
}
