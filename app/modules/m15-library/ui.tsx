/** Giao diện Thư viện truyện (M15): kệ sách theo cấp độ, trình đọc truyện từng câu có giọng đọc, câu hỏi sau truyện. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import * as Audio from '../m02-audio';
import { listPacks, readJson, fileUrl, type PackInfo } from '../m04-packs';
import { Runner, finishLesson, listProgress, getProgress, type ActivityResult } from '../m06-games';
import { emit } from '../../core';
import { isOn } from '../../core/flags';
import type { Child, Grade } from '../m07-profiles';
import { addWords } from '../m12-vocab';
import { STORIES } from './stories.gen';
import { SceneView } from './scene';
import { ReadAloud } from './readaloud';
import { compactForLevel, isLong, flatten, wordAt, storyOfDay, LEVEL_EN, SERIES, SERIES_VI, type Series, type Story, type StoryMeta, type Item } from './types';
import '../../ui/kit.css';
import '../../ui/play.css';
import './library.css';

const base = import.meta.env.BASE_URL;
const LEVELS: Grade[] = ['k', 'g1', 'g2', 'g3', 'g4', 'g5'];
const levelOf = (g: Grade) => (g === 'k' ? 'kinder' : g === 'g1' || g === 'g2' ? 'easy' : 'normal') as 'kinder' | 'easy' | 'normal';

/** Truyện mẫu có nút bé đọc lại (mục 16); duyệt xong thì mở cho mọi truyện. */
const READ_ALOUD = ['lion-mouse'];

/** Nạp một truyện từ gói. */
export async function loadStory(id: string): Promise<{ pack: PackInfo; story: Story }> {
  const meta = STORIES.find((s) => s.id === id);
  const pack = (await listPacks()).find((p) => p.id === (meta?.pack ?? 'lib-' + id));
  if (!pack) throw new Error('Chưa có truyện ' + id);
  return { pack, story: await readJson<Story>(pack, 'story.json') };
}

function Top(props: { title: string; onBack: () => void; right?: any }) {
  return (
    <div class="play-top">
      <button class="xbtn" aria-label="Quay lại" onClick={props.onBack}>←</button>
      <h2 class="lib-h">{props.title}</h2>
      {props.right}
    </div>
  );
}

/** Kệ sách: chọn cấp độ, chạm bìa truyện để đọc. */
export function Library(props: { child: Child; onBack: () => void; onOpen: (id: string) => void }) {
  const [lv, setLv] = useState<Grade>(props.child.level ?? props.child.grade ?? 'k');
  const [stars, setStars] = useState<Record<string, number>>({});
  useEffect(() => {
    listProgress(props.child.id).then((ps) => setStars(Object.fromEntries(ps.filter((p) => p.lessonId.startsWith('lib-')).map((p) => [p.lessonId, p.stars]))));
  }, [props.child.id]);
  const list = STORIES.filter((s) => s.level === lv);
  const read = STORIES.filter((s) => stars[s.pack]).length;
  const myLv = props.child.level ?? props.child.grade ?? 'k';
  const today = storyOfDay(STORIES, myLv, (s) => !!stars[s.pack]);
  const order: Series[] = ['reader', 'values', 'science', 'why', 'nature', 'places', 'people', 'social', 'school', 'animal', 'fairy', 'fable', 'folk', 'vn', 'adventure'];
  const groups = order.map((g) => [g, list.filter((s) => s.series === g)] as const).filter(([, l]) => l.length);
  const open = (id: string) => { Audio.sfx('cham'); props.onOpen(id); };
  const Book = ({ s }: { s: StoryMeta }) => (
    <button class={`lib-book ${stars[s.pack] ? 'read' : ''}`} onClick={() => open(s.id)}>
      <span class="cover">{s.emoji}</span>
      <b>{s.title}</b>
      <small>{s.titleVi}</small>
      {s.step ? <span class="tag step">Step {s.step}</span> : <span class="tag">{SERIES[s.series]}</span>}
      <span class="meta">{stars[s.pack] ? '⭐'.repeat(stars[s.pack]) : `${s.pages} pages`}</span>
    </button>
  );
  return (
    <div class="play lib">
      <Top title="🌳 Story Tree" onBack={props.onBack} right={<span class="lib-count" title="Truyện đã đọc">📚 {read}/{STORIES.length}</span>} />
      {today && (
        <button class="lib-today glass" onClick={() => open(today.id)}>
          <span class="cover">{today.emoji}</span>
          <span class="txt"><small>📅 Story of the day · Truyện hôm nay</small><b>{today.title}</b><i>{today.titleVi}</i></span>
          <span class="go">▶</span>
        </button>
      )}
      <div class="lib-tabs" role="tablist">
        {LEVELS.map((g) => (
          <button role="tab" aria-selected={g === lv} class={g === lv ? 'on' : ''} onClick={() => { Audio.sfx('cham'); setLv(g); }}>
            {LEVEL_EN[g]}
            {g === myLv && <i>★</i>}
          </button>
        ))}
      </div>
      {groups.map(([g, l]) => (
        <section class="lib-group">
          <h3><span>{SERIES[g]}</span><small>{SERIES_VI[g]}</small></h3>
          <div class="shelf">{l.map((s) => <Book s={s} />)}</div>
        </section>
      ))}
      {!list.length && <p class="muted" style={{ textAlign: 'center' }}>More stories coming soon! 📚</p>}
      <p class="note" style={{ textAlign: 'center' }}>Bố mẹ: sách tập đọc, truyện nề nếp và truyện khoa học do VietKids English tự sáng tác; cổ tích, ngụ ngôn, phiêu lưu kể lại ngắn gọn từ bản kinh điển đã hết bản quyền (Aesop, Grimm, Andersen, Perrault, Jules Verne, Stevenson…). Mỗi ngày một truyện hôm nay đúng cấp của con. Chạm câu nào nghe câu đó; nút 🇻🇳 hiện nghĩa tiếng Việt.</p>
    </div>
  );
}

/** Một câu: tô sáng câu đang đọc và từng từ theo tiếng. */
function Line(p: { text: string; vi: string; who: string; active: boolean; showVi: boolean; word: number; onTap: () => void }) {
  const words = p.text.split(/\s+/).filter(Boolean);
  const ref = useRef<HTMLParagraphElement>(null);
  // Câu đang đọc luôn nằm trong màn hình (trang dài trên điện thoại nhỏ).
  useEffect(() => { if (p.active) ref.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }, [p.active]);
  return (
    <p ref={ref} class={`ln ${p.active ? 'on' : ''} who-${p.who}`} onClick={p.onTap}>
      {p.who !== 'narrator' && <span class="lib-say" aria-hidden="true">💬</span>}
      <span class="en">
        {words.map((w, i) => <span class={p.active && i <= p.word ? 'w lit' : 'w'}>{w} </span>)}
      </span>
      {p.showVi && <span class="vi">{p.vi}</span>}
    </p>
  );
}

/** Trình đọc truyện. Cả truyện là một hàng phát (M2) nên tắt màn hình vẫn nghe tiếp, màn hình khóa có nút. */
export function StoryReader(props: { child: Child; storyId: string; onExit: () => void; onMore?: () => void }) {
  const [d, setD] = useState<Awaited<ReturnType<typeof loadStory>> | null>(null);
  const [err, setErr] = useState('');
  const [s, setS] = useState(Audio.getState());
  const [page, setPage] = useState(-1);
  const [text, setText] = useState(true);
  const [vi, setVi] = useState(false);
  const [slow, setSlow] = useState(false);
  const [mode, setMode] = useState<'read' | 'quiz' | 'done'>('read');
  const [result, setResult] = useState<{ stars: number; added: number } | null>(null);
  const [pos, setPos] = useState({ t: 0, d: 0 });
  const [reading, setReading] = useState(-2);
  const follow = useRef(true);
  const t0 = useRef(Date.now());

  useEffect(() => {
    // Đổi sang truyện khác: về bìa, xóa kết quả cũ.
    setD(null); setErr(''); setPage(-1); setMode('read'); setResult(null); follow.current = true; t0.current = Date.now();
    loadStory(props.storyId).then((r) => setD({ ...r, story: compactForLevel(r.story) }), (e) => setErr(e.message));
  }, [props.storyId]);
  useEffect(() => Audio.onState(setS), []);
  useEffect(() => { Audio.setListener(props.child.id); }, [props.child.id]);

  const items = useMemo(() => (d ? flatten(d.story) : []), [d]);
  const tracks = useMemo<Audio.Track[]>(() => (d ? items.map((it, i) => ({
    id: `${d.story.id}-${i}`,
    title: it.kind === 'line' ? `${d.story.title} · ${it.page + 1}/${d.story.pages.length}` : d.story.title,
    src: fileUrl(d.pack, it.audio),
    artist: 'VietKids English · Story Tree',
    artwork: `${base}img/pu.svg`,
  })) : []), [d, items]);
  const mine = !!tracks.length && s.queue.length === tracks.length && s.queue[0]?.src === tracks[0]?.src;
  const cur: Item | undefined = mine ? items[s.index] : undefined;

  // Lật trang theo tiếng đọc (trừ khi con đang tự lật).
  useEffect(() => { if (cur && follow.current) setPage(cur.page); }, [cur?.page, s.index]);
  // Rời trình đọc: dừng truyện, trả tốc độ thường.
  useEffect(() => () => { if (Audio.getState().queue[0]?.id?.startsWith(props.storyId + '-')) Audio.stop(); Audio.setRate(1); }, []);
  // Tô sáng từng từ: đọc vị trí phát mỗi khung hình khi đang phát.
  useEffect(() => {
    if (!mine || !s.playing) return;
    let raf = 0;
    const tick = () => { const g = Audio.getState(); setPos({ t: g.position, d: g.duration }); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mine, s.playing, s.index]);

  if (err) return <div class="play"><Top title="Oops" onBack={props.onExit} /><p class="msg">Chưa tải được truyện: {err}</p></div>;
  if (!d) return <div class="play"><p class="muted" style={{ textAlign: 'center' }}>Loading… 📖</p></div>;
  const st = d.story;

  const playFrom = (i: number) => {
    follow.current = true;
    Audio.setRepeat('off');
    if (s.shuffle) Audio.setShuffle(false);
    if (mine) Audio.playAt(i);
    else Audio.setQueue(tracks, i);
    Audio.setRate(slow ? 0.85 : 1);
  };
  // Đang ở lượt bé đọc: nghe mẫu chỉ phát đúng một câu rồi thôi.
  const hearLine = (li: number) => { const it = items.find((x) => x.page === page && x.line === li); if (it) { Audio.pause(); void Audio.playClip(fileUrl(d.pack, it.audio)).catch(() => {}); } };
  const firstOf = (pg: number) => items.findIndex((it) => it.page === pg);
  const turn = (pg: number) => {
    Audio.sfx('cham');
    const np = Math.max(-1, Math.min(st.pages.length, pg));
    setPage(np); setReading(-2);
    // Đang đọc thì đọc tiếp từ trang mới; đang dừng thì chỉ lật trang.
    if (mine && s.playing) playFrom(firstOf(np));
    else follow.current = false;
  };
  const toggle = () => {
    setReading(-2);
    if (mine && cur) { if (!s.playing) follow.current = true; Audio.toggle(); }
    else playFrom(Math.max(0, firstOf(page)));
  };
  const toggleSlow = () => { const v = !slow; setSlow(v); Audio.setRate(v ? 0.85 : 1); };

  const finish = async (r: { results: ActivityResult[]; score: number; stars: 1 | 2 | 3 }) => {
    const strand = st.level === 'k' ? 'A' : 'B';
    const old = await getProgress(props.child.id, st.pack);
    await finishLesson({ childId: props.child.id, lessonId: st.pack, strand, stars: r.stars, score: r.score, results: r.results, minutes: Math.max(1, Math.round((Date.now() - t0.current) / 60000)) });
    if (!old) emit('story:read', { childId: props.child.id, storyId: st.id });
    const added = await addWords(props.child.id, st.words, { strand, pack: st.pack }).catch(() => 0);
    setResult({ stars: r.stars, added });
    setMode('done');
  };

  if (mode === 'quiz')
    return <Runner activities={st.quiz} level={levelOf(st.level)} showText={['g3', 'g4', 'g5'].includes(st.level)} resolve={(m) => fileUrl(d.pack, m)} title={st.title}
      onFinish={finish} onExit={() => setMode('read')} />;

  if (mode === 'done' && result)
    return (
      <div class="play lib">
        <div class="done-scr glass lib-done">
          <span class="cover big">{st.emoji}</span>
          <h2>You read “{st.title}”!</h2>
          <div class="stars">{[1, 2, 3].map((k) => <i class={k <= result.stars ? '' : 'off'}>⭐</i>)}</div>
          <p class="moral">💡 {st.moral.en}</p>
          <p class="vi">{st.moral.vi}</p>
          {result.added > 0 && <p class="muted">📒 +{result.added} new words in your Word Book</p>}
          <div class="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            <button class="btn ghost" onClick={() => { setMode('read'); setPage(-1); setResult(null); }}>🔁 Read again</button>
            <button class="btn lime" onClick={props.onMore ?? props.onExit}>📚 More stories</button>
          </div>
        </div>
      </div>
    );

  const pg = st.pages[page];
  const playing = mine && s.playing;
  const curWord = cur?.kind === 'line' ? wordAt(cur.text, pos.t, pos.d) : -1;
  return (
    <div class={`play lib reader lv-${st.level} ser-${st.series ?? 'tale'} ${isLong(st.level) ? 'long' : ''} ${vi ? 'with-vi' : ''}`}>
      <Top title={st.title} onBack={props.onExit} right={
        <div class="lib-tools">
          <button class={`tl ${text ? 'on' : ''}`} aria-label="Bật/tắt chữ" aria-pressed={text} onClick={() => setText(!text)}>Aa</button>
          <button class={`tl ${vi ? 'on' : ''}`} aria-label="Nghĩa tiếng Việt" aria-pressed={vi} onClick={() => setVi(!vi)}>🇻🇳</button>
          <button class={`tl ${slow ? 'on' : ''}`} aria-label="Đọc chậm hơn" aria-pressed={slow} onClick={toggleSlow}>🐢</button>
        </div>
      } />

      {page < 0 && (
        <div class="pg cover-pg glass">
          <span class={`cover big ${playing ? 'bob' : ''}`}>{st.emoji}</span>
          <h1 class={cur?.kind === 'title' && playing ? 'lit' : ''} onClick={() => playFrom(0)}>{st.title}</h1>
          {vi && <p class="vi">{st.titleVi}</p>}
          <p class="origin">{st.originVi}</p>
          <button class="btn lime big" onClick={() => playFrom(0)}>▶ Read to me</button>
        </div>
      )}

      {pg && (
        <div class="pg glass">
          <div class="pic"><SceneView scene={pg.scene} art={pg.art} active={playing} /></div>
          {isOn('step8') && READ_ALOUD.includes(st.id) && (reading === page
            ? <ReadAloud key={page} lines={pg.lines.map((l) => l.en)} level={levelOf(st.level)} hear={hearLine} onClose={() => { Audio.stopClip(); turn(page + 1); }} />
            : <button class="btn pink ra-go" onClick={() => { Audio.pause(); Audio.sfx('cham'); follow.current = false; setReading(page); }}>🎤 My turn to read</button>)}
          <div class={`lines ${text && reading !== page ? '' : 'hide'}`}>
            {pg.lines.map((l, li) => {
              const idx = items.findIndex((it) => it.page === page && it.line === li);
              const active = !!cur && cur.page === page && cur.line === li;
              return <Line text={l.en} vi={l.vi} who={l.who} active={active} showVi={vi} word={active ? curWord : -1} onTap={() => playFrom(idx)} />;
            })}
          </div>
          {!text && reading !== page && <p class="muted listen-hint">👂 Listen and look!</p>}
        </div>
      )}

      {page >= st.pages.length && (
        <div class="pg end-pg glass">
          <div class="art">💡</div>
          <p class={`moral ${cur?.kind === 'moral' ? 'lit' : ''}`} onClick={() => playFrom(items.length - 1)}>{st.moral.en}</p>
          {vi && <p class="vi">{st.moral.vi}</p>}
          <p class="the-end">The End</p>
          <button class="btn lime big" onClick={() => { if (mine) Audio.pause(); Audio.sfx('cham'); setMode('quiz'); }}>❓ Quiz time! ➜</button>
        </div>
      )}

      <div class="lib-nav">
        <button class="btn ghost round" aria-label="Trang trước" disabled={page < 0} onClick={() => turn(page - 1)}>❮</button>
        <button class="btn round big" aria-label="Đọc/Dừng" onClick={toggle}>{playing ? '⏸' : '▶'}</button>
        <button class="btn ghost round" aria-label="Trang sau" disabled={page >= st.pages.length} onClick={() => turn(page + 1)}>❯</button>
      </div>
      <div class="dots" aria-hidden="true">
        {[-1, ...st.pages.map((_, i) => i), st.pages.length].map((i) => <i class={i === page ? 'on' : ''} />)}
      </div>
      {s.error && mine && <p class="note" style={{ textAlign: 'center' }}>🔇 Giọng đọc câu này đang được tạo, con xem chữ trước nhé.</p>}
    </div>
  );
}
