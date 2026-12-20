/** M19 · Phonics (Chữ & âm): Góc chữ cái — chặng, bài từng âm (nghe → tô → chọn → nói), ghép âm, đọc từ lạ. */
import { useEffect, useRef, useState } from 'preact/hooks';
import * as Audio from '../m02-audio';
import { listPacks, readJson, fileUrl, type PackInfo } from '../m04-packs';
import { Runner, finishLesson, saveStep, getProgress, shuffle, type Activity } from '../m06-games';
import type { Child } from '../m07-profiles';
import { STAGES, lookalike, type PLesson, type PLetter } from './data';
import { Trace } from './trace';
import '../../ui/kit.css';
import '../../ui/play.css';
import './phonics.css';

export async function loadPhonics(packId: string): Promise<{ pack: PackInfo; lesson: PLesson; resolve: (m: string) => string }> {
  const pack = (await listPacks()).find((p) => p.id === packId);
  if (!pack) throw new Error('Chưa có gói ' + packId);
  const lesson = await readJson<PLesson>(pack, 'lesson.json');
  return { pack, lesson, resolve: (m) => fileUrl(pack, m) };
}
const play = (resolve: (m: string) => string, f: string) => Audio.playClip(resolve(`audio/${f}.mp3`)).catch(() => {});
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Góc chữ cái: các chặng; chặng có nội dung mở được. */
export function PhonicsCorner(props: { child: Child; onBack: () => void; onOpen: (pack: string, what: string) => void }) {
  const [d, setD] = useState<Awaited<ReturnType<typeof loadPhonics>> | null>(null);
  const [done, setDone] = useState<Record<string, number>>({});
  useEffect(() => {
    loadPhonics('ph-1').then(async (x) => {
      setD(x);
      const o: Record<string, number> = {};
      for (const id of [...x.lesson.letters.map((l) => `ph-1-${l.l}`), 'ph-1-blend', 'ph-1-check']) o[id] = (await getProgress(props.child.id, id))?.stars ?? 0;
      setDone(o);
    }, () => {});
  }, []);
  return (
    <div class="ph">
      <div class="play-top"><button class="xbtn" aria-label="Về bản đồ" onClick={props.onBack}>←</button><h2>🔤 Letters & Sounds</h2></div>
      {STAGES.map((s) => {
        const open = !!s.pack && d;
        return (
          <div class={'stage glass' + (open ? '' : ' lock')} key={s.n}>
            <div><b>{s.vi}</b> {!s.pack && <small>🔒 sắp có</small>}</div>
            <div class="sounds">{s.sounds}</div>
            {open && (
              <>
                <div class="letters">
                  {d!.lesson.letters.map((l) => (
                    <button class="lt" key={l.l} onClick={() => props.onOpen('ph-1', l.l)}>{l.l}{done[`ph-1-${l.l}`] ? <small>{'⭐'.repeat(done[`ph-1-${l.l}`])}</small> : null}</button>
                  ))}
                </div>
                <button class="btn lime wide" onClick={() => props.onOpen('ph-1', 'blend')}>🧩 Blend sounds {done['ph-1-blend'] ? '⭐'.repeat(done['ph-1-blend']) : ''}</button>
                <button class="btn pink wide" onClick={() => props.onOpen('ph-1', 'check')}>🎯 Read new words {done['ph-1-check'] ? '⭐'.repeat(done['ph-1-check']) : ''}</button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Bài một âm: 1 Nghe → 2 Tô chữ → 3 Chọn âm + nói. */
function LetterLesson(p: { child: Child; d: Awaited<ReturnType<typeof loadPhonics>>; letter: PLetter; onExit: () => void }) {
  const { lesson, resolve } = p.d;
  const L = p.letter;
  const lid = `ph-1-${L.l}`;
  const [step, setStep] = useState(0);
  const t0 = useRef(Date.now());
  useEffect(() => { if (step === 0) { play(resolve, 'cue-hear').then(() => play(resolve, `s-${L.l}`)); } if (step === 1) play(resolve, 'cue-trace'); }, [step]);
  const others = lesson.letters.filter((x) => x.l !== L.l);
  const acts: Activity[] = [
    ...[0, 1, 2].map((i) => ({
      id: `pick-${i}`, type: 'listen' as const, prompt: 'Which sound?', promptVi: 'Nghe âm, chọn chữ đúng.', audio: `audio/s-${L.l}.mp3`,
      choices: shuffle([L, ...shuffle(others).slice(0, 2)]).map((x) => ({ text: x.l })), answer: 0,
    })).map((a) => { const t = a.choices.findIndex((c) => c.text === L.l); return { ...a, answer: t }; }),
    { id: 'say', type: 'speak', prompt: 'Say it!', promptVi: 'Nói theo.', img: L.emoji, audio: `audio/w-${L.word}.mp3`, say: L.word },
  ];
  if (step === 0)
    return (
      <div class="ph">
        <div class="play-top"><button class="xbtn" onClick={p.onExit}>←</button><div class="pbar"><i style={{ width: '25%' }} /></div></div>
        <div class="big" onClick={() => play(resolve, `s-${L.l}`)}>{L.l}</div>
        <div class="pic" onClick={() => play(resolve, `w-${L.word}`)}>{L.emoji}</div>
        <div class="cap" onClick={() => play(resolve, `w-${L.word}`)}>{L.word} <small style={{ color: 'var(--muted)' }}>· {L.vi}</small></div>
        <div class="tip">👨‍👩‍👧 {L.hint}</div>
        <button class="btn lime wide" onClick={() => { saveStep(p.child.id, lid, 'B', 'hear', 1); setStep(1); }}>Next ➜</button>
      </div>
    );
  if (step === 1)
    return (
      <div class="ph">
        <div class="play-top"><button class="xbtn" onClick={p.onExit}>←</button><div class="pbar"><i style={{ width: '50%' }} /></div></div>
        <div class="cap" onClick={() => play(resolve, `s-${L.l}`)}>🔊 {L.l}</div>
        <Trace key={L.l} strokes={L.strokes} onDone={() => { saveStep(p.child.id, lid, 'B', 'trace', 1); setStep(2); }} />
      </div>
    );
  return (
    <Runner activities={acts} level="easy" showText resolve={resolve} guide="pu" onExit={p.onExit}
      onFinish={async (r) => {
        await saveStep(p.child.id, lid, 'B', 'sound', r.score);
        await finishLesson({ childId: p.child.id, lessonId: lid, strand: 'B', stars: r.stars, score: r.score, results: r.results, minutes: Math.max(1, Math.round((Date.now() - t0.current) / 60000)) });
        p.onExit();
      }} />
  );
}

/** Ghép âm: chạm từng âm rồi bấm Blend → nghe cả từ; sau đó nghe từ chọn hình. */
function BlendLesson(p: { child: Child; d: Awaited<ReturnType<typeof loadPhonics>>; onExit: () => void }) {
  const { lesson, resolve } = p.d;
  const words = lesson.blends.filter((b) => b.real).slice(0, 6);
  const [i, setI] = useState(0);
  const [lit, setLit] = useState(-1);
  const [merged, setMerged] = useState(false);
  const [quiz, setQuiz] = useState(false);
  const t0 = useRef(Date.now());
  const b = words[i];
  const blend = async () => {
    for (let k = 0; k < b.w.length; k++) { setLit(k); await play(resolve, `s-${b.w[k]}`); await wait(120); }
    setLit(-1); setMerged(true); await play(resolve, `w-${b.w}`);
  };
  useEffect(() => { setMerged(false); setLit(-1); if (!quiz) play(resolve, 'cue-blend'); }, [i, quiz]);
  if (!quiz)
    return (
      <div class="ph">
        <div class="play-top"><button class="xbtn" onClick={p.onExit}>←</button><div class="pbar"><i style={{ width: `${(i / (words.length + 1)) * 100}%` }} /></div></div>
        <div class="pic">{b.emoji}</div>
        <div class={'tiles' + (merged ? ' merged' : '')}>
          {[...b.w].map((c, k) => <button key={k} class={'tile' + (lit === k ? ' lit' : '')} onClick={() => play(resolve, `s-${c}`)}>{c}</button>)}
        </div>
        <div class="cap">{merged ? <>{b.w} <small style={{ color: 'var(--muted)' }}>· {b.vi}</small></> : '…'}</div>
        <button class="btn star wide" onClick={blend}>🧩 Blend!</button>
        <button class="btn lime wide" disabled={!merged} onClick={() => (i + 1 < words.length ? setI(i + 1) : setQuiz(true))}>Next ➜</button>
      </div>
    );
  const acts: Activity[] = shuffle(words).slice(0, 5).map((w, k) => {
    const opts = shuffle([w, ...shuffle(words.filter((x) => x.w !== w.w)).slice(0, 1)]);
    return { id: `bl-${k}`, type: 'listen' as const, prompt: 'Which word?', promptVi: 'Nghe từ, chọn hình đúng.', audio: `audio/w-${w.w}.mp3`, choices: opts.map((o) => ({ img: o.emoji })), answer: opts.indexOf(w) };
  });
  return (
    <Runner activities={acts} level="easy" showText resolve={resolve} guide="sam" onExit={p.onExit}
      onFinish={async (r) => {
        await saveStep(p.child.id, 'ph-1-blend', 'B', 'blend', r.score);
        await finishLesson({ childId: p.child.id, lessonId: 'ph-1-blend', strand: 'B', stars: r.stars, score: r.score, results: r.results, minutes: Math.max(1, Math.round((Date.now() - t0.current) / 60000)) });
        p.onExit();
      }} />
  );
}

/** Kiểm tra cuối chặng: nghe từ không nghĩa, chọn cách viết đúng. Điểm ghi vào Sổ liên lạc. */
function CheckLesson(p: { child: Child; d: Awaited<ReturnType<typeof loadPhonics>>; onExit: () => void }) {
  const { lesson, resolve } = p.d;
  const t0 = useRef(Date.now());
  const acts: Activity[] = lesson.nonsense.map((w, k) => {
    const opts = shuffle([w, lookalike(w)]);
    return { id: `ns-${k}`, type: 'listen' as const, prompt: 'Which word?', promptVi: 'Từ lạ (không có nghĩa). Nghe và chọn cách viết đúng.', audio: `audio/w-${w}.mp3`, choices: opts.map((o) => ({ text: o })), answer: opts.indexOf(w) };
  });
  return (
    <Runner activities={acts} level="easy" showText resolve={resolve} guide="pu" onExit={p.onExit}
      onFinish={async (r) => {
        await saveStep(p.child.id, 'ph-1-check', 'B', 'check', r.score);
        await finishLesson({ childId: p.child.id, lessonId: 'ph-1-check', strand: 'B', stars: r.stars, score: r.score, results: r.results, minutes: Math.max(1, Math.round((Date.now() - t0.current) / 60000)) });
        p.onExit();
      }} />
  );
}

export function PhonicsLesson(props: { child: Child; packId: string; what: string; onExit: () => void }) {
  const [d, setD] = useState<Awaited<ReturnType<typeof loadPhonics>> | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { loadPhonics(props.packId).then(setD, (e) => setErr(e.message)); return () => Audio.stopClip(); }, [props.packId]);
  if (err) return <div class="ph"><p>{err}</p><button class="btn" onClick={props.onExit}>←</button></div>;
  if (!d) return <div class="ph"><p>…</p></div>;
  if (props.what === 'blend') return <BlendLesson child={props.child} d={d} onExit={props.onExit} />;
  if (props.what === 'check') return <CheckLesson child={props.child} d={d} onExit={props.onExit} />;
  const L = d.lesson.letters.find((x) => x.l === props.what);
  if (!L) return <div class="ph"><p>?</p><button class="btn" onClick={props.onExit}>←</button></div>;
  return <LetterLesson child={props.child} d={d} letter={L} onExit={props.onExit} />;
}
