/** Khởi động phonics bắt buộc mỗi buổi + bước "Chữ & âm" trong bài (Mầm non, lớp 1, lớp 2). */
import { useEffect, useRef, useState } from 'preact/hooks';
import * as Audio from '../m02-audio';
import { Runner, listProgress, shuffle, type Activity, type ActivityResult } from '../m06-games';
import type { Child } from '../m07-profiles';
import { BlendLesson, CheckLesson, LetterLesson, TrickyLesson, loadPhonics } from './ui';
import { applyResult, getPhState, nextWork, passedCheck, pickReview, priority, savePhState, split, today, usesPhonics, type PhState } from './engine';
import { STAGES, cap, type PLesson, type PTricky } from './data';
import '../../ui/kit.css';
import '../../ui/play.css';
import './phonics.css';

type D = Awaited<ReturnType<typeof loadPhonics>>;
const SEP = '|';

/** Câu ôn cho từng âm: nghe âm chọn chữ → nghe âm chọn hình → nghe từ ghép chọn hình (khi đủ âm) hoặc nói từ. */
export function reviewActivities(sounds: string[], lesson: PLesson, learned: string[]): Activity[] {
  const by = new Map(lesson.letters.map((l) => [l.l, l]));
  const blends = lesson.blends.filter((b) => (b.g ?? [...b.w]).every((c) => learned.includes(c)));
  return sounds.map((x, i): Activity => {
    const L = by.get(x)!;
    const pool = lesson.letters.filter((o) => o.l !== x && learned.includes(o.l));
    const others = shuffle(pool.length >= 2 ? pool : lesson.letters.filter((o) => o.l !== x)).slice(0, 2);
    const kind = i % 3;
    if (kind === 0) {
      const o = shuffle([L, ...others]);
      const big = i % 2 === 1; // xen câu chọn chữ HOA
      return { id: ['r', x, 'letter', i].join(SEP), type: 'listen', prompt: big ? 'Which big letter?' : 'Which sound?', promptVi: big ? 'Nghe âm, chọn chữ HOA đúng.' : 'Nghe âm, chọn chữ đúng.', audio: `${L.pk}:audio/s-${x}.mp3`, choices: o.map((q) => ({ text: big ? cap(q.l) : q.l })), answer: o.indexOf(L) };
    }
    if (kind === 1 || blends.length < 2) {
      if (kind === 2) return { id: ['r', x, 'say', i].join(SEP), type: 'speak', prompt: 'Say it!', promptVi: 'Nói theo.', img: L.emoji, audio: `${L.pk}:audio/w-${L.word}.mp3`, say: L.word };
      const o = shuffle([L, ...others]);
      return { id: ['r', x, 'pic', i].join(SEP), type: 'listen', prompt: 'Which picture?', promptVi: 'Nghe âm, chọn hình có từ bắt đầu bằng âm này.', audio: `${L.pk}:audio/s-${x}.mp3`, choices: o.map((q) => ({ img: q.emoji })), answer: o.indexOf(L) };
    }
    const w = shuffle(blends.filter((b) => b.w.includes(x)).length ? blends.filter((b) => b.w.includes(x)) : blends)[0];
    const o = shuffle([w, ...shuffle(blends.filter((b) => b.w !== w.w)).slice(0, 1)]);
    return { id: ['r', x, 'blend', i].join(SEP), type: 'listen', prompt: 'Which word?', promptVi: 'Nghe từ ghép, chọn hình đúng.', audio: `${w.pk}:audio/b-${w.w}.mp3`, choices: o.map((q) => ({ img: q.emoji })), answer: o.indexOf(w) };
  });
}

/** Ôn từ khó đã học: nghe từ chọn từ; từ hay sai / lâu chưa gặp lên trước (hộp nhớ khóa `w:<từ>`). */
export function trickyReview(c: { tricky: PTricky[]; learnedTricky: PTricky[]; st: PhState }, n: number): Activity[] {
  const pool = c.learnedTricky.map((t) => ({ t, p: priority(c.st.box['w:' + t.w]) + Math.random() * 8 })).sort((a, b) => b.p - a.p).slice(0, n).map((x) => x.t);
  return pool.map((t, i) => {
    const others = shuffle(c.tricky.filter((o) => o.w !== t.w && (c.learnedTricky.length > 2 ? c.learnedTricky.includes(o) : true))).slice(0, 1);
    const o = shuffle([t, ...others]);
    return { id: ['r', 'w:' + t.w, 'tricky', i].join(SEP), type: 'listen' as const, prompt: 'Which word?', promptVi: 'Nghe từ khó, chọn từ đúng.', audio: `${t.pk}:audio/w-${t.w}.mp3`, choices: o.map((q) => ({ text: q.w })), answer: o.indexOf(t) };
  });
}

async function load(child: Child) {
  const packs = STAGES.filter((s) => s.pack);
  const [loaded, st, prog] = await Promise.all([Promise.all(packs.map((s) => loadPhonics(s.pack!).catch(() => null))), getPhState(child.id), listProgress(child.id)]);
  const ds: Record<string, D> = {};
  for (const d of loaded) if (d) ds[d.lesson.id] = d;
  if (!ds['ph-1']) throw new Error('Chưa có gói ph-1');
  const stars = (id: string) => prog.find((p) => p.lessonId === id)?.stars ?? 0;
  // gộp mọi chặng đã có để ôn xuyên suốt; mỗi âm/từ nhớ gói của nó để phát đúng file
  const lesson: PLesson = { id: 'ph-all', stage: 0, title: 'All', titleVi: 'Tất cả', nonsense: [],
    letters: Object.values(ds).flatMap((d) => d.lesson.letters.map((l) => ({ ...l, pk: d.lesson.id }))),
    blends: Object.values(ds).flatMap((d) => d.lesson.blends.map((b) => ({ ...b, pk: d.lesson.id }))) };
  const tricky: PTricky[] = Object.values(ds).flatMap((d) => (d.lesson.tricky ?? []).map((t) => ({ ...t, pk: d.lesson.id })));
  const learnedTricky = tricky.filter((t) => stars(`${t.pk}-tricky`) > 0);
  const learned = lesson.letters.filter((l) => stars(`${l.pk}-${l.l}`) > 0).map((l) => l.l);
  const resolve = (m: string) => { const i = m.indexOf(':'); return i > 0 && ds[m.slice(0, i)] ? ds[m.slice(0, i)].resolve(m.slice(i + 1)) : ds['ph-1'].resolve(m); };
  // Bài kiểm tra cuối chặng đã đạt 2 sao ở đâu đó (vd màn Âm chữ, trước khi sửa lỗi này) thì tính là đã qua chặng
  let healed = false;
  while (ds[`ph-${st.passed + 1}`] && passedCheck(stars(`ph-${st.passed + 1}-check`))) { st.passed++; healed = true; }
  if (healed) await savePhState(st);
  const stage = st.passed + 1;
  const cur = ds[`ph-${stage}`] ?? null; // null: đã qua hết các chặng có nội dung → chỉ ôn
  return { ds, lesson, resolve, st, stars, learned, tricky, learnedTricky, stage, cur };
}

const levelOf = (c: Child) => (c.level === 'k' ? 'kinder' : 'easy') as 'kinder' | 'easy';

/** Chạy bài ôn (Runner) rồi ghi hộp nhớ. `size` câu; `focus` = âm mới học gần nhất để ôn nhiều hơn. */
function ReviewRun(p: { child: Child; ctx: Awaited<ReturnType<typeof load>>; size: number; fresh: number; onDone: (score: number) => void; onExit: () => void; title?: string }) {
  const { st, learned, lesson, resolve } = p.ctx;
  const sounds = useRef(pickReview(learned, st.box, p.size - p.fresh)).current;
  const acts = useRef([...reviewActivities(sounds, lesson, learned), ...trickyReview(p.ctx, 2)]).current;
  if (!acts.length) { setTimeout(() => p.onDone(1), 0); return null; }
  return (
    <Runner activities={acts} level={levelOf(p.child)} showText resolve={resolve} guide="pu" title={p.title} onExit={p.onExit}
      onFinish={async (r) => {
        const st2 = await getPhState(p.child.id);
        for (const x of r.results as ActivityResult[]) { const s = x.id.split(SEP)[1]; if (s) applyResult(st2.box, s, x.firstTry); }
        await savePhState(st2);
        p.onDone(r.score);
      }} />
  );
}

/** Khởi động mỗi buổi: ôn ~70% âm đã học, rồi ~30% âm mới (hoặc ghép âm / kiểm tra cuối chặng khi đã đủ âm). */
export function PhonicsWarmup(p: { child: Child; onDone: () => void; onExit: () => void }) {
  const [c, setC] = useState<Awaited<ReturnType<typeof load>> | null>(null);
  const [phase, setPhase] = useState<'intro' | 'review' | 'new'>('intro');
  const [err, setErr] = useState('');
  useEffect(() => { load(p.child).then(setC, (e) => setErr(e.message)); return () => Audio.stopClip(); }, [p.child.id]);
  // Không tải được gói phonics (mất mạng, chưa lưu máy): cho bé học tiếp, không khóa bài; khởi động lại lần sau
  useEffect(() => { if (err) p.onDone(); }, [err]);
  if (err) return null;
  if (!c) return <div class="ph"><p>…</p></div>;
  const next: ReturnType<typeof nextWork> = c.cur ? nextWork(c.cur.lesson.letters.map((l) => l.l), c.stars, c.stage, c.st.passed, !!c.cur.lesson.tricky?.length) : { kind: 'review-only' };
  const sp = split(8, next.kind !== 'review-only');
  const finishDay = async () => {
    const st = await getPhState(p.child.id);
    st.warmDay = today();
    await savePhState(st);
    p.onDone();
  };
  const afterNew = async () => {
    const prog = await listProgress(p.child.id);
    const check = prog.find((x) => x.lessonId === `ph-${c.stage}-check`)?.stars ?? 0;
    if (next.kind === 'check' && passedCheck(check)) { const st = await getPhState(p.child.id); st.passed = Math.max(st.passed, c.stage); await savePhState(st); }
    await finishDay();
  };
  const fin = useRef(false);
  const exit = () => { if (!fin.current) p.onExit(); }; // xong bài thì onFinished đã mở tiếp bài chủ đề, không quay về bản đồ nữa
  const done = () => { fin.current = true; afterNew(); };
  const startNew = () => (next.kind === 'review-only' ? finishDay() : setPhase('new'));
  if (phase === 'intro')
    return (
      <div class="ph">
        <div class="play-top"><button class="xbtn" aria-label="Về bản đồ" onClick={p.onExit}>←</button><h2>🔤 Sound warm-up</h2></div>
        <div class="pic">🐶</div>
        <div class="cap">Let's warm up our sounds!</div>
        <div class="tip">👨‍👩‍👧 Khởi động âm 10 phút mỗi buổi trước khi vào bài: ôn âm đã học, rồi học thêm một âm mới.</div>
        <button class="btn lime wide" style={{ fontSize: '24px' }} onClick={() => (c.learned.length && c.st.reviewDay !== today() ? setPhase('review') : startNew())}>▶ Start</button>
      </div>
    );
  if (phase === 'review')
    return <ReviewRun child={p.child} ctx={c} size={Math.max(sp.review, 4)} fresh={0} title="Sounds" onExit={p.onExit} onDone={async () => { const st = await getPhState(p.child.id); st.reviewDay = today(); await savePhState(st); startNew(); }} />;
  if (next.kind === 'letter') {
    const L = c.cur!.lesson.letters.find((x) => x.l === next.letter)!;
    return <LetterLesson child={p.child} d={c.cur!} letter={L} onExit={exit} onFinished={done} />;
  }
  if (next.kind === 'blend') return <BlendLesson child={p.child} d={c.cur!} onExit={exit} onFinished={done} />;
  if (next.kind === 'tricky') return <TrickyLesson child={p.child} d={c.cur!} onExit={exit} onFinished={done} />;
  if (next.kind === 'check') return <CheckLesson child={p.child} d={c.cur!} onExit={exit} onFinished={done} />;
  return null;
}

/** Bước "Chữ & âm" trong chủ đề Mầm non / Unit lớp 1–2: 4 câu ôn, ưu tiên âm hay sai. Chưa học âm nào thì mời qua khởi động. */
export function PhonicsStep(p: { child: Child; onFinish: (r: ActivityResult[], score: number) => void; onExit: () => void }) {
  const [c, setC] = useState<Awaited<ReturnType<typeof load>> | null>(null);
  const acts = useRef<Activity[] | null>(null);
  const skipped = useRef(false);
  useEffect(() => { load(p.child).then(setC, () => { if (!skipped.current) { skipped.current = true; p.onFinish([], 1); } }); return () => Audio.stopClip(); }, [p.child.id]);
  // Chưa học âm nào (hoặc gói không tải được): bước này chưa có gì để ôn, cho qua một lần, không cộng điểm
  useEffect(() => { if (c && !c.learned.length && !skipped.current) { skipped.current = true; p.onFinish([], 1); } }, [c]);
  if (!c || !c.learned.length) return <div class="ph"><p>…</p></div>;
  const { st, learned, lesson, resolve } = c;
  if (!acts.current) acts.current = [...reviewActivities(pickReview(learned, st.box, 4), lesson, learned), ...trickyReview(c, 1)];
  return (
    <Runner activities={acts.current} level={levelOf(p.child)} showText resolve={resolve} guide="pu" title="Letters & Sounds" onExit={p.onExit}
      onFinish={async (r) => {
        const st2 = await getPhState(p.child.id);
        for (const x of r.results) { const s = x.id.split(SEP)[1]; if (s) applyResult(st2.box, s, x.firstTry); }
        await savePhState(st2);
        p.onFinish(r.results, r.score);
      }} />
  );
}

/** Cổng bắt buộc: Mầm non, lớp 1, lớp 2 phải làm khởi động phonics trong ngày trước khi vào bài. */
export function PhonicsGate(p: { child: Child; onBack: () => void; children: any }) {
  const [need, setNeed] = useState<boolean | null>(null);
  useEffect(() => {
    setNeed(null); // đổi bé: không để thoáng thấy trạng thái của bé trước
    if (!usesPhonics(p.child.level)) return setNeed(false);
    getPhState(p.child.id).then((s: PhState) => setNeed(s.warmDay !== today()), () => setNeed(false));
  }, [p.child.id]);
  if (need === null) return <div class="ph"><p>…</p></div>;
  if (need) return <PhonicsWarmup child={p.child} onExit={p.onBack} onDone={() => setNeed(false)} />;
  return p.children;
}
