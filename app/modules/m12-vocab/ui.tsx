/** Giao diện Sổ từ vựng (M12): sổ thẻ từ + lượt ôn mỗi ngày 3–5 phút dạng trò chơi. */
import { useEffect, useState } from 'preact/hooks';
import { useEvent } from '../../core/preact';
import * as Audio from '../m02-audio';
import { listPacks, fileUrl } from '../m04-packs';
import { Runner, shuffle, isEmoji, type Activity } from '../m06-games';
import type { Child } from '../m07-profiles';
import { findFromCards } from './find';
import { listCards, dueCards, saveReview, stats, ymd, MASTERED, type Card } from './vocab';
import '../../ui/kit.css';
import '../../ui/play.css';

const STRAND = { A: '🏡 Kinder', B: '📘 English', C: '🔢 Math' } as const;

/** Đổi đường dẫn trong gói thành địa chỉ đầy đủ (thẻ có thể đến từ nhiều gói). */
async function resolveCards(cards: Card[]): Promise<Card[]> {
  const packs = await listPacks();
  return cards.map((c) => {
    const p = packs.find((x) => x.id === c.pack);
    const fix = (m?: string) => (m && p && !isEmoji(m) && !/^(https?:|\/)/.test(m) ? fileUrl(p, m) : m);
    return { ...c, img: fix(c.img), audio: fix(c.audio) };
  });
}

/** Tạo trò ôn: có tiếng + hình → nghe chọn hình; chỉ có hình → đọc từ chọn hình; không hình → nói theo. */
export function buildReview(cards: Card[], pool: Card[]): Activity[] {
  const imgs = [...new Set(pool.map((c) => c.img).filter(Boolean) as string[])];
  const fill = ['⭐', '🌈', '🎈', '🍀'];
  return cards.map((c): Activity => {
    if (c.img) {
      const others = shuffle(imgs.filter((i) => i !== c.img)).slice(0, 2);
      while (others.length < 2) others.push(fill[others.length]);
      const choices = shuffle([c.img, ...others]).map((img) => ({ img }));
      const answer = choices.findIndex((x) => x.img === c.img);
      return c.audio
        ? { id: c.wordId, type: 'listen', audio: c.audio, choices, answer, promptVi: c.vi }
        : { id: c.wordId, type: 'choice', prompt: c.word, promptVi: c.vi, choices, answer };
    }
    return { id: c.wordId, type: 'speak', say: c.word, promptVi: c.vi, audio: c.audio };
  });
}

export function useCards(childId: string) {
  const [cards, setCards] = useState<Card[] | null>(null);
  const load = () => listCards(childId).then(setCards);
  useEffect(() => { load(); }, [childId]);
  useEvent('vocab:changed', (e) => e.childId === childId && load());
  return cards;
}

/** Lượt ôn hôm nay. */
export function DailyReview(p: { child: Child; onExit: () => void; day?: string }) {
  const [acts, setActs] = useState<Activity[] | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [end, setEnd] = useState<{ right: number; total: number; up: number } | null>(null);
  useEffect(() => {
    (async () => {
      const due = await resolveCards(await dueCards(p.child.id, p.day));
      const pool = await resolveCards(await listCards(p.child.id));
      setCards(due);
      setActs(buildReview(due, pool));
    })();
  }, [p.child.id]);
  if (!acts) return <div class="play"><p class="muted" style={{ textAlign: 'center' }}>Loading…</p></div>;
  if (end)
    return (
      <div class="play">
        <div class="done-scr glass" style={{ borderRadius: '28px' }}>
          <div style={{ fontSize: '72px' }}>📒</div>
          <h2 style={{ fontSize: '30px', color: 'var(--glow-ink)' }}>{end.right === end.total ? 'Perfect!' : 'Well done!'}</h2>
          <p style={{ fontSize: '20px' }}>✅ {end.right} / {end.total} · ⬆️ {end.up}</p>
        </div>
        <button class="btn lime wide" onClick={p.onExit}>OK ➜</button>
      </div>
    );
  if (!acts.length)
    return (
      <div class="play" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '80px' }}>🎉</div>
        <h2>All done for today!</h2>
        <p class="muted">Hôm nay không còn từ nào cần ôn.</p>
        <button class="btn wide" onClick={p.onExit}>OK</button>
      </div>
    );
  return (
    <Runner activities={acts} level={p.child.level === 'k' ? 'kinder' : 'easy'} resolve={(m) => m} guide="pu" title="Word review" onExit={p.onExit}
      onFinish={async (r) => {
        let right = 0, up = 0;
        for (const res of r.results) {
          const c = cards.find((x) => x.wordId === res.id);
          if (!c) continue;
          const ok = res.firstTry;
          if (ok) right++;
          const n = await saveReview(c, ok, p.day);
          if (n.box > c.box) up++;
        }
        setEnd({ right, total: r.results.length, up });
      }} />
  );
}

/** Sổ từ vựng của con: số từ cần ôn hôm nay, nút ôn, danh sách thẻ theo mảng (Mầm non / Tiếng Anh / Toán). */
export function VocabBook(p: { child: Child; onReview: () => void; onBack?: () => void; day?: string }) {
  const cards = useCards(p.child.id);
  const [tab, setTab] = useState<'all' | 'A' | 'B' | 'C'>('all');
  const [res, setRes] = useState<Card[]>([]);
  useEffect(() => { if (cards) resolveCards(cards).then(setRes); }, [cards]);
  const [find, setFind] = useState<Activity | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { if (cards) findFromCards(cards).then(setFind, () => setFind(null)); }, [cards]);
  if (!cards) return null;
  const day = p.day ?? ymd();
  const s = stats(cards, day);
  const list = res.filter((c) => tab === 'all' || c.strand === tab).sort((a, b) => a.box - b.box || a.word.localeCompare(b.word));
  if (playing && find)
    return <Runner activities={[find]} level={p.child.level === 'k' ? 'kinder' : 'easy'} showText={['g3', 'g4', 'g5'].includes(p.child.level ?? p.child.grade ?? '')} resolve={(m) => m} guide="pu" title="Find the words" noEnd
      onExit={() => setPlaying(false)} onFinish={() => { setPlaying(false); findFromCards(cards).then(setFind); }} />;
  return (
    <div class="play">
      <div class="play-top">
        {p.onBack && <button class="xbtn" aria-label="Quay lại" onClick={p.onBack}>←</button>}
        <h2 style={{ flex: 1, fontSize: '24px', color: 'var(--glow-ink)' }}>📒 My words</h2>
        <span class="chip">🏆 {s.mastered}/{s.total}</span>
      </div>
      <div class="glass" style={{ padding: '16px', borderRadius: '24px', textAlign: 'center' }}>
        {s.due ? <>
          <p style={{ margin: '0 0 10px', fontSize: '18px', fontWeight: 800 }}>{s.due} word{s.due > 1 ? 's' : ''} to review today</p>
          <button class="btn lime wide" style={{ fontSize: '22px' }} onClick={p.onReview}>▶ Review (3 min)</button>
        </> : <p style={{ margin: 0, fontWeight: 800 }}>🎉 No review today. See you tomorrow!</p>}
      </div>
      {find && <button class="btn wide" style={{ fontSize: '20px' }} onClick={() => { Audio.sfx('cham'); setPlaying(true); }}>🔍 Find it!</button>}
      <div class="seg">
        {(['all', 'A', 'B', 'C'] as const).map((t) => <button class={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'all' ? '⭐ All' : STRAND[t]}</button>)}
      </div>
      {!list.length && <p class="muted" style={{ textAlign: 'center' }}>Học xong một bài, từ mới sẽ vào đây.</p>}
      <div class="wordgrid">
        {list.map((c) => (
          <button class={`wcard ${c.box >= MASTERED ? 'done' : ''} ${c.missed ? 'miss' : ''}`} onClick={() => c.audio && Audio.playClip(c.audio).catch(() => {})}>
            <span class="wi">{c.img ? (isEmoji(c.img) ? c.img : <img src={c.img} alt="" />) : '🔤'}</span>
            <b>{c.word}</b>
            <small>{c.vi}</small>
            <span class="boxes">{Array.from({ length: MASTERED }, (_, i) => <i class={i < c.box ? 'on' : ''} />)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
