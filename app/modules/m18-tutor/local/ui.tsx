/** Màn trò chuyện với Thầy Mía 2.0: phủ lên bài đang học (đóng lại là học tiếp đúng chỗ). */
import { useEffect, useRef, useState } from 'preact/hooks';
import { db, isOn } from '../../../core';
import { playClip, sfx, stopAll } from '../../m02-audio';
import * as Speech from '../../m03-speech';
import { contentUrl, download, listPacks, status } from '../../m04-packs';
import { currentChildId, getChild } from '../../m07-profiles';
import { makeBrain, type Brain } from './brain';
import { Talk, newMem, type Mem, type Mode, type Say, type Turn } from './talk';
import { UnitTalk } from './unit-talk';
import type { TutorData, UnitData } from './types';
import { hush, loadVoice, say, type Voice } from './voice';
import './talk.css';

const base = import.meta.env.BASE_URL;

/** Tải trước (một lần, khoảng 6 MB) để lần sau không cần mạng; không lưu được thì vẫn dùng khi có mạng. */
async function load(unit: string): Promise<{ data: TutorData | UnitData; brain: Brain; voice: Voice }> {
  const packs = (await listPacks()).filter((p) => p.id === 'tutor-brain' || p.id === `tutor-${unit}`);
  await Promise.all(packs.map(async (p) => { if ((await status(p)) !== 'ready') await download(p); })).catch(() => {});
  const file = async (f: string) => { const r = await fetch(contentUrl(`tutor/${f}`)); if (!r.ok) throw new Error(`${f} (${r.status})`); return r; };
  const [voice, d, w, v] = await Promise.all([loadVoice([unit, 'brain']), file(`${unit}/tutor.json`), file('brain/words.txt'), file('brain/vec.bin')]);
  return { voice, data: await d.json(), brain: makeBrain((await w.text()).trim().split('\n'), new Int8Array(await v.arrayBuffer())) };
}

const row = (childId: string, unit: string) => [childId, `tutor-${unit}`];
async function loadMem(childId: string, unit: string, lesson: string): Promise<Mem> {
  const old = await db.get<{ mem: Mem }>('progress', row(childId, unit));
  const mem = old?.mem ?? newMem();
  // Từ của Unit này mà bé hay quên trong Sổ từ: thầy ưu tiên hỏi lại.
  const cards = await db.byChild<{ word: string; pack?: string; missed?: boolean; right: number; wrong: number }>('vocab', childId);
  const weak = cards.filter((c) => c.pack === lesson && (c.missed || c.wrong > c.right)).map((c) => c.word);
  mem.weak = [...new Set([...mem.weak, ...weak])].slice(0, 12);
  return mem;
}
const saveMem = (childId: string, unit: string, mem: Mem) =>
  db.put('progress', { childId, lessonId: `tutor-${unit}`, strand: 'B', stars: 0, bestScore: 0, tries: 0, steps: {}, missedWords: [], firstDoneAt: '', lastDoneAt: '', mem });

const MIC_MSG: Partial<Record<Speech.Reason, string>> = {
  'no-speech': 'Thầy chưa nghe thấy gì. Em bấm micro rồi nói to hơn nhé.',
  denied: 'Máy chưa cho dùng micro. Em chạm câu gợi ý hoặc gõ chữ nhé.',
  error: 'Micro của máy này cần có mạng. Em chạm câu gợi ý hoặc gõ chữ nhé.',
};
const MODES: { m: Mode; icon: string; en: string; vi: string }[] = [
  { m: 'chat', icon: '💬', en: 'Talk', vi: 'Trò chuyện' }, { m: 'riddle', icon: '❓', en: 'Riddles', vi: 'Đố vui' },
  { m: 'story', icon: '📖', en: 'Story', vi: 'Kể chuyện' }, { m: 'sing', icon: '🎵', en: 'Sing', vi: 'Hát cùng' },
];
type Item = { me: string } | { say: Say; n: number; showVi?: boolean };

export function LocalMia(p: { unit: string; onClose: () => void }) {
  const [err, setErr] = useState('');
  const [turn, setTurn] = useState<Turn | null>(null);
  const [log, setLog] = useState<Item[]>([]);
  const [now, setNow] = useState(-1);
  const [vi, setVi] = useState<Set<number>>(new Set());
  const [live, setLive] = useState(false);
  const [note, setNote] = useState('');
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const talk = useRef<Talk | null>(null);
  const ctx = useRef<{ childId: string; name: string; data: TutorData | UnitData; brain: Brain; voice: Voice; mem: Mem } | null>(null);
  const count = useRef(0);
  const deaf = useRef(0); // số lần máy nghe không ra ở lượt này
  /** Tăng mỗi lần thầy nói lượt mới hoặc bị ngắt lời: lượt cũ tự dừng. */
  const turnNo = useRef(0);
  const quiet = () => { turnNo.current++; hush(); };
  const box = useRef<HTMLDivElement>(null);
  const mic = Speech.canUse();
  // Nhãn trên màn là tiếng Anh; tiếng Việt chỉ hiện khi bé chạm 🇻🇳, khi bí, khi được sửa lỗi, micro trục trặc hoặc lời an toàn.
  const en = isOn('enUI');
  const T = (e: string, v: string) => (en ? e : v);

  const show = async (t: Turn, mine?: string) => {
    const from = count.current;
    deaf.current = 0;
    count.current += t.say.length;
    const items: Item[] = t.say.map((say, i) => ({ say, n: from + i, showVi: t.showVi }));
    setLog((l) => [...l, ...(mine ? [{ me: mine }] : []), ...items]);
    setTurn(t); setNote('');
    const c = ctx.current!;
    void saveMem(c.childId, p.unit, c.mem);
    hush();
    const me = ++turnNo.current;
    if (t.mood === 'cheer') sfx('sao');
    if (t.song) await playClip(contentUrl(`english/${c.data.lesson}/${c.data.song.mp3}`)).catch(() => {});
    for (let i = 0; i < t.say.length && me === turnNo.current; i++) { setNow(from + i); await say(c.voice, t.say[i].en, !!t.slow, c.name); }
    if (me === turnNo.current) setNow(-1);
  };
  const begin = (m: Mode) => {
    const c = ctx.current!;
    talk.current = 'beats' in c.data ? new UnitTalk(c.data, c.brain, c.name, c.mem) : new Talk(c.data, c.brain, c.name, c.mem);
    setLog([]); setVi(new Set());
    void show(talk.current.start(m));
  };

  useEffect(() => {
    stopAll();
    let off = false;
    (async () => {
      const { data, brain, voice } = await load(p.unit);
      const childId = currentChildId() ?? '';
      const child = childId ? await getChild(childId) : undefined;
      const mem = await loadMem(childId, p.unit, data.lesson);
      if (off) return;
      ctx.current = { childId, name: child?.name ?? 'my friend', data, brain, voice, mem };
      begin('chat');
    })().catch((e) => { if (!off) setErr(e.message); });
    return () => { off = true; quiet(); stopAll(); Speech.stop(); };
  }, []);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }); }, [log, now]);

  const answer = (alts: string[], shown = alts[0]) => { stopAll(); setTyping(false); setText(''); void show(talk.current!.hear(alts), shown); };
  const listen = async () => {
    if (live) return Speech.stop();
    quiet(); stopAll(); setNow(-1); setNote(''); setLive(true);
    const r = await Speech.listen({ expected: turn?.target ?? '', timeoutMs: 10000 });
    setLive(false);
    if (!box.current) return; // đã đóng trong lúc nghe
    // Câu nói theo mà máy nghe không ra hai lần thì đi tiếp.
    if (r.reason && r.reason !== 'busy' && isOn('fairSpeak') && turn?.target && ++deaf.current >= 2) return void show(talk.current!.skip());
    if (r.reason) { setNote(MIC_MSG[r.reason] ?? 'Em thử lại nhé.'); return; }
    answer(r.alternatives);
  };

  const end = turn?.end;
  return (
    <div class="mia" role="dialog" aria-label="Thầy Mía">
      <header>
        <button class="xbtn" aria-label="Quay lại bài học" onClick={p.onClose}>←</button>
        <img class={now >= 0 ? 'talking' : ''} src={`${base}img/mia-face.svg`} alt="" />
        <div><b>{T('Teacher Mía', 'Thầy Mía')}</b><small>{ctx.current ? T(ctx.current.data.title, ctx.current.data.titleVi) : T('Getting ready…', 'Đang chuẩn bị…')}</small></div>
      </header>
      <nav>
        {MODES.map((x) => <button class={turn?.mode === x.m ? 'on' : ''} disabled={!turn} onClick={() => begin(x.m)}><i>{x.icon}</i>{T(x.en, x.vi)}</button>)}
      </nav>

      <div class="mia-log" ref={box} aria-live="polite">
        {err && <p class="msg">Thầy Mía chưa mở được: {err}. Em bật mạng rồi thử lại nhé.</p>}
        {!turn && !err && <p class="muted" style={{ textAlign: 'center' }}>{T('Teacher Mía is coming…', 'Thầy Mía đang đến… (lần đầu tải khoảng 6 MB)')}</p>}
        {log.map((x) => 'me' in x ? <p class="b me">{x.me}</p> : (
          <div class={`b ${x.say.kind ?? ''} ${now === x.n ? 'now' : ''}`}>
            <button class="line" aria-label={`Nghe lại: ${x.say.en}`} onClick={() => { stopAll(); quiet(); const me = turnNo.current, c = ctx.current!; setNow(x.n); void say(c.voice, x.say.en, true, c.name).then(() => { if (me === turnNo.current) setNow(-1); }); }}>{x.say.en} <i>🔊</i></button>
            {x.say.vi && (x.say.kind || x.showVi || vi.has(x.n)
              ? <em>{x.say.vi}</em>
              : <button class="tr" aria-label="Xem tiếng Việt" onClick={() => setVi(new Set([...vi, x.n]))}>{T('🇻🇳', 'Dịch')}</button>)}
          </div>
        ))}
        {turn?.pic && !end && <div class="mia-pic">{turn.pic}</div>}
        {end && (
          <div class="mia-end">
            <h3>🌟 {T('Great job!', 'Em giỏi lắm!')}</h3>
            {en ? <p>You said <b>{end.words}</b> English words.{end.riddles && <> Riddles: <b>{end.riddles.right}/{end.riddles.total}</b>.</>}</p>
              : <p>Em đã trả lời <b>{end.turns}</b> lượt, <b>{end.words}</b> từ tiếng Anh.{end.riddles && <> Đoán đúng <b>{end.riddles.right}/{end.riddles.total}</b> câu đố.</>}</p>}
            {end.facts.length > 0 && <><h4>{T('You told me', 'Điều em kể với thầy')}</h4><ul>{end.facts.map((f) => <li>{f.en}</li>)}</ul></>}
            {end.fixes.length > 0 && <><h4>{T('Remember', 'Câu nên nhớ')}</h4><ul>{end.fixes.map((f) => <li><b>{f.right}</b><small>{f.tip}</small></li>)}</ul></>}
            <button class="btn lime wide" onClick={p.onClose}>{T('Back to lesson ➜', 'Học tiếp ➜')}</button>
            <button class="btn ghost wide" onClick={() => begin('chat')}>{T('Talk again', 'Nói chuyện nữa')}</button>
          </div>
        )}
      </div>

      {turn && !end && (
        <footer>
          {note && <p class="note" role="status">{note}</p>}
          {turn.chips.length > 0 && <div class="mia-chips">{turn.chips.map((c) => <button onClick={() => answer([c.en])}>{c.emoji && <i>{c.emoji}</i>}{c.en}</button>)}</div>}
          {!turn.target && turn.hint && <p class="mia-hint">{turn.hint}</p>}
          {typing ? (
            <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) answer([text]); }}>
              <input class="field" value={text} maxLength={160} autoFocus autocomplete="off" aria-label="Gõ câu trả lời" placeholder={T('Type here', 'Gõ tiếng Anh, ví dụ: I like reading.')} onInput={(e) => setText(e.currentTarget.value)} />
              <button class="btn star" type="submit">{T('Send', 'Gửi')}</button>
              <button class="btn ghost" type="button" onClick={() => setTyping(false)}>✕</button>
            </form>
          ) : (
            <div class="mia-bar">
              <button class="side" onClick={() => setTyping(true)}><i>⌨️</i>{T('Type', 'Gõ chữ')}</button>
              {mic ? <button class={`mic ${live ? 'live' : ''}`} aria-label={live ? 'Đang nghe, bấm để dừng' : 'Bấm rồi nói'} onClick={listen}>{live ? '👂' : '🎤'}</button>
                : turn.target ? <button class="btn star" onClick={() => answer([turn.target!])}>{T('I said it ✔', 'Em nói rồi ✔')}</button>
                : <span class="mia-hint">{T('Say it, then tap it', 'Nói to rồi chạm câu em chọn')}</span>}
              <button class="side" onClick={() => { stopAll(); void show(talk.current!.skip()); }}><i>⏭️</i>{T('Skip', 'Bỏ qua')}</button>
            </div>
          )}
        </footer>
      )}
    </div>
  );
}
