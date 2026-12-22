/** Giao diện Mầm non (M9): Làng Mầm Non, bài 4 bước nghe – nhại – vận động – chơi, thư viện nghe phát liên tục. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { setTutorStep } from '../m18-tutor';
import { PhonicsStep } from '../m19-phonics';
import * as Audio from '../m02-audio';
import { listPacks, readJson, fileUrl, type PackInfo } from '../m04-packs';
import { Runner, finishLesson, saveStep, getProgress, summarize, type ActivityResult } from '../m06-games';
import type { Child } from '../m07-profiles';
import { TOPICS, STEP_ICON, type KLesson, type KStep, type Track, type Tpr } from './data';
import '../../ui/kit.css';
import '../../ui/play.css';
import '../../ui/map.css';

const base = import.meta.env.BASE_URL;

/** Nạp gói của một chủ đề. */
export async function loadTopic(packId: string): Promise<{ pack: PackInfo; lesson: KLesson; tracks: Track[] }> {
  const pack = (await listPacks()).find((p) => p.id === packId);
  if (!pack) throw new Error('Chưa có gói ' + packId);
  const [lesson, tracks] = await Promise.all([readJson<KLesson>(pack, 'lesson.json'), readJson<Track[]>(pack, 'listening.json')]);
  // Phonics là phần bắt buộc: mọi chủ đề Mầm non có thêm bước "Chữ & âm" cuối bài
  if (!lesson.steps.some((x) => x.kind === 'phonics')) lesson.steps = [...lesson.steps, { kind: 'phonics', title: 'Letters', vi: 'Chữ & âm', activities: [] }];
  return { pack, lesson, tracks };
}

/** Lời gọi cho bé chưa biết đọc (tên chủ đề, tên bước); thiếu file thì im lặng. */
let packList: Promise<PackInfo[]> | null = null;
export async function cue(packId: string, name: string): Promise<void> {
  try {
    const pack = (await (packList ??= listPacks())).find((p) => p.id === packId);
    if (pack) await Audio.playClip(fileUrl(pack, `audio/${name}.mp3`));
  } catch { /* chưa có giọng đọc */ }
}

function useTopic(packId: string) {
  const [d, setD] = useState<Awaited<ReturnType<typeof loadTopic>> | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { loadTopic(packId).then(setD, (e) => setErr(e.message)); }, [packId]);
  return { d, err };
}

function Top(props: { title: string; onBack: () => void; right?: any }) {
  return (
    <div class="play-top">
      <button class="xbtn" aria-label="Quay lại" onClick={props.onBack}>←</button>
      <h2 style={{ flex: 1, fontSize: '26px', color: 'var(--glow-ink)' }}>{props.title}</h2>
      {props.right}
    </div>
  );
}

/** Làng Mầm Non: chọn chủ đề, rồi chọn Chơi hoặc Nghe. */
export function KinderVillage(props: { child: Child; onBack: () => void; onOpen: (packId: string, mode: 'play' | 'listen') => void }) {
  const [pick, setPick] = useState<(typeof TOPICS)[number] | null>(null);
  const [done, setDone] = useState<Record<string, number>>({});
  useEffect(() => {
    Promise.all(TOPICS.filter((t) => t.pack).map(async (t) => [t.pack!, (await getProgress(props.child.id, t.pack!))?.stars ?? 0] as const)).then((x) => setDone(Object.fromEntries(x)));
  }, [props.child.id]);
  return (
    <div class="play">
      <Top title="🏡 Kinder Village" onBack={props.onBack} />
      <div class="topics">
        {TOPICS.map((t) => (
          <button class={`topic ${t.pack ? 'on' : 'soon'}`} onClick={() => { setPick(t); t.pack ? cue(t.pack, 'title') : Audio.sfx('cham'); }}>
            <span class="e">{t.emoji}</span>{t.en}
            {t.pack && done[t.pack] > 0 && <span class="st">{'⭐'.repeat(done[t.pack])}</span>}
          </button>
        ))}
      </div>
      {pick && (
        <div class="sheet" onClick={() => setPick(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '80px' }}>{pick.emoji}</div>
            <h2 style={{ fontSize: '32px' }}>{pick.en}</h2>
            {pick.pack ? (
              <div class="row" style={{ justifyContent: 'center' }}>
                <button class="btn lime" style={{ fontSize: '24px', padding: '18px 26px' }} onClick={() => props.onOpen(pick.pack!, 'play')}>▶ Play</button>
                <button class="btn pink" style={{ fontSize: '24px', padding: '18px 26px' }} onClick={() => props.onOpen(pick.pack!, 'listen')}>🎧 Listen</button>
              </div>
            ) : (
              <p>Coming soon! 🌱</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Vận động theo lệnh (TPR): hình to chuyển động + lời đọc, con làm theo rồi bấm Done. */
export function TprView(props: { items: Tpr[]; resolve: (m: string) => string; onDone: () => void; onExit?: () => void }) {
  useEffect(() => () => Audio.stopClip(), []); // rời bước/màn hình: ngắt tiếng đang đọc
  const [i, setI] = useState(0);
  const t = props.items[i];
  useEffect(() => { if (t?.audio) Audio.playClip(props.resolve(t.audio)); }, [i]);
  if (!t) return null;
  return (
    <div class="play">
      <div class="play-top">
        {props.onExit && <button class="xbtn" aria-label="Thoát" onClick={props.onExit}>✕</button>}
        <div class="pbar"><i style={{ width: `${(i / props.items.length) * 100}%` }} /></div>
      </div>
      <div class="tpr glass">
        <span class={`big mv-${t.move}`}>{t.emoji}</span>
        <h2>{t.text}</h2>
        <div class="row" style={{ justifyContent: 'center' }}>
          <button class="btn" onClick={() => t.audio && Audio.playClip(props.resolve(t.audio))}>🔁 Again</button>
          <button class="btn lime" onClick={() => { Audio.sfx('sao'); i + 1 < props.items.length ? setI(i + 1) : props.onDone(); }}>✓ Done!</button>
        </div>
      </div>
    </div>
  );
}

/** Một bài chủ đề Mầm non: chọn bước (đã xong có dấu xanh), chạy bước, cuối bài có gợi ý cho bố mẹ. */
export function KinderLesson(props: { child: Child; packId: string; onExit: () => void }) {
  const { d, err } = useTopic(props.packId);
  const [step, setStep] = useState<number | null>(null);
  const [done, setDone] = useState<Record<string, number>>({});
  const [end, setEnd] = useState<{ stars: number } | null>(null);
  const results = useRef<ActivityResult[]>([]);
  const t0 = useRef(Date.now());
  const want = useRef<number | null>(null); // bước sắp vào, trong lúc Pu đọc tên bước
  const [ready, setReady] = useState(false);
  const autoStart = useRef<(() => void) | null>(null);
  const gone = useRef(false);
  useEffect(() => () => { gone.current = true; }, []);
  useEffect(() => { getProgress(props.child.id, props.packId).then((p) => { if (p) setDone(p.steps); setReady(true); }); }, [props.packId]);
  // Vừa mở bài: tự vào bước đang dở, bé khỏi bấm ▶ thêm lần nữa. Thoát ra thì vẫn thấy danh sách bước.
  useEffect(() => { if (d && ready) autoStart.current?.(); }, [d, ready]);
  if (err) return <div class="play"><Top title="Oops" onBack={props.onExit} /><p class="msg">Chưa tải được bài: {err}</p></div>;
  if (!d) return <div class="play"><p class="muted" style={{ textAlign: 'center' }}>Loading… 🐾</p></div>;
  const L = d.lesson;
  const resolve = (m: string) => fileUrl(d.pack, m);
  const finishStep = async (s: KStep, score: number) => {
    const nd = { ...done, [s.kind]: score };
    setDone(nd);
    setStep(null);
    await saveStep(props.child.id, L.id, 'A', s.kind, score);
    if (L.steps.every((x) => nd[x.kind] != null)) {
      const { stars, score: total } = summarize(results.current);
      await finishLesson({ childId: props.child.id, lessonId: L.id, strand: 'A', stars, score: total, results: results.current, minutes: Math.round((Date.now() - t0.current) / 60000) });
      setEnd({ stars });
      setTimeout(() => cue(props.packId, 'done'), 700);
    }
  };

  if (end)
    return (
      <div class="play">
        <div class="done-scr glass" style={{ borderRadius: '28px' }}>
          <img class="mascot" src={`${base}img/pu.svg`} alt="" />
          <h2 style={{ fontSize: '34px', color: 'var(--glow-ink)' }}>Super! {L.emoji}</h2>
          <div class="stars">{[1, 2, 3].map((k) => <i class={k <= end.stars ? '' : 'off'} style={{ animationDelay: `${k * 0.2}s` }}>⭐</i>)}</div>
        </div>
        <div class="tip">
          <h3>👨‍👩‍👧 Bố mẹ chơi cùng con</h3>
          <p>{L.parentTip}</p>
        </div>
        <button class="btn lime wide" onClick={props.onExit}>Back to village ➜</button>
      </div>
    );

  if (step != null) {
    const s = L.steps[step];
    setTutorStep(s.kind);
    if (s.kind === 'move') return <TprView items={s.tpr} resolve={resolve} onDone={() => finishStep(s, 1)} onExit={() => setStep(null)} />;
    if (s.kind === 'phonics') return <PhonicsStep child={props.child} onExit={() => setStep(null)} onFinish={(r, score) => { results.current.push(...r); finishStep(s, score); }} />;
    return (
      <Runner activities={s.activities} level="kinder" resolve={resolve} guide={s.kind === 'play' ? 'sam' : 'pu'} onExit={() => setStep(null)}
        onFinish={(r) => { results.current.push(...r.results); finishStep(s, r.score); }} />
    );
  }

  const next = L.steps.findIndex((s) => done[s.kind] == null);
  // Pu đọc tên bước ("Let's listen!") rồi mới vào bước, để lời gọi không bị lời bài đầu tiên cắt ngang.
  const go = async (i: number) => {
    const busy = want.current != null;
    want.current = i; // bé bấm bước khác khi app đang tự vào: theo bước bé chọn
    if (busy) return;
    await Promise.race([cue(props.packId, 'step-' + L.steps[i].kind), new Promise((r) => setTimeout(r, 1300))]); // tiếng lời gọi dứt ở ~1,1–1,45s, phần sau là im lặng
    const w = want.current;
    want.current = null;
    if (!gone.current) setStep(w);
  };
  autoStart.current = next >= 0 ? () => void go(next) : null;
  return (
    <div class="play">
      <Top title={`${L.emoji} ${L.title}`} onBack={props.onExit} />
      <div style={{ textAlign: 'center' }}><img class="mascot" src={`${base}img/pu.svg`} alt="" /></div>
      <div class="steps4">
        {L.steps.map((s, i) => (
          <button class={`step4 ${done[s.kind] != null ? 'done' : ''} ${i === next ? 'next' : ''}`} onClick={() => go(i)}>
            <span class="e">{STEP_ICON[s.kind]}</span>{s.title}{done[s.kind] != null && ' ✓'}
          </button>
        ))}
      </div>
      {next >= 0 && <button class="btn lime wide" style={{ fontSize: '24px' }} onClick={() => go(next)}>▶ {L.steps[next].title}</button>}
      {next < 0 && <button class="btn star wide" onClick={() => { results.current = []; t0.current = Date.now(); setDone({}); }}>🔁 Play again</button>}
    </div>
  );
}

/** Thư viện nghe của chủ đề: phát liên tục, tắt màn hình vẫn phát (M2). */
export function KinderListen(props: { child: Child; packId: string; onExit: () => void }) {
  const { d, err } = useTopic(props.packId);
  const [s, setS] = useState(Audio.getState());
  useEffect(() => Audio.onState(setS), []);
  useEffect(() => { Audio.setListener(props.child.id); }, [props.child.id]);
  if (err) return <div class="play"><Top title="Oops" onBack={props.onExit} /><p class="msg">Chưa tải được bài: {err}</p></div>;
  if (!d) return <div class="play"><p class="muted" style={{ textAlign: 'center' }}>Loading… 🎧</p></div>;
  const tracks: Audio.Track[] = d.tracks.map((t) => ({ id: t.id, title: t.title, src: fileUrl(d.pack, t.audio), artist: `VietKids English · ${d.lesson.title}`, artwork: `${base}img/pu.svg` }));
  const mine = s.queue.length && s.queue[0]?.src === tracks[0]?.src;
  const start = (i: number) => { Audio.setRepeat('all'); Audio.setQueue(tracks, i); };
  return (
    <div class="play">
      <Top title={`🎧 ${d.lesson.title}`} onBack={props.onExit} />
      <div class="nowplay glass">
        <span class={`art ${s.playing && mine ? 'on' : ''}`}>{d.lesson.emoji}</span>
        <h2>{mine ? s.track?.title : 'Tap ▶ to listen'}</h2>
        <div class="ctrls" style={{ justifyContent: 'center' }}>
          <button class="btn ghost round" aria-label="Bài trước" onClick={() => Audio.prev()}>⏮</button>
          <button class="btn round big" aria-label="Phát/Dừng" onClick={() => (mine ? Audio.toggle() : start(0))}>{s.playing && mine ? '⏸' : '▶'}</button>
          <button class="btn ghost round" aria-label="Bài sau" onClick={() => Audio.next()}>⏭</button>
        </div>
      </div>
      <ul class="tracks" style={{ listStyle: 'none', padding: 0 }}>
        {d.tracks.map((t, i) => (
          <li class={mine && s.index === i ? 'on' : ''}><button class="choice" onClick={() => start(i)}><span class="ic">{mine && s.index === i && s.playing ? '🔊' : '🎵'}</span><span><b>{t.title}</b><small>{t.titleVi}</small></span></button></li>
        ))}
      </ul>
      <p class="note" style={{ textAlign: 'center' }}>Bố mẹ: tắt màn hình nhạc vẫn phát. Trên iPhone, nếu mở từ màn hình chính bị tắt tiếng khi khóa máy, hãy mở bằng Safari.</p>
    </div>
  );
}
