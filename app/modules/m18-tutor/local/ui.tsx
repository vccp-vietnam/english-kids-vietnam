/** Màn trò chuyện với Thầy Mía 2.0: phủ lên bài đang học (đóng lại là học tiếp đúng chỗ). */
import { useEffect, useRef, useState } from 'preact/hooks';
import { db } from '../../../core';
import { playClip, sfx, stopAll } from '../../m02-audio';
import * as Speech from '../../m03-speech';
import { contentUrl, download, listPacks, status } from '../../m04-packs';
import { currentChildId, getChild } from '../../m07-profiles';
import { makeBrain, type Brain } from './brain';
import { Talk, newMem, type Mem, type Mode, type Say, type Turn } from './talk';
import type { TutorData } from './types';
import './talk.css';

/** Unit đã soạn cho Thầy Mía 2.0: gói bài học → thư mục trong content/tutor/. */
export const LOCAL_UNITS: Record<string, string> = { 'g5-u4-free-time': 'g5-u4' };
const base = import.meta.env.BASE_URL;

/** Tải trước (một lần, khoảng 2,8 MB) để lần sau không cần mạng; không lưu được thì vẫn dùng khi có mạng. */
async function load(unit: string): Promise<{ data: TutorData; brain: Brain }> {
  const packs = (await listPacks()).filter((p) => p.id === 'tutor-brain' || p.id === `tutor-${unit}`);
  await Promise.all(packs.map(async (p) => { if ((await status(p)) !== 'ready') await download(p); })).catch(() => {});
  const file = async (f: string) => { const r = await fetch(contentUrl(`tutor/${f}`)); if (!r.ok) throw new Error(`${f} (${r.status})`); return r; };
  const [d, w, v] = await Promise.all([file(`${unit}/tutor.json`), file('brain/words.txt'), file('brain/vec.bin')]);
  return { data: await d.json(), brain: makeBrain((await w.text()).trim().split('\n'), new Int8Array(await v.arrayBuffer())) };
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

// ---------- Giọng thầy: giọng tiếng Anh Mỹ có sẵn trong máy, ưu tiên giọng nam ----------
const MALE = /\b(male|guy|aaron|alex|fred|tom|evan|davis|eric|roger|steffan|christopher|nathan|reed|eddy)\b|en-us-x-(iol|iom|tpd)/i;
function teacherVoice(): SpeechSynthesisVoice | undefined {
  const us = speechSynthesis.getVoices().filter((v) => /^en[-_]US/i.test(v.lang));
  return us.find((v) => MALE.test(`${v.name} ${v.voiceURI}`) && !/female/i.test(v.name)) ?? us.find((v) => v.localService) ?? us[0];
}
let speaking = 0;
function hush() { speaking++; try { speechSynthesis?.cancel(); } catch { /* máy không có giọng đọc */ } }
function speak(text: string, slow: boolean): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === 'undefined') return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = slow ? 0.65 : 0.88;
    const v = teacherVoice();
    if (v) u.voice = v;
    // Có máy không bao giờ báo đọc xong: tự đi tiếp theo độ dài câu.
    const t = setTimeout(resolve, 2500 + text.length * (slow ? 140 : 100));
    u.onend = u.onerror = () => { clearTimeout(t); resolve(); };
    speechSynthesis.speak(u);
  });
}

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
  const ctx = useRef<{ childId: string; name: string; data: TutorData; brain: Brain; mem: Mem } | null>(null);
  const count = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const mic = Speech.canUse();

  const show = async (t: Turn, mine?: string) => {
    const from = count.current;
    count.current += t.say.length;
    const items: Item[] = t.say.map((say, i) => ({ say, n: from + i, showVi: t.showVi }));
    setLog((l) => [...l, ...(mine ? [{ me: mine }] : []), ...items]);
    setTurn(t); setNote('');
    const c = ctx.current!;
    void saveMem(c.childId, p.unit, c.mem);
    hush();
    const me = speaking;
    if (t.mood === 'cheer') sfx('sao');
    if (t.song) await playClip(contentUrl(`english/${c.data.lesson}/${c.data.song.mp3}`)).catch(() => {});
    for (let i = 0; i < t.say.length && me === speaking; i++) { setNow(from + i); await speak(t.say[i].en, !!t.slow); }
    if (me === speaking) setNow(-1);
  };
  const begin = (m: Mode) => {
    const c = ctx.current!;
    talk.current = new Talk(c.data, c.brain, c.name, c.mem);
    setLog([]); setVi(new Set());
    void show(talk.current.start(m));
  };

  useEffect(() => {
    stopAll();
    let off = false;
    (async () => {
      const { data, brain } = await load(p.unit);
      const childId = currentChildId() ?? '';
      const child = childId ? await getChild(childId) : undefined;
      const mem = await loadMem(childId, p.unit, data.lesson);
      if (off) return;
      ctx.current = { childId, name: child?.name ?? 'my friend', data, brain, mem };
      begin('chat');
    })().catch((e) => { if (!off) setErr(e.message); });
    return () => { off = true; hush(); stopAll(); Speech.stop(); };
  }, []);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight, behavior: 'smooth' }); }, [log, now]);

  const answer = (alts: string[], shown = alts[0]) => { stopAll(); setTyping(false); setText(''); void show(talk.current!.hear(alts), shown); };
  const listen = async () => {
    if (live) return Speech.stop();
    hush(); stopAll(); setNow(-1); setNote(''); setLive(true);
    const r = await Speech.listen({ expected: turn?.target ?? '', timeoutMs: 10000 });
    setLive(false);
    if (!box.current) return; // đã đóng trong lúc nghe
    if (r.reason) { setNote(MIC_MSG[r.reason] ?? 'Em thử lại nhé.'); return; }
    answer(r.alternatives);
  };

  const end = turn?.end;
  return (
    <div class="mia" role="dialog" aria-label="Thầy Mía">
      <header>
        <button class="xbtn" aria-label="Quay lại bài học" onClick={p.onClose}>←</button>
        <img class={now >= 0 ? 'talking' : ''} src={`${base}img/mia-face.svg`} alt="" />
        <div><b>Thầy Mía</b><small>{ctx.current ? ctx.current.data.titleVi : 'Đang chuẩn bị…'}</small></div>
      </header>
      <nav>
        {MODES.map((x) => <button class={turn?.mode === x.m ? 'on' : ''} disabled={!turn} onClick={() => begin(x.m)}><i>{x.icon}</i>{x.vi}</button>)}
      </nav>

      <div class="mia-log" ref={box} aria-live="polite">
        {err && <p class="msg">Thầy Mía chưa mở được: {err}. Em bật mạng rồi thử lại nhé.</p>}
        {!turn && !err && <p class="muted" style={{ textAlign: 'center' }}>Thầy Mía đang đến… (lần đầu tải 2,8 MB)</p>}
        {log.map((x) => 'me' in x ? <p class="b me">{x.me}</p> : (
          <div class={`b ${x.say.kind ?? ''} ${now === x.n ? 'now' : ''}`}>
            <button class="line" aria-label={`Nghe lại: ${x.say.en}`} onClick={() => { stopAll(); hush(); const me = speaking; setNow(x.n); void speak(x.say.en, true).then(() => { if (me === speaking) setNow(-1); }); }}>{x.say.en} <i>🔊</i></button>
            {x.say.vi && (x.say.kind || x.showVi || vi.has(x.n)
              ? <em>{x.say.vi}</em>
              : <button class="tr" aria-label="Xem tiếng Việt" onClick={() => setVi(new Set([...vi, x.n]))}>Dịch</button>)}
          </div>
        ))}
        {turn?.pic && !end && <div class="mia-pic">{turn.pic}</div>}
        {end && (
          <div class="mia-end">
            <h3>🌟 Em giỏi lắm!</h3>
            <p>Em đã trả lời <b>{end.turns}</b> lượt, <b>{end.words}</b> từ tiếng Anh.{end.riddles && <> Đoán đúng <b>{end.riddles.right}/{end.riddles.total}</b> câu đố.</>}</p>
            {end.facts.length > 0 && <><h4>Điều em kể với thầy</h4><ul>{end.facts.map((f) => <li>{f.en}</li>)}</ul></>}
            {end.fixes.length > 0 && <><h4>Câu nên nhớ</h4><ul>{end.fixes.map((f) => <li><b>{f.right}</b><small>{f.tip}</small></li>)}</ul></>}
            <button class="btn lime wide" onClick={p.onClose}>Học tiếp ➜</button>
            <button class="btn ghost wide" onClick={() => begin('chat')}>Nói chuyện nữa</button>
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
              <input class="field" value={text} maxLength={160} autoFocus autocomplete="off" aria-label="Gõ câu trả lời" placeholder="Gõ tiếng Anh, ví dụ: I like reading." onInput={(e) => setText(e.currentTarget.value)} />
              <button class="btn star" type="submit">Gửi</button>
              <button class="btn ghost" type="button" onClick={() => setTyping(false)}>✕</button>
            </form>
          ) : (
            <div class="mia-bar">
              <button class="side" onClick={() => setTyping(true)}><i>⌨️</i>Gõ chữ</button>
              {mic ? <button class={`mic ${live ? 'live' : ''}`} aria-label={live ? 'Đang nghe, bấm để dừng' : 'Bấm rồi nói'} onClick={listen}>{live ? '👂' : '🎤'}</button>
                : turn.target ? <button class="btn star" onClick={() => answer([turn.target!])}>Em nói rồi ✔</button>
                : <span class="mia-hint">Nói to rồi chạm câu em chọn</span>}
              <button class="side" onClick={() => { stopAll(); void show(talk.current!.skip()); }}><i>⏭️</i>Bỏ qua</button>
            </div>
          )}
        </footer>
      )}
    </div>
  );
}
