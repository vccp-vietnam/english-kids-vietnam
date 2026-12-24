/**
 * Âm trong từ của bài (mẫu "pan", Unit lớp 1 "In the shop"): 3 màn ngắn đặt đầu bước Words.
 * 1) môi bật /p/ + động tác tay  2) chạm từng chữ nghe âm  3) trượt ngón tay dưới 3 chữ để ghép thành từ.
 * Âm lấy từ gói ph-1 (đã cắt sạch, đã kiểm); tiếng cả từ lấy từ gói của bài.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import * as Audio from '../m02-audio';
import { loadPhonics } from './ui';
import { MouthPic, MOUTH_TIP, MOUTH_TIP_EN, type Snd } from './mouths';
import { isOn } from '../../core/flags';
import './phonics.css';

export interface SoundWordDef { word: string; letters: string[]; lead: string; viLead: string }
/** Bài nào có mẫu này (khóa = id bài học). */
export const SOUND_WORDS: Record<string, SoundWordDef> = {
  'g1-u9': { word: 'pan', letters: ['p', 'a', 'n'], lead: 'p', viLead: 'Mím môi, rồi bật: p!' },
};

/** Cái chảo vẽ rõ: thân tròn, lòng chảo, cán dài, lỗ treo. */
export function PanArt(p: { size?: number }) {
  return (
    <svg viewBox="0 0 240 150" width={p.size ?? 220} role="img" aria-label="pan">
      <rect x="130" y="62" width="104" height="26" rx="13" fill="#7b4a2a" />
      <circle cx="222" cy="75" r="4" fill="#d9b38c" />
      <ellipse cx="96" cy="78" rx="88" ry="62" fill="#2b2f36" />
      <ellipse cx="96" cy="74" rx="74" ry="50" fill="#4b525c" />
      <ellipse cx="96" cy="74" rx="56" ry="36" fill="#3a4049" />
      <ellipse cx="74" cy="58" rx="22" ry="8" fill="#fff" opacity=".18" transform="rotate(-18 74 58)" />
    </svg>
  );
}

/** Mốc của chant-p.mp3 (tools/soundword_chant.py): [giây, p = bật môi | w = nói từ | pop, từ]. */
const CHANT_BEATS: [number, 'p' | 'w' | 'pop', string][] = [[0.1, 'p', 'pan'], [0.72, 'p', 'pan'], [1.34, 'p', 'pan'], [1.96, 'w', 'pan'], [3.2, 'p', 'pot'], [3.82, 'p', 'pot'], [4.44, 'p', 'pot'], [5.06, 'w', 'pot'], [6.3, 'p', 'pig'], [6.92, 'p', 'pig'], [7.54, 'p', 'pig'], [8.16, 'w', 'pig'], [9.4, 'pop', 'pop']];
const CHANT_ART: Record<string, any> = { pan: <PanArt size={110} />, pot: <span style={{ fontSize: '84px' }}>🍲</span>, pig: <span style={{ fontSize: '84px' }}>🐷</span>, pop: <span style={{ fontSize: '84px' }}>🎈</span> };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function SoundWordView(p: { def: SoundWordDef; resolveWord: (m: string) => string; onDone: () => void; onExit: () => void }) {
  const { def } = p;
  const [rs, setRs] = useState<((m: string) => string) | null>(null);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [lit, setLit] = useState(-1);
  const [tapped, setTapped] = useState<number[]>([]);
  const [pop, setPop] = useState(0);
  const [whole, setWhole] = useState(false);
  const run = useRef(0);
  const reachRef = useRef(-1);
  const row = useRef<HTMLDivElement>(null);
  const snd = (l: string) => { if (rs) return Audio.playClip(rs(`audio/s-${l}.mp3`)).catch(() => {}); };
  const sayWord = () => Audio.playClip(p.resolveWord(`audio/w-${def.word}.mp3`)).catch(() => {});
  useEffect(() => { loadPhonics('ph-1').then((d) => setRs(() => d.resolve), () => setRs(null)); return () => { run.current++; timers.current.forEach(clearTimeout); Audio.stopClip(); }; }, []);
  const [cur, setCur] = useState<{ w: string; hit: boolean }>({ w: '', hit: false });
  const [mOpen, setMOpen] = useState(false);
  const timers = useRef<number[]>([]);
  const song = async () => {
    const id = ++run.current;
    timers.current.forEach(clearTimeout); timers.current = [];
    setCur({ w: '', hit: false });
    if (!rs) return;
    Audio.playClip(rs('audio/chant-p.mp3')).catch(() => {});
    for (const [t, k, w] of CHANT_BEATS) timers.current.push(window.setTimeout(() => { if (run.current !== id) return; setCur({ w, hit: k !== 'w' }); if (k !== 'w') { setPop((n) => n + 1); setMOpen(true); timers.current.push(window.setTimeout(() => setMOpen(false), 260)); } }, t * 1000));
    timers.current.push(window.setTimeout(() => { if (run.current === id) setCur({ w: '', hit: false }); }, 9900));
  };
  useEffect(() => { if (rs && step === 0) song(); }, [rs, step]);
  const [shown, setShown] = useState('');
  const tap = (i: number) => { setShown(def.letters[i]); setLit(i); snd(def.letters[i]); setTapped((t) => (t.includes(i) ? t : [...t, i])); setTimeout(() => setLit(-1), 500); };
  const reachTo = (i: number) => {
    // chỉ tính khi trượt đúng thứ tự từ trái sang phải: bắt đầu ở chữ đầu, mỗi lần tiến một chữ
    if (i !== reachRef.current + 1) return;
    reachRef.current = i; setLit(i); snd(def.letters[i]);
    if (i === def.letters.length - 1) setTimeout(async () => { setLit(-1); setWhole(true); await sayWord(); }, 650);
  };
  const onMove = (e: PointerEvent) => {
    if (!(e.buttons || e.pointerType === 'touch') || whole) return;
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const i = el?.dataset?.i;
    if (i !== undefined && Number(i) >= reachRef.current + 1 && (reachRef.current >= 0 || Number(i) === 0)) reachTo(reachRef.current + 1);
  };
  const auto = async () => { for (let i = 0; i < def.letters.length; i++) { reachTo(i); await wait(900); } };
  const bar = (n: number) => <div class="play-top"><button class="xbtn" aria-label="Thoát" onClick={p.onExit}>✕</button><div class="pbar"><i style={{ width: `${n}%` }} /></div></div>;
  if (step === 0)
    return (
      <div class="ph sw">
        {bar(20)}
        <div class="sw-mouth"><MouthPic sound="p" open={mOpen} size={185} /></div>
        <div class="sw-art">{cur.w ? CHANT_ART[cur.w] : null}</div>
        <div class="sw-big">{cur.w && !cur.hit ? `${cur.w}!` : `/${def.lead}/ /${def.lead}/ /${def.lead}/`}</div>
        <div class="sw-tip">{isOn('enUI') ? MOUTH_TIP_EN[def.lead as Snd] : def.viLead}</div>
        <div class="row" style={{ justifyContent: 'center' }}>
          <button class="btn" onClick={song}>🔁 Again</button>
          <button class="btn lime" onClick={() => { run.current++; Audio.stopClip(); setStep(1); }}>Next ➜</button>
        </div>
      </div>
    );
  if (step === 1)
    return (
      <div class="ph sw">
        {bar(55)}
        <div class="sw-pic">{shown ? <MouthPic sound={shown as Snd} size={165} /> : <PanArt size={100} />}</div>
        <div class="sw-tip">{isOn('enUI') ? (shown ? MOUTH_TIP_EN[shown as Snd] : '👆 Tap each letter') : shown ? MOUTH_TIP[shown as Snd] : '👆 Chạm từng chữ'}</div>
        <div class="tiles">{def.letters.map((c, i) => <button key={i} class={'tile' + (lit === i ? ' lit' : '')} data-i={i} onClick={() => tap(i)}>{c}</button>)}</div>
        {tapped.length === def.letters.length ? <button class="btn lime wide" onClick={() => { Audio.sfx('sao'); setStep(2); }}>Next ➜</button> : <p class="sw-tip">{tapped.length}/{def.letters.length}</p>}
      </div>
    );
  return (
    <div class="ph sw">
      {bar(85)}
      <div class="sw-pic" style={{ opacity: whole ? 1 : 0.25 }} onClick={whole ? sayWord : undefined}><PanArt /></div>
      <div class="sw-tip">{whole ? `${def.word}!` : isOn('enUI') ? '👉 Slide your finger under the letters' : '👉 Trượt ngón tay dưới các chữ'}</div>
      <div class={'tiles sw-slide' + (whole ? ' merged' : '')} ref={row} onPointerMove={onMove} onPointerDown={onMove}>
        {def.letters.map((c, i) => <button key={i} class={'tile' + (lit === i || (whole && true) ? ' lit' : '')} data-i={i} style={{ touchAction: 'none' }}>{c}</button>)}
      </div>
      {!whole && <button class="btn" onClick={auto}>▶ Show me</button>}
      {whole && <div class="row" style={{ justifyContent: 'center' }}><button class="btn" onClick={() => { setWhole(false); reachRef.current = -1; }}>🔁 Again</button><button class="btn lime" onClick={() => { Audio.sfx('sao'); p.onDone(); }}>Next ➜</button></div>}
    </div>
  );
}
