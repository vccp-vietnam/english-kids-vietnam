/** M19 · Phonics (Chữ & âm): Góc chữ cái — chặng, bài từng âm (nghe → tô → chọn → nói), ghép âm, đọc từ lạ. */
import { isOn } from '../../core/flags';
import { useEffect, useRef, useState } from 'preact/hooks';
import * as Audio from '../m02-audio';
import { listPacks, readJson, fileUrl, type PackInfo } from '../m04-packs';
import { Runner, finishLesson, saveStep, getProgress, shuffle, type Activity, type ActivityResult, type PlayLevel } from '../m06-games';
import type { Child } from '../m07-profiles';
import { STAGES, cap, type PLesson, type PLetter } from './data';
import { getPhState, savePhState, passedCheck } from './engine';
import { Trace } from './trace';
import '../../ui/kit.css';
import '../../ui/play.css';
import './phonics.css';

/** Nghĩa tiếng Việt của từ; màn tiếng Anh (enUI) thì ẩn sau cờ 🇻🇳, chạm mới hiện. */
function Vi({ t, bare }: { t: string; bare?: boolean }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(false), [t]);
  const en = isOn('enUI');
  return <small style={{ color: 'var(--muted)' }} onClick={(e) => { e.stopPropagation(); setOn(!on); }}>{bare ? '' : '· '}{en && !on ? '🇻🇳' : t}</small>;
}

export async function loadPhonics(packId: string): Promise<{ pack: PackInfo; lesson: PLesson; resolve: (m: string) => string }> {
  const pack = (await listPacks()).find((p) => p.id === packId);
  if (!pack) throw new Error('Chưa có gói ' + packId);
  const lesson = await readJson<PLesson>(pack, 'lesson.json');
  return { pack, lesson, resolve: (m) => fileUrl(pack, m) };
}
const play = (resolve: (m: string) => string, f: string) => Audio.playClip(resolve(`audio/${f}.mp3`)).catch(() => {});
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const levelFor = (c: Child): PlayLevel => (c.level === 'k' ? 'kinder' : 'easy');

/** Góc chữ cái: các chặng; chặng có nội dung mở được. */
export function PhonicsCorner(props: { child: Child; onBack: () => void; onOpen: (pack: string, what: string) => void }) {
  const [ds, setDs] = useState<Record<string, Awaited<ReturnType<typeof loadPhonics>>>>({});
  const [done, setDone] = useState<Record<string, number>>({});
  useEffect(() => {
    (async () => {
      const o: Record<string, number> = {};
      const m: Record<string, Awaited<ReturnType<typeof loadPhonics>>> = {};
      for (const s of STAGES) {
        if (!s.pack) continue;
        const x = await loadPhonics(s.pack).catch(() => null);
        if (!x) continue;
        m[s.pack] = x;
        for (const id of [...x.lesson.letters.map((l) => `${s.pack}-${l.l}`), `${s.pack}-blend`, `${s.pack}-tricky`, `${s.pack}-check`]) o[id] = (await getProgress(props.child.id, id))?.stars ?? 0;
      }
      setDs(m); setDone(o);
    })();
  }, []);
  return (
    <div class="ph">
      <div class="play-top"><button class="xbtn" aria-label="Về bản đồ" onClick={props.onBack}>←</button><h2>🔤 Letters & Sounds</h2></div>
      {STAGES.map((s) => {
        const d = s.pack ? ds[s.pack] : undefined;
        const open = !!s.pack; // Góc chữ cái mở hết các chặng để bé tập tự do; thứ tự âm chỉ áp cho phần khởi động hằng ngày
        return (
          <div class={'stage glass' + (open ? '' : ' lock')} key={s.n}>
            <div><b>{s.vi}</b> {!s.pack && <small>🔒 sắp có</small>}</div>
            <div class="sounds">{s.sounds}</div>
            {open && !d && <div class="sounds">…</div>}
            {open && d && (
              <>
                <div class="letters">
                  {d!.lesson.letters.map((l) => (
                    <button class="lt" key={l.l} onClick={() => props.onOpen(s.pack!, l.l)}>{l.l}{done[`${s.pack}-${l.l}`] ? <small>{'⭐'.repeat(done[`${s.pack}-${l.l}`])}</small> : null}</button>
                  ))}
                </div>
                <button class="btn lime wide" onClick={() => props.onOpen(s.pack!, 'blend')}>🧩 Blend sounds {done[`${s.pack}-blend`] ? '⭐'.repeat(done[`${s.pack}-blend`]) : ''}</button>
                {!!d!.lesson.tricky?.length && <button class="btn star wide" onClick={() => props.onOpen(s.pack!, 'tricky')}>🧠 Tricky words {done[`${s.pack}-tricky`] ? '⭐'.repeat(done[`${s.pack}-tricky`]) : ''}</button>}
                <button class="btn pink wide" onClick={() => props.onOpen(s.pack!, 'check')}>🎯 Read new words {done[`${s.pack}-check`] ? '⭐'.repeat(done[`${s.pack}-check`]) : ''}</button>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Bài một âm: 1 Nghe → 2 Tô chữ → 3 Chọn âm + nói. */
export function LetterLesson(p: { child: Child; d: Awaited<ReturnType<typeof loadPhonics>>; letter: PLetter; onExit: () => void; onFinished?: () => void }) {
  const { lesson, resolve } = p.d;
  const L = p.letter;
  const lid = `${lesson.id}-${L.l}`;
  const [step, setStep] = useState(0);
  const t0 = useRef(Date.now());
  useEffect(() => { if (step === 0) play(resolve, `s-${L.l}`); if (step === 1) play(resolve, 'cue-trace'); }, [step]);
  const others = lesson.letters.filter((x) => x.l !== L.l);
  // 3 câu hỏi khác nhau: âm của chữ này, một âm khác, rồi lại chữ này (bé phải nghe thật, không bấm lặp)
  const asks = [L, shuffle(others)[0], L];
  const acts: Activity[] = [
    ...asks.map((q, i) => {
      const opts = shuffle([q, ...shuffle(lesson.letters.filter((x) => x.l !== q.l)).slice(0, 2)]);
      const big = i === 2; // câu cuối: chọn chữ HOA
      return { id: `pick-${i}`, type: 'listen' as const, prompt: big ? 'Which big letter?' : 'Which sound?', promptVi: big ? 'Nghe âm, chọn chữ HOA đúng.' : 'Nghe âm, chọn chữ đúng.', audio: `audio/s-${q.l}.mp3`, choices: opts.map((x) => ({ text: big ? cap(x.l) : x.l })), answer: opts.indexOf(q) };
    }),
    { id: 'say', type: 'speak', prompt: 'Say it!', promptVi: 'Nói theo.', img: L.emoji, audio: `audio/w-${L.word}.mp3`, say: L.word },
  ];
  if (step === 0)
    return (
      <div class="ph">
        <div class="play-top"><button class="xbtn" onClick={p.onExit}>←</button><div class="pbar"><i style={{ width: '25%' }} /></div></div>
        <div class="big" onClick={() => play(resolve, `s-${L.l}`)}>{cap(L.l)} {L.l}</div>
        <div class="pic" onClick={() => play(resolve, `w-${L.word}`)}>{L.emoji}</div>
        <div class="cap" onClick={() => play(resolve, `w-${L.word}`)}>{L.word} <Vi t={L.vi} /></div>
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
    <Runner activities={acts} level={levelFor(p.child)} showText resolve={resolve} guide="pu" onExit={p.onExit}
      onFinish={async (r) => {
        await saveStep(p.child.id, lid, 'B', 'sound', r.score);
        await finishLesson({ childId: p.child.id, lessonId: lid, strand: 'B', stars: r.stars, score: r.score, results: r.results, minutes: Math.max(1, Math.round((Date.now() - t0.current) / 60000)) });
        p.onFinished?.();
        p.onExit();
      }} />
  );
}

/** Ghép âm: chạm từng âm rồi bấm Blend → nghe cả từ; sau đó nghe từ chọn hình. */
export function BlendLesson(p: { child: Child; d: Awaited<ReturnType<typeof loadPhonics>>; onExit: () => void; onFinished?: () => void }) {
  const { lesson, resolve } = p.d;
  const words = lesson.blends.filter((b) => b.real);
  const [i, setI] = useState(0);
  const [lit, setLit] = useState(-1);
  const [merged, setMerged] = useState(false);
  const [quiz, setQuiz] = useState(false);
  const t0 = useRef(Date.now());
  const b = words[i];
  const blend = async () => {
    // đọc LIỀN một hơi (file b-<từ>.mp3 đã ghép sẵn), chữ sáng lần lượt theo mốc thời gian, rồi mới đọc cả từ
    const ends = b.t ?? [];
    const timers = ends.map((_, k) => setTimeout(() => setLit(k), k === 0 ? 0 : ends[k - 1] * 1000));
    await play(resolve, `b-${b.w}`);
    timers.forEach(clearTimeout);
    setLit(-1); setMerged(true); await wait(150); await play(resolve, `w-${b.w}`);
  };
  useEffect(() => { setMerged(false); setLit(-1); }, [i, quiz]);
  if (!quiz)
    return (
      <div class="ph">
        <div class="play-top"><button class="xbtn" onClick={p.onExit}>←</button><div class="pbar"><i style={{ width: `${(i / (words.length + 1)) * 100}%` }} /></div></div>
        <div class="pic">{b.emoji}</div>
        <div class={'tiles' + (merged ? ' merged' : '')}>
          {(b.g ?? [...b.w]).map((c, k) => <button key={k} class={'tile' + (lit === k ? ' lit' : '')} onClick={() => play(resolve, `s-${c}`)}>{c}</button>)}
        </div>
        <div class="cap">{merged ? <>{b.w} <Vi t={b.vi} /></> : '…'}</div>
        <button class="btn star wide" onClick={blend}>🧩 Blend!</button>
        <button class="btn lime wide" disabled={!merged} onClick={() => (i + 1 < words.length ? setI(i + 1) : setQuiz(true))}>Next ➜</button>
      </div>
    );
  const acts: Activity[] = shuffle(words).slice(0, 5).map((w, k) => {
    const opts = shuffle([w, ...shuffle(words.filter((x) => x.w !== w.w)).slice(0, 1)]);
    return { id: `bl-${k}`, type: 'listen' as const, prompt: 'Which word?', promptVi: 'Nghe từ, chọn hình đúng.', audio: `audio/w-${w.w}.mp3`, choices: opts.map((o) => ({ img: o.emoji })), answer: opts.indexOf(w) };
  });
  return (
    <Runner activities={acts} level={levelFor(p.child)} showText resolve={resolve} guide="sam" onExit={p.onExit}
      onFinish={async (r) => {
        await saveStep(p.child.id, `${lesson.id}-blend`, 'B', 'blend', r.score);
        await finishLesson({ childId: p.child.id, lessonId: `${lesson.id}-blend`, strand: 'B', stars: r.stars, score: r.score, results: r.results, minutes: Math.max(1, Math.round((Date.now() - t0.current) / 60000)) });
        p.onFinished?.();
        p.onExit();
      }} />
  );
}

/** Kiểm tra cuối chặng: bé tự ĐỌC chữ viết sẵn (từ vô nghĩa) rồi chọn đúng tiếng đọc trong hai tiếng; kết quả ghi vào Sổ liên lạc. */
/** Từ khó học thuộc: nhìn cả từ, nghe từ và câu mẫu, rồi nghe chọn từ (không ghép âm). */
export function TrickyLesson(p: { child: Child; d: Awaited<ReturnType<typeof loadPhonics>>; onExit: () => void; onFinished?: () => void }) {
  const { lesson, resolve } = p.d;
  const words = lesson.tricky ?? [];
  const [i, setI] = useState(0);
  const [quiz, setQuiz] = useState(false);
  const t0 = useRef(Date.now());
  const w = words[i];
  if (!quiz && w)
    return (
      <div class="ph">
        <div class="play-top"><button class="xbtn" onClick={p.onExit}>←</button><div class="pbar"><i style={{ width: `${(i / (words.length + 1)) * 100}%` }} /></div></div>
        <div class="big" style={{ fontSize: '96px' }}>{w.w}</div>
        <div class="cap"><Vi t={w.vi} bare /></div>
        <div class="tip">{isOn('enUI') ? '🧠 Tricky words: look and remember!' : '🧠 Từ khó: không đánh vần từng chữ, nhìn và nhớ cả từ nhé!'}</div>
        <button class="btn star wide" onClick={() => play(resolve, `w-${w.w}`)}>🔊 {w.w}</button>
        <button class="btn lime wide" onClick={() => play(resolve, `t-${w.w}`)}>🔊 {w.s}</button>
        <button class="btn pink wide" onClick={() => (i + 1 < words.length ? setI(i + 1) : setQuiz(true))}>Next ➜</button>
      </div>
    );
  const acts: Activity[] = shuffle([...words, ...words]).slice(0, Math.max(4, words.length)).map((q, k) => {
    const opts = shuffle([q, ...shuffle(words.filter((x) => x.w !== q.w)).slice(0, 1)]);
    return { id: `tr-${k}`, type: 'listen' as const, prompt: 'Which word?', promptVi: 'Nghe từ, chọn từ đúng.', audio: `audio/w-${q.w}.mp3`, choices: opts.map((o) => ({ text: o.w })), answer: opts.indexOf(q) };
  });
  return (
    <Runner activities={acts} level={levelFor(p.child)} showText resolve={resolve} guide="sam" onExit={p.onExit}
      onFinish={async (r) => {
        await saveStep(p.child.id, `${lesson.id}-tricky`, 'B', 'tricky', r.score);
        await finishLesson({ childId: p.child.id, lessonId: `${lesson.id}-tricky`, strand: 'B', stars: r.stars, score: r.score, results: r.results, minutes: Math.max(1, Math.round((Date.now() - t0.current) / 60000)) });
        p.onFinished?.();
        p.onExit();
      }} />
  );
}

export function CheckLesson(p: { child: Child; d: Awaited<ReturnType<typeof loadPhonics>>; onExit: () => void; onFinished?: () => void }) {
  const { lesson, resolve } = p.d;
  const qs = useRef(shuffle(lesson.nonsense).slice(0, 5)).current;
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<'read' | 'listen'>('read'); // bé tự đọc trước, rồi mới nghe để tự kiểm
  const [heard, setHeard] = useState(false);
  const [end, setEnd] = useState<{ score: number; stars: 1 | 2 | 3 } | null>(null);
  const tries = useRef(0);
  const results = useRef<ActivityResult[]>([]);
  const t0 = useRef(Date.now());
  const q = qs[i];
  useEffect(() => { tries.current = 0; setPhase('read'); setHeard(false); }, [i]);
  if (end)
    return (
      <div class="ph">
        <div class="cap">{'⭐'.repeat(end.stars)}</div>
        <button class="btn lime wide" onClick={() => { p.onFinished?.(); p.onExit(); }}>Continue ➜</button>
      </div>
    );
  const next = async (firstTry: boolean) => {
    results.current.push({ id: `ns-${i}`, type: 'listen', firstTry, tries: tries.current + 1 });
    Audio.sfx('sao');
    await wait(500);
    if (i + 1 < qs.length) return setI(i + 1);
    const sc = results.current.reduce((a, r) => a + (r.firstTry ? 1 : r.tries <= 2 ? 0.6 : 0.3), 0) / results.current.length;
    const stars = (sc >= 0.9 ? 3 : sc >= 0.6 ? 2 : 1) as 1 | 2 | 3;
    await saveStep(p.child.id, `${lesson.id}-check`, 'B', 'check', sc);
    if (passedCheck(stars)) { // đạt 2 sao ở đâu cũng tính là qua chặng (khởi động hằng ngày đi tiếp chặng sau)
      const st = await getPhState(p.child.id);
      if (lesson.stage <= st.passed + 1 && st.passed < lesson.stage) { st.passed = lesson.stage; await savePhState(st); }
    }
    await finishLesson({ childId: p.child.id, lessonId: `${lesson.id}-check`, strand: 'B', stars, score: sc, results: results.current, minutes: Math.max(1, Math.round((Date.now() - t0.current) / 60000)) });
    setEnd({ score: sc, stars });
  };
  const again = () => { tries.current++; if (tries.current >= 3) return next(false); setHeard(false); setPhase('read'); }; // đọc lại tối đa 2 lần, rồi qua từ sau
  const listen = async () => { await play(resolve, `w-${q.w}`); setHeard(true); };
  return (
    <div class="ph">
      <div class="play-top"><button class="xbtn" onClick={p.onExit}>←</button><div class="pbar"><i style={{ width: `${(i / qs.length) * 100}%` }} /></div></div>
      {phase === 'read' ? (
        <>
          <div class="tip">1 · Read the word. Say it out loud!{!isOn('enUI') && <><br /><small>Con tự đọc to nhé. Chạm từng chữ để nghe âm nếu cần.</small></>}</div>
          <div class="big" style={{ fontSize: '96px' }}>{q.w}</div>
          <div class="tiles">{(q.g ?? [...q.w]).map((c, k) => <button key={k} class="tile" onClick={() => play(resolve, `s-${c}`)}>{c}</button>)}</div>
          <button class="btn lime wide" onClick={() => setPhase('listen')}>✅ I read it! ➜</button>
        </>
      ) : (
        <>
          <div class="tip">2 · Listen. Did you say it like this?{!isOn('enUI') && <><br /><small>Nghe đáp án, rồi con tự chấm.</small></>}</div>
          <div class="big" style={{ fontSize: '96px' }}>{q.w}</div>
          <button class="btn star wide" onClick={listen}>🔊 Listen</button>
          {heard && <button class="btn lime wide" onClick={() => next(tries.current === 0)}>👍 Yes, I did!</button>}
          {heard && <button class="btn pink wide" onClick={again}>🔁 Not yet, again</button>}
        </>
      )}
    </div>
  );
}

export function PhonicsLesson(props: { child: Child; packId: string; what: string; onExit: () => void }) {
  const [d, setD] = useState<Awaited<ReturnType<typeof loadPhonics>> | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { loadPhonics(props.packId).then(setD, (e) => setErr(e.message)); return () => Audio.stopClip(); }, [props.packId]);
  if (err) return <div class="ph"><p>{err}</p><button class="btn" onClick={props.onExit}>←</button></div>;
  if (!d) return <div class="ph"><p>…</p></div>;
  if (props.what === 'blend') return <BlendLesson child={props.child} d={d} onExit={props.onExit} />;
  if (props.what === 'tricky') return <TrickyLesson child={props.child} d={d} onExit={props.onExit} />;
  if (props.what === 'check') return <CheckLesson child={props.child} d={d} onExit={props.onExit} />;
  const L = d.lesson.letters.find((x) => x.l === props.what);
  if (!L) return <div class="ph"><p>?</p><button class="btn" onClick={props.onExit}>←</button></div>;
  return <LetterLesson child={props.child} d={d} letter={L} onExit={props.onExit} />;
}
