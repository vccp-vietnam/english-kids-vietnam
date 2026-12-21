/** Bài sinh động (bước 4 bản 2.0): Chant có ảnh theo dòng (mục 18), sơ đồ tư duy (mục 13), lượt bé nói thêm (mục 14). */
import { useEffect, useRef, useState } from 'preact/hooks';
import * as Audio from '../m02-audio';
import type { Media } from '../m06-games';
import { chantLineAt } from './player-util';
import type { Lesson7, Step, Word } from './types';

const isEmo = (m?: string) => !!m && !/\.[a-z0-9]{2,4}$/i.test(m);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z' ]/g, ' ');

/** Mỗi dòng chant một ảnh: ảnh khai tay (chant.imgs) hoặc ảnh của từ vựng có trong dòng; không có thì 🎵. */
export function chantImages(chant: NonNullable<Step['chant']>, words: Word[] = []): Media[] {
  return chant.lines.map((l, i) => {
    const given = (chant as any).imgs?.[i];
    if (given) return given;
    const toks = norm(l).split(/\s+/);
    const hit = words.find((w) => w.img && w.word.split(' ').every((p) => toks.includes(p.toLowerCase()) || toks.includes(p.toLowerCase() + 's')));
    return hit?.img ?? '🎵';
  });
}

export function Img(p: { m: Media; resolve: (m: Media) => string }) {
  return isEmo(p.m) ? <span>{p.m}</span> : <img src={p.resolve(p.m)} alt="" />;
}

/** Chant: đọc đến dòng nào, ảnh dòng đó hiện to và nảy lên; ảnh các dòng trước xếp hàng nhỏ phía dưới. */
export function ChantPics(p: { lines: string[]; imgs: Media[]; cur: number; resolve: (m: Media) => string }) {
  return (
    <div class="chant-pics">
      <div class="chant-stage">
        {p.cur >= 0 ? <div class="chant-pic" key={p.cur}><Img m={p.imgs[p.cur]} resolve={p.resolve} /></div> : <div class="chant-pic wait">🎵</div>}
      </div>
      <div class="chant-strip">
        {p.imgs.map((m, i) => <i class={i <= p.cur ? 'on' : ''}>{i <= p.cur ? <Img m={m} resolve={p.resolve} /> : '·'}</i>)}
      </div>
    </div>
  );
}

type Layout = 'sun' | 'tree' | 'bubble';
const LAYOUTS: Layout[] = ['sun', 'tree', 'bubble'];
export const layoutOf = (lesson: Lesson7): Layout => LAYOUTS[((lesson.unit ?? 0) + (lesson.grade.charCodeAt(1) || 0)) % 3];

function place(layout: Layout, n: number): { x: number; y: number }[] {
  return Array.from({ length: n }, (_, i) => {
    if (layout === 'tree') { const two = n > 4, col = two ? i % 2 : 0, rows = two ? Math.ceil(n / 2) : n, r = two ? Math.floor(i / 2) : i; return { x: two ? 58 + col * 28 : 76, y: rows === 1 ? 50 : 12 + (76 * r) / (rows - 1) }; }
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const r = layout === 'sun' ? 1 : i % 2 ? 0.7 : 1;
    return { x: 50 + 38 * r * Math.cos(a), y: 50 + 36 * r * Math.sin(a) };
  });
}

/** Sơ đồ tư duy: giọng đọc đến từ nào thì nhánh đó sáng, phóng to; các nhánh khác mờ. Xong thì bé chạm từng nhánh để nghe. */
export function MindMapView(p: { lesson: Lesson7; resolve: (m: Media) => string; onDone: () => void; onExit: () => void }) {
  const words = (p.lesson.words ?? []).slice(0, 12);
  const dense = words.length > 8;
  const layout = dense ? 'tree' : layoutOf(p.lesson);
  const pos = place(layout, words.length);
  const cx = layout === 'tree' ? 16 : 50;
  const [now, setNow] = useState(-1);
  const [auto, setAuto] = useState(true);
  const alive = useRef(true);
  const run = useRef(0);
  const hear = (i: number) => Promise.all([words[i]?.audio ? Audio.playClip(p.resolve(words[i].audio!)).catch(() => {}) : Promise.resolve(), new Promise((r) => setTimeout(r, 900))]).then(() => {});
  const tour = async () => {
    const id = ++run.current; setAuto(true); 
    for (let i = 0; i < words.length && alive.current && run.current === id; i++) {  setNow(i); await hear(i); await new Promise((r) => setTimeout(r, 250)); }
     if (alive.current && run.current === id) { setNow(-1); setAuto(false); }
  };
  useEffect(() => { alive.current = true; tour(); return () => { alive.current = false; run.current++; Audio.stopClip(); }; }, []);
  const tap = (i: number) => { const id = ++run.current; setAuto(false); setNow(i); hear(i).then(() => alive.current && run.current === id && setNow(-1)); };
  return (
    <div class="play">
      <div class="play-top"><button class="xbtn" aria-label="Thoát" onClick={p.onExit}>✕</button><span class="muted">{auto ? 'Từ nào sáng, nghe từ đó nhé!' : 'Chạm vào từng hình để nghe lại'}</span></div>
      <div class={`mm mm-${layout}${dense ? ' dense' : ''}${now >= 0 ? ' focus' : ''}`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {pos.map((q, i) => <line x1={cx} y1={50} x2={q.x} y2={q.y} class={i === now ? 'on' : ''} />)}
        </svg>
        <div class="mm-c" style={{ left: `${cx}%`, top: '50%' }}><span>{p.lesson.emoji}</span><b>{p.lesson.title}</b></div>
        {words.map((w, i) => (
          <button class={`mm-n${i === now ? ' now' : ''}`} style={{ left: `${pos[i].x}%`, top: `${pos[i].y}%` }} onClick={() => tap(i)}>
            <span class="mm-i">{w.img ? <Img m={w.img} resolve={p.resolve} /> : '⭐'}</span>
            <b>{w.word}</b>
          </button>
        ))}
      </div>
      <div class="row" style={{ justifyContent: 'center' }}>
        <button class="btn" onClick={tour}>🔁 Again</button>
        <button class="btn lime" onClick={() => { Audio.sfx('sao'); p.onDone(); }}>Next ➜</button>
      </div>
    </div>
  );
}

/** Lượt bé nói thêm (mục 14): đọc theo từng dòng chant / từng từ. */
export const sayAlong = (lines: string[], tag: string, max = 4, imgs: Media[] = []) =>
  lines.slice(0, max).map((l, i) => ({ id: `say-${tag}-${i}`, type: 'speak' as const, say: l.replace(/[!?.,]+$/g, '').trim(), ...(imgs[i] ? { img: imgs[i] } : {}) }));
