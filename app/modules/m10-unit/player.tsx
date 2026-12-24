/** Trình chạy bài 7 bước (M10): bảng bước, từng bước (hát nói, hội thoại + nhập vai, đoạn đề, hoạt động M6), phiếu kết quả. */
import { Reward } from '../m19-cheer/fx';
import { currentChildId } from '../m07-profiles';
import { useEffect, useRef, useState } from 'preact/hooks';
import * as Audio from '../m02-audio';
import { chantLineAt } from './player-util';
import { RoundsStep, hasRounds } from './rounds';
import { ChantPics, MindMapView, Img, chantImages, sayAlong } from './lively';
import { PhonicsStep, SoundWordView, SOUND_WORDS } from '../m19-phonics';
import { isOn } from '../../core/flags';
import { listPacks, readJson, fileUrl, type PackInfo, prefetch, status } from '../m04-packs';
import { Runner, finishLesson, saveStep, getProgress, summarize, graded, type ActivityResult, type Media } from '../m06-games';
import type { Child } from '../m07-profiles';
import { levelOf, showTextOf, PRAISE, weakSteps, unitStars, redoSteps, rolePlay, type Lesson7, type Step, type Line } from './types';
import '../../ui/kit.css';
import '../../ui/play.css';
import '../../ui/map.css';

const base = import.meta.env.BASE_URL;
import { TUTOR_URL, tutorLink, setTutorStep } from '../m18-tutor';
/** Trang gia sư AI "Thầy Mía" trên claude.ai (M18). */
export const AI_TUTOR_URL = TUTOR_URL;

export async function loadLesson(packId: string): Promise<{ pack: PackInfo; lesson: Lesson7 }> {
  const pack = (await listPacks()).find((p) => p.id === packId);
  if (!pack) throw new Error('Chưa có gói ' + packId);
  // Mất mạng mà bài mới tải dở thì không mở (thiếu hình, tiếng).
  if (isOn('autoSave') && !navigator.onLine && (await status(pack)) === 'none') throw new Error('Chưa tải ' + packId);
  const lesson = await readJson<Lesson7>(pack, 'lesson.json');
  // Lớp 1–2: bước âm của Unit thành bước "Chữ & âm" dùng bộ phonics chung (xem StepRun)
  if (lesson.strand === 'B' && (lesson.grade === 'g1' || lesson.grade === 'g2'))
    lesson.steps = lesson.steps.map((x) => (x.kind === 'phonics' ? { ...x, title: 'Letters & Sounds', vi: 'Chữ & âm', note: `${x.note ?? ''} Sau đó ôn các âm bé đã học (âm hay sai quay lại thường xuyên).`.trim() } : x));
  // Trò Tìm hình đang thử: tắt cờ thì bỏ khỏi bài.
  if (!isOn('grammar')) lesson.steps = lesson.steps.filter((x) => x.kind !== 'grammar');
  if (!isOn('step8')) lesson.steps = lesson.steps.map((x) => (x.activities?.some((a) => a.type === 'find') ? { ...x, activities: x.activities.filter((a) => a.type !== 'find') } : x));
  return { pack, lesson };
}

/** Tải sẵn: âm chữ (lớp 1–2, tải trước để bài đã đánh dấu là đủ), bài đang mở, lời khen, rồi một Unit kế tiếp. */
async function saveForOffline(id: string) {
  const u = /^(g[1-5])-u(\d+)-/.exec(id);
  const next = u && (await listPacks()).find((x) => x.id.startsWith(`${u[1]}-u${+u[2] + 1}-`));
  const sounds = /^g[12]-/.test(id) ? ['ph-1', 'ph-2', 'ph-3', 'ph-4', 'ph-5'] : [];
  await prefetch([...sounds, id, 'ui-praise', ...(next ? [next.id] : [])]);
}

export { chantLineAt };

function ChantView(p: { chant: NonNullable<Step['chant']>; words?: Lesson7['words']; resolve: (m: Media) => string; onDone: () => void; onExit: () => void }) {
  const [on, setOn] = useState(false);
  const [cur, setCur] = useState(-1);
  const run = useRef(0);
  const play = async () => { const id = ++run.current; setOn(true); try { await Audio.playClip(p.resolve(p.chant.audio)); } catch {} if (run.current === id) { setOn(false); setCur(-1); } };
  useEffect(() => { play(); }, []);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => { const { t, d } = Audio.clipProgress(); setCur(chantLineAt(p.chant.lines, t, d)); }, 150);
    return () => clearInterval(id);
  }, [on]);
  return (
    <div class="play">
      <div class="play-top"><button class="xbtn" aria-label="Thoát" onClick={p.onExit}>✕</button><span class="muted">{isOn('enUI') ? 'Listen and say!' : 'Nghe, rồi đọc theo từng dòng nhé!'}</span></div>
      <div class="glass" style={{ padding: '20px', borderRadius: '28px', textAlign: 'center' }}>
        <ChantPics lines={p.chant.lines} imgs={chantImages(p.chant, p.words)} cur={cur} resolve={p.resolve} />
        {p.chant.lines.map((l, i) => <p class={`chant-line${i === cur ? ' now' : ''}`}>{l}</p>)}
      </div>
      <div class="row" style={{ justifyContent: 'center' }}>
        <button class="btn" onClick={play}>🔁 Again</button>
        <button class="btn lime" onClick={() => { run.current++; Audio.stopClip(); Audio.sfx('sao'); p.onDone(); }}>Next ➜</button>
      </div>
    </div>
  );
}

function DialogueView(p: { lines: Line[]; scene?: Step['scene']; resolve: (m: Media) => string; onRole: (r: 'pu' | 'sam') => void; onExit: () => void }) {
  const [n, setN] = useState(1);
  // Màn tiếng Anh: nghĩa tiếng Việt ẩn, chạm câu mới hiện (-1 là câu mở cảnh)
  const en = isOn('enUI');
  const [seen, setSeen] = useState<number[]>([]);
  const see = (i: number) => setSeen((x) => (x.includes(i) ? x.filter((k) => k !== i) : [...x, i]));
  const box = useRef<HTMLDivElement>(null);
  const hear = (l: Line) => l.audio && Audio.playClip(p.resolve(l.audio)).catch(() => {});
  useEffect(() => { if (p.scene?.audio && n === 1) Audio.playClip(p.resolve(p.scene.audio)).then(() => { hear(p.lines[0]); }).catch(() => { hear(p.lines[0]); }); else hear(p.lines[n - 1]); box.current?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [n]);
  return (
    <div class="play">
      <div class="play-top"><button class="xbtn" aria-label="Thoát" onClick={p.onExit}>✕</button><span class="muted">{en ? 'Tap a line to hear it.' : 'Chạm câu để nghe lại · nghĩa tiếng Việt ở dưới'}</span></div>
      {p.scene && (
        <div class="scene" onClick={() => { see(-1); p.scene!.audio && Audio.playClip(p.resolve(p.scene!.audio)).catch(() => {}); }}>
          {p.scene.img && <span class="scene-i"><Img m={p.scene.img} resolve={p.resolve} /></span>}
          <div><b>{p.scene.text}</b>{p.scene.vi && (!en || seen.includes(-1)) && <small>{p.scene.vi}</small>}</div>
        </div>
      )}
      <div class="chat" ref={box}>
        {p.lines.slice(0, n).map((l, i) => (
          <div class={`bub ${l.who}`} onClick={() => { see(i); hear(l); }}>
            <img src={`${base}img/${l.who}.svg`} alt={l.who === 'pu' ? 'Pu' : 'Lucky'} />
            <div>{l.img && <span class="bub-i"><Img m={l.img} resolve={p.resolve} /></span>}<b>{l.text}</b>{l.vi && (!en || seen.includes(i)) && <small>{l.vi}</small>}</div>
          </div>
        ))}
      </div>
      {n < p.lines.length ? (
        <button class="btn wide" onClick={() => setN(n + 1)}>Next ➜</button>
      ) : (
        <>
          <p style={{ textAlign: 'center', fontWeight: 800 }}>Your turn! Who are you?</p>
          <div class="row" style={{ justifyContent: 'center' }}>
            <button class="btn" onClick={() => p.onRole('pu')}><img src={`${base}img/pu.svg`} alt="" style={{ width: '36px', verticalAlign: 'middle' }} /> Pu</button>
            <button class="btn pink" onClick={() => p.onRole('sam')}><img src={`${base}img/sam.svg`} alt="" style={{ width: '36px', verticalAlign: 'middle' }} /> Lucky</button>
          </div>
        </>
      )}
    </div>
  );
}

function StoryView(p: { story: NonNullable<Step['story']>; resolve: (m: Media) => string; onDone: () => void; onExit: () => void }) {
  const [vi, setVi] = useState(false);
  const hear = () => p.story.audio && Audio.playClip(p.resolve(p.story.audio)).catch(() => {});
  useEffect(() => { hear(); }, []);
  return (
    <div class="play">
      <div class="play-top"><button class="xbtn" aria-label="Thoát" onClick={p.onExit}>✕</button></div>
      <div class="glass" style={{ padding: '20px', borderRadius: '28px', textAlign: 'center' }}>
        {p.story.img && <div style={{ fontSize: '72px', lineHeight: 1.2 }}>{p.story.img}</div>}
        <p class="sentence" style={{ fontSize: '24px' }}>{p.story.text}</p>
        {vi && p.story.vi && <p class="muted">{p.story.vi}</p>}
      </div>
      <div class="row" style={{ justifyContent: 'center' }}>
        <button class="btn" onClick={hear}>🔊 Listen</button>
        {p.story.vi && <button class="btn ghost" onClick={() => setVi(!vi)}>{isOn('enUI') ? '🇻🇳' : '🇻🇳 Nghĩa'}</button>}
        <button class="btn lime" onClick={p.onDone}>Let's solve ➜</button>
      </div>
    </div>
  );
}

/** Bước "Chữ & âm" lớp 1–2: phần 1 âm riêng của Unit theo sách (Runner), phần 2 ôn phonics theo chặng của bé (hộp nhớ). */
function UnitSounds(p: { step: Step; child: Child; lesson: Lesson7; resolve: (m: Media) => string; onFinish: (r: ActivityResult[], score: number) => void; onExit: () => void }) {
  const sw = isOn('soundWords') ? SOUND_WORDS[p.lesson.id] : undefined; // mẫu: âm trong từ của bài (ôn các âm đã học qua từ "pan")
  const afterWord = p.step.activities?.length ? 'unit' : 'review';
  const [part, setPart] = useState<'word' | 'unit' | 'review'>(sw ? 'word' : afterWord);
  const got = useRef<{ r: ActivityResult[]; score: number } | null>(null);
  if (part === 'word') return <SoundWordView def={sw!} resolveWord={(m) => p.resolve(m)} onExit={p.onExit} onDone={() => setPart(afterWord)} />;
  if (part === 'unit')
    return (
      <Runner activities={p.step.activities!} level={levelOf(p.lesson.grade)} showText={showTextOf(p.lesson.grade)} resolve={p.resolve} title={p.step.vi} guide="pu" onExit={p.onExit}
        onFinish={(r) => { got.current = { r: r.results, score: r.score }; setPart('review'); }} />
    );
  return <PhonicsStep child={p.child} onExit={p.onExit} onFinish={(r, score) => { const g = got.current; p.onFinish([...(g?.r ?? []), ...r], g ? (g.score + (r.length ? score : g.score)) / 2 : score); }} />;
}

/** Chạy một bước: phần mở đầu (chant / hội thoại / đề) rồi các hoạt động. */
function StepRun(p: { step: Step; child: Child; lesson: Lesson7; resolve: (m: Media) => string; onFinish: (r: ActivityResult[], score: number) => void; onExit: () => void }) {
  useEffect(() => () => Audio.stopClip(), []); // rời bước/màn hình: ngắt tiếng đang đọc
  const s = p.step;
  // Lớp 1–2: bước "Chữ & âm" dùng bộ phonics chung (âm sạch, ôn theo hộp nhớ), không dùng bài âm riêng của Unit
  if (s.kind === 'phonics' && p.lesson.strand === 'B' && (p.lesson.grade === 'g1' || p.lesson.grade === 'g2')) return <UnitSounds {...p} />;
  const isMind = s.kind === 'vocab' && (p.lesson.words?.length ?? 0) >= 3;
  const [stage, setStage] = useState<'intro' | 'acts'>(s.chant || s.dialogue || s.story || isMind ? 'intro' : 'acts');
  const [extra, setExtra] = useState<any[]>([]);
  const acts = [...extra, ...(s.activities ?? [])];
  const finish = (r: ActivityResult[], score: number) => p.onFinish(r, score);
  if (stage === 'intro') {
    if (s.chant) return <ChantView chant={s.chant} words={p.lesson.words} resolve={p.resolve} onExit={p.onExit} onDone={() => { const sa = sayAlong(s.chant!.lines, 'c', 3, chantImages(s.chant!, p.lesson.words)); if (!acts.length && sa.length) setExtra(sa); acts.length || sa.length ? setStage('acts') : finish([], 1); }} />;
    if (s.dialogue) return <DialogueView lines={s.dialogue} scene={s.scene} resolve={p.resolve} onExit={p.onExit} onRole={(r) => { setExtra(rolePlay(s.dialogue!, r)); setStage('acts'); }} />;
    if (isMind && !s.chant && !s.dialogue && !s.story) return <MindMapView lesson={p.lesson} resolve={p.resolve} onExit={p.onExit} onDone={() => setStage('acts')} />;
    if (s.story) return <StoryView story={s.story} resolve={p.resolve} onExit={p.onExit} onDone={() => setStage('acts')} />;
  }
  setTutorStep(s.kind);
  // Đang thử: bước Viết gồm mọi từ của bài, chia lượt
  if (s.kind === 'writing' && isOn('writeAll') && hasRounds(p.lesson)) return <RoundsStep {...p} />;
  if (!acts.length) { finish([], 1); return null; }
  return (
    <Runner activities={acts} level={levelOf(p.lesson.grade)} showText={showTextOf(p.lesson.grade)} resolve={p.resolve} title={s.title}
      guide={p.lesson.strand === 'C' ? 'sam' : 'pu'} onExit={p.onExit} onFinish={(r) => finish(r.results, r.score)} />
  );
}

/** Phiếu kết quả: sao, lời khen, bước còn yếu, từ cần ôn, gợi ý cho bố mẹ, nút Thầy Mía. */
export function ResultCard(p: { lesson: Lesson7; stars: 1 | 2 | 3; scores: Record<string, number>; ungraded?: string[]; missed: string[]; onAgain: (k: string) => void; onExit: () => void }) {
  const praise = PRAISE[p.stars][Math.floor(Math.random() * 3)];
  const weak = (isOn('unitStars') ? redoSteps : weakSteps)(p.scores, p.lesson.steps.filter((s) => !p.ungraded?.includes(s.kind)));
  return (
    <div class="play">
      <div class="done-scr glass" style={{ borderRadius: '28px' }}>
        <img class="mascot" src={`${base}img/${p.lesson.strand === 'C' ? 'sam' : 'pu'}.svg`} alt="" />
        <h2 style={{ fontSize: '34px', color: 'var(--glow-ink)' }}>{praise}</h2>
        <div class="stars">{[1, 2, 3].map((k) => <i class={k <= p.stars ? '' : 'off'} style={{ animationDelay: `${k * 0.2}s` }}>⭐</i>)}</div>
        <Reward childId={currentChildId()} stars={p.stars} big={!isOn('unitStars') || p.stars === 3} />
      </div>
      <div class="glass" style={{ padding: '14px 16px', borderRadius: '22px' }}>
        {p.lesson.steps.map((s) => (
          <div class="srow"><span>{s.icon} {s.title}</span>{p.ungraded?.includes(s.kind) ? <small class="muted">đã luyện, chưa chấm</small> : <i class="meter"><b style={{ width: `${Math.round((p.scores[s.kind] ?? 0) * 100)}%` }} /></i>}</div>
        ))}
      </div>
      {weak.length > 0 && (
        <div class="row">
          {weak.map((s) => <button class="btn star" onClick={() => p.onAgain(s.kind)}>🔁 {s.icon} {s.title}</button>)}
        </div>
      )}
      <div class="tip">
        <h3>📒 Cho bố mẹ</h3>
        <p>
          {weak.length ? `Con cần ôn thêm: ${weak.map((s) => s.vi).join(', ')}. ` : 'Con làm tốt tất cả các phần. '}
          {p.missed.length > 0 && `Từ con nói chưa rõ (đã đưa vào Sổ từ vựng): ${p.missed.join(', ')}. `}
          {p.lesson.review}
        </p>
      </div>
      {isOn('aiTutor') && <a class="btn pink wide" href={tutorLink(p.lesson.id, null)} target="_blank" rel="noopener">{isOn('enUI') ? '🎤 Review with Teacher Mía (ask a parent)' : '🎤 Em ôn bài này cùng thầy Mía nhé (AI, bố mẹ ngồi cùng)'}</a>}
      <button class="btn lime wide" onClick={p.onExit}>Back to map ➜</button>
    </div>
  );
}

/** Hình vẽ của từng loại bước (public/img/ui); loại chưa có hình thì dùng biểu tượng trong bài. */
const STEP_ART: Record<string, string> = { warmup: 'chant', vocab: 'words', terms: 'words', patterns: 'talk', phonics: 'sounds', speak: 'speak', writing: 'writing', reading: 'reading', listening: 'listening', game: 'game', practice: 'game', problem: 'puzzle' };

/** Đường đất nối các bước: đi qua tâm từng ô (mỗi bước cao 78, tâm lệch trái/phải khớp .step7 trong play.css). */
function Road({ n }: { n: number }) {
  const pt = (i: number) => [i % 2 ? 33.9 : 18.4, i * 78 + 39];
  let d = `M${pt(0)}`;
  for (let i = 1; i < n; i++) { const [x0, y0] = pt(i - 1), [x1, y1] = pt(i); d += ` C${x0} ${y0 + 39} ${x1} ${y1 - 39} ${x1} ${y1}`; }
  return <svg viewBox={`0 0 100 ${n * 78}`} preserveAspectRatio="none" aria-hidden="true"><path d={d} stroke="#e3c583" stroke-width="22" /><path d={d} stroke="#f6e3b4" stroke-width="17" /></svg>;
}

/** Bài 7 bước: 6 bước học + phiếu kết quả. Bước xong lưu ngay; đủ bước → sao + phiếu. */
export function LessonPlayer(p: { child: Child; packId: string; onExit: () => void }) {
  const [d, setD] = useState<{ pack: PackInfo; lesson: Lesson7 } | null>(null);
  const [err, setErr] = useState('');
  const [again, setAgain] = useState(0);
  const [step, setStep] = useState<number | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [ungraded, setUngraded] = useState<string[]>([]);
  const [end, setEnd] = useState<{ stars: 1 | 2 | 3 } | null>(null);
  const results = useRef<Record<string, ActivityResult[]>>({});
  const t0 = useRef(Date.now());
  useEffect(() => {
    loadLesson(p.packId).then(async (x) => { setD(x); const pr = await getProgress(p.child.id, x.lesson.id); if (pr) { setScores(pr.steps); setUngraded(pr.ungraded ?? []); } if (isOn('autoSave')) void saveForOffline(x.pack.id); }, (e) => setErr(e.message));
  }, [p.packId, p.child.id, again]);
  if (err) return <div class="play"><div class="play-top"><button class="xbtn" aria-label="Quay lại" onClick={p.onExit}>←</button></div><p class="msg">📶 Con cần có mạng để mở bài này</p><button class="btn lime wide" onClick={() => { setErr(''); setAgain(again + 1); }}>Thử lại</button></div>;
  if (!d) return <div class="play"><p class="muted" style={{ textAlign: 'center' }}>Loading…</p></div>;
  const L = d.lesson;
  const resolve = (m: Media) => fileUrl(d.pack, m);
  const all = () => Object.values(results.current).flat();
  const missed = () => [...new Set(all().flatMap((r) => r.missedWords ?? []))];

  const marked = (un: string[]) => L.steps.filter((s) => !un.includes(s.kind));

  const done = async (s: Step, r: ActivityResult[], score: number) => {
    results.current[s.kind] = r;
    // Làm lại một bước thì giữ điểm cao nhất
    // Bước toàn câu nói khi chưa bật micro: đã luyện, chưa chấm, không tính vào sao.
    const ok = !isOn('fairSpeak') || graded(r);
    const was = ungraded.includes(s.kind);
    const first = scores[s.kind] == null;
    const ns = { ...scores, [s.kind]: !ok && !first ? scores[s.kind] : !ok ? 1 : isOn('unitStars') && !was ? Math.max(scores[s.kind] ?? 0, score) : score };
    const un = ok ? ungraded.filter((k) => k !== s.kind) : first ? [...ungraded, s.kind] : ungraded;
    setScores(ns);
    setUngraded(un);
    setStep(null);
    await saveStep(p.child.id, L.id, L.strand, s.kind, score, ok);
    if (L.steps.every((x) => ns[x.kind] != null) && Object.keys(results.current).length) {
      const { stars, score: total } = isOn('unitStars') ? unitStars(ns, marked(un)) : summarize(all());
      const saved = isOn('unitStars') ? (await getProgress(p.child.id, L.id))?.stars ?? 0 : 0;
      await finishLesson({ childId: p.child.id, lessonId: L.id, strand: L.strand, stars, score: total, results: all(), minutes: Math.max(1, Math.round((Date.now() - t0.current) / 60000)) });
      setEnd({ stars: Math.max(stars, saved) as 1 | 2 | 3 }); // sao đã có thì giữ, không trừ
    }
  };

  if (step != null) return <StepRun step={L.steps[step]} child={p.child} lesson={L} resolve={resolve} onExit={() => setStep(null)} onFinish={(r, sc) => done(L.steps[step], r, sc)} />;
  if (end) return <ResultCard lesson={L} stars={end.stars} scores={scores} ungraded={ungraded} missed={missed()} onExit={p.onExit} onAgain={(k) => { setEnd(null); setStep(L.steps.findIndex((s) => s.kind === k)); }} />;

  const next = L.steps.findIndex((s) => scores[s.kind] == null);
  const cover = d.pack.cover && resolve(d.pack.cover);
  const openResult = async () => {
    if (isOn('unitStars')) {
      const pr = await getProgress(p.child.id, L.id);
      setEnd({ stars: Math.max(unitStars(scores, marked(ungraded)).stars, Math.min(3, pr?.stars ?? 0)) as 1 | 2 | 3 });
      return;
    }
    // Bài đã xong từ lần trước (lần này chưa làm bước nào): hiện số sao đã lưu, không tự cho 3 sao.
    if (!all().length) { const pr = await getProgress(p.child.id, L.id); setEnd({ stars: (Math.min(3, Math.max(1, pr?.stars ?? 1)) as 1 | 2 | 3) }); return; }
    setEnd({ stars: summarize(all()).stars });
  };
  return (
    <div class="unit-scr">
      <div class={`hero ${cover ? '' : 'plain'}`}>
        {cover ? <img src={cover} alt="" /> : L.emoji}
        <button class="xbtn" aria-label="Quay lại" onClick={p.onExit}>←</button>
      </div>
      <div class="hero-t">
        <div><small>{L.unit ? `Unit ${L.unit}` : ''}{isOn('enUI') ? '' : `${L.unit && L.titleVi ? ': ' : ''}${L.titleVi}`}</small><h2>{L.title}</h2></div>
        <b>{L.steps.filter((s) => scores[s.kind] != null).length}/{L.steps.length}</b>
      </div>
      <div class="steps7">
        <Road n={L.steps.length + 1} />
        {L.steps.map((s, i) => (
          <button class={`step7 ${scores[s.kind] != null ? 'done' : ''} ${i === next ? 'next' : ''}`} onClick={() => { Audio.sfx('cham'); setStep(i); }}>
            <span class="c">{STEP_ART[s.kind] ? <img src={`${base}img/ui/i-${STEP_ART[s.kind]}.webp`} alt="" /> : s.icon}{scores[s.kind] != null && <i>✓</i>}</span>
            <span class="l"><b>{s.title}</b>{!isOn('enUI') && <small>{s.vi}</small>}</span>
          </button>
        ))}
        <button class={`step7 chest ${next < 0 ? 'next' : 'locked'}`} disabled={next >= 0 && !Object.keys(results.current).length}
          onClick={openResult}>
          <span class="c"><img src={`${base}img/ui/i-chest.webp`} alt="" /></span><span class="l"><b>Result</b>{!isOn('enUI') && <small>Phiếu kết quả</small>}</span>
        </button>
      </div>
      {L.patterns && (
        <div class="glass patterns">
          <small class="muted">{isOn('enUI') ? 'Key sentences' : 'Mẫu câu của bài'}</small>
          {L.patterns.map((x) => <p style={{ margin: '4px 0', fontWeight: 700 }}>{x}</p>)}
        </div>
      )}
      {next >= 0 && <div class="unit-go"><div><button class="btn lime wide" onClick={() => setStep(next)}>▶ {L.steps[next].title}</button></div></div>}
    </div>
  );
}
