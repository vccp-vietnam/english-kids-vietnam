/** Bài sinh động (bước 4 bản 2.0): Chant có ảnh theo dòng (mục 18), sơ đồ tư duy (mục 13), lượt bé nói thêm (mục 14). */
import { useEffect, useRef, useState } from 'preact/hooks';
import { spread } from './spread';
import * as Audio from '../m02-audio';
import { isOn } from '../../core/flags';
import type { Media } from '../m06-games';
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
  if (!isEmo(p.m)) return <img src={p.resolve(p.m)} alt="" />;
  // Nhiều emoji trong một ô (vd 12 ngôi sao): thu nhỏ và cho xuống dòng, không tràn ngang
  const n = [...p.m].filter((c) => c.trim() && !/[\u200d\ufe0f]/.test(c)).length;
  return n > 4 ? <span class="emo-many" style={{ fontSize: `${n > 10 ? 20 : 26}px` }}>{p.m}</span> : <span>{p.m}</span>;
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

function place(layout: Layout, n: number): { x: number; y: number }[] {
  return Array.from({ length: n }, (_, i) => {
    if (layout === 'tree') { const two = n > 4, col = two ? i % 2 : 0, rows = two ? Math.ceil(n / 2) : n, r = two ? Math.floor(i / 2) : i; return { x: two ? 58 + col * 28 : 76, y: rows === 1 ? 50 : 12 + (76 * r) / (rows - 1) }; }
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return { x: 50 + 35 * Math.cos(a), y: 50 + 41 * Math.sin(a) };
  });
}

/** Sơ đồ tư duy: giọng đọc đến từ nào thì nhánh đó sáng, phóng to; các nhánh khác mờ. Xong thì bé chạm từng nhánh để nghe. */
export function MindMapView(p: { lesson: Lesson7; resolve: (m: Media) => string; onDone: () => void; onExit: () => void }) {
  const all = p.lesson.words ?? [];
  const groups = p.lesson.groups ?? [];
  const pages = groups.length > 1
    ? groups.map((g) => ({ title: g.name, emoji: g.img, audio: g.audio, words: all.filter((w) => w.tags?.includes(g.id)).slice(0, 12) })).filter((g) => g.words.length)
    : [{ title: p.lesson.title, emoji: p.lesson.emoji, audio: undefined as Media | undefined, words: all.slice(0, 12) }];
  const [pg, setPg] = useState(0);
  const cur = pages[pg];
  return <MindPage key={pg} {...cur} note={pages.length > 1 ? `${pg + 1}/${pages.length}` : ''} layoutKey={(p.lesson.unit ?? 0) + pg} resolve={p.resolve} onExit={p.onExit}
    onNext={() => (pg + 1 < pages.length ? setPg(pg + 1) : p.onDone())} />;
}

function MindPage(p: { title: string; emoji?: Media; audio?: Media; words: Word[]; note: string; layoutKey: number; resolve: (m: Media) => string; onNext: () => void; onExit: () => void }) {
  const words = p.words;
  const dense = words.length > 8;
  const layout = dense ? 'tree' : LAYOUTS[p.layoutKey % 3];
  const cx = layout === 'tree' ? 16 : 50;
  const [pos, setPos] = useState(() => place(layout, words.length));
  const box = useRef<HTMLDivElement>(null);
  // Cụm từ dài làm ô to ra: đo ô thật (sau khi có phông chữ) rồi đẩy các ô chạm nhau ra xa
  useEffect(() => {
    let on = true;
    void (document.fonts?.ready ?? Promise.resolve()).then(() => {
      const el = box.current;
      if (!on || !el) return;
      const W = el.clientWidth, H = el.clientHeight;
      const cells = [...el.querySelectorAll<HTMLElement>('.mm-c, .mm-n')];
      if (!W || !H) return;
      const at = [{ x: cx, y: 50 }, ...pos];
      const out = spread(cells.map((c, i) => ({ x: (at[i].x * W) / 100, y: (at[i].y * H) / 100, w: c.offsetWidth, h: c.offsetHeight })), W, H);
      setPos(out.slice(1).map((o) => ({ x: (o.x / W) * 100, y: (o.y / H) * 100 })));
    });
    return () => { on = false; };
  }, []);
  const [now, setNow] = useState(-1);
  const [auto, setAuto] = useState(true);
  const alive = useRef(true);
  const run = useRef(0);
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const hear = (i: number) => Promise.all([words[i]?.audio ? Audio.playClip(p.resolve(words[i].audio!)).catch(() => {}) : Promise.resolve(), wait(900)]).then(() => {});
  const tour = async () => {
    const id = ++run.current; setAuto(true);
    if (p.audio) { await Promise.all([Audio.playClip(p.resolve(p.audio)).catch(() => {}), wait(900)]); }
    for (let i = 0; i < words.length && alive.current && run.current === id; i++) { setNow(i); await hear(i); await wait(250); }
    if (alive.current && run.current === id) { setNow(-1); setAuto(false); }
  };
  useEffect(() => { alive.current = true; tour(); return () => { alive.current = false; run.current++; Audio.stopClip(); }; }, []);
  const tap = (i: number) => { const id = ++run.current; setAuto(false); setNow(i); hear(i).then(() => alive.current && run.current === id && setNow(-1)); };
  return (
    <div class="play">
      <div class="play-top"><button class="xbtn" aria-label="Thoát" onClick={p.onExit}>✕</button><span class="muted">{isOn('enUI') ? (auto ? 'Listen to the words!' : 'Tap a picture to hear it.') : auto ? 'Từ nào sáng, nghe từ đó nhé!' : 'Chạm vào từng hình để nghe lại'}{p.note && ` · ${p.note}`}</span></div>
      <div ref={box} class={`mm mm-${layout}${dense ? ' dense' : ''}${now >= 0 ? ' focus' : ''}`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {pos.map((q, i) => <line x1={cx} y1={50} x2={q.x} y2={q.y} class={i === now ? 'on' : ''} />)}
        </svg>
        <div class="mm-c" style={{ left: `${cx}%`, top: '50%' }}><span>{p.emoji && <Img m={p.emoji} resolve={p.resolve} />}</span><b>{p.title}</b></div>
        {words.map((w, i) => (
          <button class={`mm-n${i === now ? ' now' : ''}`} style={{ left: `${pos[i].x}%`, top: `${pos[i].y}%` }} onClick={() => tap(i)}>
            <span class="mm-i">{w.img ? <Img m={w.img} resolve={p.resolve} /> : '⭐'}</span>
            <b>{w.word}</b>
          </button>
        ))}
      </div>
      <div class="row" style={{ justifyContent: 'center' }}>
        <button class="btn" onClick={tour}>🔁 Again</button>
        <button class="btn lime" onClick={() => { Audio.sfx('sao'); p.onNext(); }}>Next ➜</button>
      </div>
    </div>
  );
}

/** Lượt bé nói thêm (mục 14): đọc theo từng dòng chant / từng từ. */
export const sayAlong = (lines: string[], tag: string, max = 4, imgs: Media[] = []) =>
  lines.slice(0, max).map((l, i) => ({ id: `say-${tag}-${i}`, type: 'speak' as const, prompt: 'Your turn!', promptVi: 'Con đọc to câu này.', say: l.replace(/[!?.,]+$/g, '').trim(), ...(imgs[i] ? { img: imgs[i] } : {}) }));
