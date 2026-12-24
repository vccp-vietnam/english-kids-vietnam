/** 10 dạng hoạt động dùng chung cho Mầm non, Unit tiếng Anh và Toán (M6). */
import { cheerWrong } from '../m19-cheer/cheer';
import { machineSay, sayUrl } from '../m19-cheer/voice';
import { isOn } from '../../core/flags';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { playClip, sfx, stopClip } from '../m02-audio';
import { emit } from '../../core';
import { FindV } from './find';
import { toUS, toUK } from '../m04-packs/spelling';
import * as Speech from '../m03-speech';
import { shuffle, shuffleDifferent, type Activity, type Media, type PlayLevel } from './types';

export interface Ctx {
  level: PlayLevel;
  /** Đổi đường dẫn trong gói thành URL (M4 fileUrl). */
  resolve: (m: Media) => string;
  /** Báo xong hoạt động: đúng ngay lần đầu?, số lần thử, từ phát âm chưa đúng. */
  /** Đang làm bài kiểm tra. */
  exam?: boolean;
  done: (firstTry: boolean, tries: number, missedWords?: string[], noMic?: boolean) => void;
  /** Hiện chữ tiếng Anh trên lời đề (lớp 3–5) hay chỉ đọc (Mầm non, lớp 1–2). */
  showText: boolean;
  guide: 'pu' | 'sam';
  /** Hoạt động đang chạy (để thống kê chỗ con bỏ cuộc). */
  activityId?: string;
  activityType?: string;
}

/** Đường dẫn file khi có đuôi file; còn lại là emoji/chữ vẽ trực tiếp (vd "3 × 4", "0.5"). */
export const isEmoji = (m?: Media) => !!m && !/\.(svg|png|jpe?g|webp|gif|mp3|m4a|ogg)$/i.test(m);
/** Cỡ chữ cho chuỗi nhiều emoji (vd 🍓🍓🍓🍓🍓🍓): xếp thành lưới gọn trong ô, không tràn. 0 = giữ cỡ CSS. */
function emojiSize(m: string, size?: number): number {
  const seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? [...new (Intl as any).Segmenter().segment(m)].map((x: any) => x.segment) : [...m];
  const n = seg.filter((g: string) => g.trim()).length;
  if (n <= 1) return size ?? 0;
  const base = size ?? 110;
  const cols = n <= 4 ? n : Math.ceil(Math.sqrt(n) * 1.3);
  const rows = Math.ceil(n / cols);
  return Math.round(Math.min(base, (base * 2.2) / cols, (base * 1.6) / rows));
}
export function Pic({ m, ctx, size }: { m?: Media; ctx: Ctx; size?: number }) {
  if (!m) return null;
  if (isEmoji(m)) {
    const txt = /[0-9a-z=+×÷?]/i.test(m);
    const fs = txt ? 0 : emojiSize(m, size);
    return <span class={txt ? 'emo mtxt' : 'emo'} style={fs ? { fontSize: `${fs}px`, lineHeight: '1.1' } : undefined}>{m}</span>;
  }
  return <img src={ctx.resolve(m)} alt="" style={size ? { width: `${size}px`, height: `${size}px` } : undefined} />;
}
/** Chuỗi chỉ gồm emoji (không chữ, không số): vẽ to như hình. */
export const onlyEmoji = (t?: string) => !!t && !/[0-9A-Za-zÀ-ỹ=+×÷?<>.,/%-]/.test(t) && /\p{Extended_Pictographic}/u.test(t);
export const say = (ctx: Ctx, m?: Media) => (m ? playClip(ctx.resolve(m)) : Promise.resolve());

/** Lời đề: linh vật + chữ (tùy lớp) + nút nghe lại + chạm xem nghĩa tiếng Việt. */
export function Ask({ a, ctx, children }: { a: Activity; ctx: Ctx; children?: ComponentChildren }) {
  const [vi, setVi] = useState(false);
  const [used, setUsed] = useState(0);
  useEffect(() => setUsed(0), [a.id]);
  useEffect(() => { if (a.audio && a.type !== 'listen' && !(a.type === 'speak' && a.silent)) say(ctx, a.audio); }, [a.id]);
  const base = import.meta.env.BASE_URL;
  // Đọc hiểu / tự đọc to: lớp nhỏ cũng phải thấy chữ lời đề, không thay bằng "Listen!"
  const show = ctx.showText || (a.type === 'choice' && !!a.passage) || (a.type === 'speak' && !!a.silent);
  // Màn tiếng Anh (đang thử): nghĩa tiếng Việt chỉ hiện khi bé chạm; màn viết thì không hiện
  const en = isOn('enUI');
  return (
    <div class="ask glass">
      <img class="guide" src={`${base}img/${ctx.guide === 'pu' ? 'pu' : 'sam'}.svg`} alt="" />
      <div class="txt" onClick={() => setVi((v) => !v)}>
        {(show || !a.audio) && a.prompt}
        {!show && a.audio && a.prompt && !children && <span>👂 Listen!</span>}
        {children}
        {/* Bé chưa đọc được (Mầm non, lớp 1–2) mà lời đề không có tiếng: hiện luôn nghĩa tiếng Việt để bố mẹ đọc giúp. */}
        {en && !a.prompt && !children && <span>{a.type === 'speak' ? 'Your turn!' : a.type === 'read' ? 'Read. Tap here: 🇻🇳' : "Let's go!"}</span>}
        {a.promptVi && (en ? vi && a.type !== 'write' : vi || !a.prompt || (!show && !a.audio)) && <span class="vi">{a.promptVi}</span>}
      </div>
      {a.audio && <button class="btn spk" aria-label="Nghe lại" disabled={a.replays != null && used >= a.replays} onClick={() => { seqRun++; setUsed(used + 1); void say(ctx, a.audio); }}>🔊</button>}
    </div>
  );
}

/** Theo dõi số lần thử của một hoạt động; Mầm non sai 2 lần thì gợi ý đáp án. */
const GIVE_UP = 6;
function useTries(ctx: Ctx) {
  const [tries, setTries] = useState(0);
  // Đã có gợi ý mà vẫn sai mãi (bé bấm lung tung, chán): sang câu sau, không kẹt bài. Câu này tính là chưa đạt.
  const wrong = () => { void cheerWrong(); setTries((t) => { if (t + 1 === GIVE_UP) setTimeout(() => { emit('activity:giveup', { activity: ctx.activityId ?? '', type: ctx.activityType ?? '' }); ctx.done(false, t + 1); }, 900); return t + 1; }); };
  const right = (missed?: string[]) => { sfx('dung'); ctx.done(tries === 0, tries + 1, missed); };
  const hint = tries >= (ctx.level === 'normal' ? 3 : 2);
  return { tries, wrong, right, hint };
}

function FlashcardV({ a, ctx }: { a: Extract<Activity, { type: 'flashcard' }>; ctx: Ctx }) {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn(false); say(ctx, a.audio); }, [a.id]);
  return (
    <>
      <div class="card3d">
        <div class={`flip ${on ? 'on' : ''}`} onClick={() => { setOn(!on); if (on) say(ctx, a.audio); }}>
          <div class="face glass"><Pic m={a.img} ctx={ctx} size={120} /><b>{a.word}</b></div>
          <div class="face back glass"><Pic m={a.img} ctx={ctx} size={90} /><b>{a.word}</b><span>{a.vi}</span></div>
        </div>
      </div>
      <div class="row" style={{ justifyContent: 'center' }}>
        <button class="btn" onClick={() => say(ctx, a.audio)}>🔊 Listen</button>
        <button class="btn lime" onClick={() => ctx.done(true, 1)}>Next ➜</button>
      </div>
    </>
  );
}

/** Đọc nối tiếp nhiều câu; lượt mới hoặc rời màn thì lượt cũ dừng. */
let seqRun = 0;
async function playSeq(ctx: Ctx, list: Media[]) {
  const id = ++seqRun;
  for (const m of list) { if (seqRun !== id) return; await say(ctx, m); }
}
const stopSeq = () => { seqRun++; stopClip(); };

function ChoiceV({ a, ctx }: { a: Extract<Activity, { type: 'choice' | 'listen' }>; ctx: Ctx }) {
  const t = useTries(ctx);
  const order = useMemo(() => shuffle(a.choices.map((_, i) => i)), [a.id]);
  const [bad, setBad] = useState<number[]>([]);
  const [ok, setOk] = useState(-1);
  useEffect(() => () => { if (a.type === 'choice' && a.again) stopSeq(); }, [a.id]);
  useEffect(() => { setBad([]); setOk(-1); if (a.type === 'listen') say(ctx, a.audio); }, [a.id]);
  const pick = (i: number) => {
    if (ok >= 0) return;
    if (a.type === 'choice' && a.again) stopSeq();
    if (i === a.answer) { setOk(i); setTimeout(() => t.right(), 700); }
    else { setBad((b) => [...b, i]); t.wrong(); }
  };
  return (
    <>
      <Ask a={a} ctx={ctx}>{a.type === 'listen' && !a.prompt && <span>Listen and choose 👂</span>}</Ask>
      {a.type === 'choice' && a.again && <button class="btn" style={{ alignSelf: 'center' }} onClick={() => playSeq(ctx, a.again!)}>{isOn('enUI') ? '🔁 Listen again' : '🔁 Nghe lại cả đoạn'}</button>}
      {a.type === 'choice' && a.passage && <div class="glass passage small">{a.passage}</div>}
      {a.img && <div class="fig"><Pic m={a.img} ctx={ctx} size={110} /></div>}
      <div class={`opts${a.type === 'choice' && (a.passage || a.again) ? ' long' : ''}`}>
        {order.map((i, k) => {
          const c = a.choices[i];
          return (
            <button class={`opt ${ok === i ? 'ok' : ''} ${bad.includes(i) ? 'bad done' : ''} ${t.hint && i === a.answer && ok < 0 ? 'hint' : ''}`} onClick={() => pick(i)} aria-label={c.img && !c.text ? `Hình ${k + 1}` : undefined}>
              <Pic m={c.img ?? (onlyEmoji(c.text) ? c.text : undefined)} ctx={ctx} />
              {c.text && !(!c.img && onlyEmoji(c.text)) && <span>{c.text}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}

function MatchV({ a, ctx }: { a: Extract<Activity, { type: 'match' }>; ctx: Ctx }) {
  const t = useTries(ctx);
  const right = useMemo(() => shuffle(a.pairs.map((_, i) => i)), [a.id]);
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [bad, setBad] = useState(-1);
  const hear = (i: number) => { const au = a.pairs[i].audio; if (au) say(ctx, au).catch(() => {}); };
  const tapRight = (i: number) => {
    hear(i);
    if (sel == null) return;
    if (sel === i) {
      const d = [...done, i];
      setDone(d); setSel(null); sfx('cham');
      if (d.length === a.pairs.length) setTimeout(() => t.right(), 500);
    } else { setBad(i); t.wrong(); setTimeout(() => setBad(-1), 450); }
  };
  return (
    <>
      <Ask a={a} ctx={ctx}>{!a.prompt && <span>Match! 🔗</span>}</Ask>
      <div class="matchgrid">
        <div class="col">{a.pairs.map((p, i) => (
          <button class={`opt ${done.includes(i) ? 'ok done' : ''} ${sel === i ? 'sel' : ''}`} onClick={() => { setSel(i); hear(i); }} aria-label={p.left.img && !p.left.text ? `Hình ${i + 1}` : undefined}><Pic m={p.left.img} ctx={ctx} size={56} />{p.left.text && <span>{p.left.text}</span>}</button>
        ))}</div>
        <div class="col">{right.map((i) => (
          <button class={`opt ${done.includes(i) ? 'ok done' : ''} ${bad === i ? 'bad' : ''} ${t.hint && sel === i ? 'hint' : ''}`} onClick={() => tapRight(i)}>{a.pairs[i].audio && !ctx.showText ? '🔊 ' : ''}{a.pairs[i].right}</button>
        ))}</div>
      </div>
    </>
  );
}

function OrderV({ a, ctx }: { a: Extract<Activity, { type: 'order' }>; ctx: Ctx }) {
  const t = useTries(ctx);
  const pool0 = useMemo(() => shuffleDifferent(a.words.map((w, i) => ({ w, i }))), [a.id]);
  const [built, setBuilt] = useState<{ w: string; i: number }[]>([]);
  const [shake, setShake] = useState(false);
  const left = pool0.filter((p) => !built.includes(p));
  const add = (p: { w: string; i: number }) => {
    // Sai nhiều lần: chuyển sang dắt tay — chỉ nhận đúng từ tiếp theo (từ đó sáng lên), con không bị kẹt mãi.
    if (t.hint && p.w !== a.words[built.length]) { void cheerWrong(); return; }
    const b = [...built, p];
    setBuilt(b);
    if (b.length === a.words.length) {
      if (b.map((x) => x.w).join(' ') === a.words.join(' ')) setTimeout(() => t.right(), 400);
      else { t.wrong(); setShake(true); setTimeout(() => { setShake(false); setBuilt([]); }, 600); }
    }
  };
  return (
    <>
      <Ask a={a} ctx={ctx}>{!a.prompt && <span>Make a sentence ✍️</span>}</Ask>
      <div class={`slots ${shake ? 'bad' : ''}`} style={shake ? { animation: 'shake .4s', borderColor: 'var(--pink)' } : undefined}>
        {built.map((p) => <button class="chip ok" onClick={() => setBuilt(built.filter((x) => x !== p))}>{p.w}</button>)}
        {t.hint && built.length === 0 && <span class="muted">{a.words[0]} …</span>}
      </div>
      <div class="pool">{left.map((p) => <button class={`chip ${t.hint && p.w === a.words[built.length] ? 'hint' : ''}`} onClick={() => add(p)}>{p.w}</button>)}</div>
    </>
  );
}

/** Đi chợ: nghe đơn hàng, chạm đúng hàng trên quầy bỏ vào giỏ. Xong đơn thì người bán đưa hàng; hết đơn thì nhận tiền thưởng. */
function ShopV({ a, ctx }: { a: Extract<Activity, { type: 'shop' }>; ctx: Ctx }) {
  const [oi, setOi] = useState(0);
  const [got, setGot] = useState<string[]>([]);
  const [wrongs, setWrongs] = useState(0);
  const [oWrong, setOWrong] = useState(0);
  const [bad, setBad] = useState('');
  const [sold, setSold] = useState(false);
  const stall = useMemo(() => shuffle(a.stall), [a.id]);
  const nagging = useRef(false);
  const timers = useRef<any[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  // Nút nổi 'Ask' che ô cuối của quầy: ẩn trong lúc chơi trò đi chợ
  useEffect(() => { document.body.classList.add('in-shop'); return () => { document.body.classList.remove('in-shop'); timers.current.forEach(clearTimeout); }; }, []);
  const o = a.orders[oi];
  const hear = () => { if (o.audio) say(ctx, o.audio); };
  useEffect(() => { setGot([]); setOWrong(0); setSold(false); const id = setTimeout(hear, 350); return () => clearTimeout(id); }, [oi]);
  const left = (list: string[]) => { const r = [...o.want]; for (const w of list) { const i = r.indexOf(w); if (i >= 0) r.splice(i, 1); } return r; };
  const tap = (it: { word: string; audio?: Media }) => {
    if (sold) return;
    if (left(got).includes(it.word)) {
      const g = [...got, it.word]; setGot(g); sfx('cham'); say(ctx, it.audio);
      if (!left(g).length) {
        setSold(true); later(() => sfx('dung'), 500);
        later(() => { if (oi + 1 < a.orders.length) setOi(oi + 1); else ctx.done(wrongs === 0, wrongs + 1); }, 1700);
      }
    } else {
      setBad(it.word); later(() => setBad(''), 450); setWrongs((n) => n + 1); setOWrong((n) => n + 1);
      if (!nagging.current) { nagging.current = true; void cheerWrong().then(hear).finally(() => { nagging.current = false; }); }
    }
  };
  const need = left(got);
  return (
    <>
      <div class="shop-order glass">
        <span class="seller">{a.seller ?? '🧑‍🌾'}</span>
        <div class="slots">
          <small>{oi + 1}/{a.orders.length}</small>
          <div>{o.want.map((w, i) => { const filled = i < got.length; const it = a.stall.find((s) => s.word === (filled ? got[i] : w)); return <i class={filled ? 'on' : ''}>{filled && it ? <Pic m={it.img} ctx={ctx} size={36} /> : '?'}</i>; })}</div>
          {ctx.showText && <b class="sentence" style={{ fontSize: '16px' }}>{o.say}</b>}
        </div>
        <button class="btn spk" aria-label="Nghe lại đơn hàng" onClick={hear}>🔊</button>
      </div>
      {sold && <div class="shop-sold">Here you are! 🤲 {oi + 1 === a.orders.length ? '💵💵💵' : '💵'}</div>}
      <div class="stall">
        {stall.map((it) => (
          <button class={`opt${bad === it.word ? ' bad' : ''}${oWrong >= 2 && need.includes(it.word) ? ' hint' : ''}`} onClick={() => tap(it)}>
            <Pic m={it.img} ctx={ctx} size={44} /><span style={{ fontSize: '14px' }}>{it.word}</span>
          </button>
        ))}
      </div>
      <div class="basket">{a.basket ?? '🧺'} {got.map((w) => { const it = a.stall.find((s) => s.word === w); return it ? <Pic m={it.img} ctx={ctx} size={30} /> : null; })}</div>
    </>
  );
}

function SortV({ a, ctx }: { a: Extract<Activity, { type: 'sort' }>; ctx: Ctx }) {
  const t = useTries(ctx);
  const items = useMemo(() => shuffle(a.items.map((_, i) => i)), [a.id]);
  const [placed, setPlaced] = useState<Record<number, number>>({});
  const [sel, setSel] = useState<number | null>(null);
  const [badBin, setBadBin] = useState(-1);
  const drop = (bin: number, item = sel) => {
    if (item == null) return;
    if (a.items[item].bin === bin) {
      const p = { ...placed, [item]: bin };
      setPlaced(p); setSel(null); sfx('cham');
      if (Object.keys(p).length === a.items.length) setTimeout(() => t.right(), 500);
    } else { setBadBin(bin); t.wrong(); setTimeout(() => setBadBin(-1), 450); }
  };
  return (
    <>
      <Ask a={a} ctx={ctx}>{!a.prompt && <span>Put them in the right place 🧺</span>}</Ask>
      <div class="pool">
        {items.filter((i) => placed[i] == null).map((i) => (
          <button aria-label={a.items[i].img && !a.items[i].text ? `Hình ${items.indexOf(i) + 1}` : undefined} class={`opt ${sel === i ? 'sel' : ''}`} style={{ minHeight: '80px', minWidth: '80px' }} draggable
            onDragStart={(e) => e.dataTransfer?.setData('text', String(i))} onClick={() => setSel(i)}>
            <Pic m={a.items[i].img} ctx={ctx} size={56} />{a.items[i].text && <span style={{ fontSize: '18px' }}>{a.items[i].text}</span>}
          </button>
        ))}
      </div>
      <div class="bins">
        {a.bins.map((b, bi) => (
          <div class={`bin ${sel != null ? 'sel' : ''}`} style={badBin === bi ? { animation: 'shake .4s', borderColor: 'var(--pink)' } : undefined}
            onClick={() => drop(bi)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); drop(bi, +(e.dataTransfer?.getData('text') ?? -1)); }}>
            <h4>{b}</h4>
            <div class="in">{Object.entries(placed).filter(([, v]) => v === bi).map(([k]) => <Pic m={a.items[+k].img} ctx={ctx} size={40} />)}</div>
          </div>
        ))}
      </div>
    </>
  );
}

const negated = (s: string) => /\b(not|never|no|don't|doesn't|can't)\b/i.test(s);

function SpeakV({ a, ctx }: { a: Extract<Activity, { type: 'speak' }>; ctx: Ctx }) {
  const [tries, setTries] = useState(0);
  const [live, setLive] = useState(false);
  const [res, setRes] = useState<Speech.ListenResult | null>(null);
  const fails = useRef(0); // số lần chưa được: nói chưa đúng hoặc máy nghe không ra
  useEffect(() => { setTries(0); setRes(null); fails.current = 0; }, [a.id]);
  const idle = useRef<any>(0);
  useEffect(() => () => { Speech.stop(); clearTimeout(idle.current); }, []); // thoát giữa chừng: tắt micro, hủy hẹn giờ
  // Mầm non: không chấm, chỉ nhại rồi khen. Máy không có micro / chưa đồng ý: cũng vậy.
  const scored = ctx.level !== 'kinder' && Speech.canUse();
  const go = async () => {
    // Không chấm điểm (Mầm non / chưa cho micro): vẫn hiện nút 🎤 cho bé nói to, nghe 2,5 giây rồi khen. Không ghi âm.
    if (!scored) {
      if (live) return;
      setLive(true); sfx('cham');
      // Chưa bật micro thì ghi "đã luyện, chưa chấm" (cờ fairSpeak); Mầm non vốn không chấm.
      idle.current = setTimeout(() => { setLive(false); sfx('sao'); ctx.done(true, 1, undefined, isOn('fairSpeak') && ctx.level !== 'kinder'); }, 2500);
      return;
    }
    if (live) return Speech.stop();
    if (isOn('fairSpeak') && fails.current >= 2) return; // đã cho qua, đang chuyển câu
    setLive(true); setRes(null);
    const expected = [a.say, ...(a.accept ?? [])];
    const r = await Speech.listen({ expected, level: ctx.level === 'easy' ? 'easy' : 'normal' });
    // Trả lời tự do: máy bỏ qua từ thừa, nên "I never ..." khi câu gợi ý không phủ định thì không tính đúng
    if (a.frame && r.ok && r.alternatives.length && r.alternatives.every((x) => negated(x)) && !expected.some(negated)) r.ok = false;
    const fair = isOn('fairSpeak');
    // Thừa hoặc thiếu "not", "can't", "never" là chưa đúng.
    // Máy nghe ra nhiều phương án ngang điểm thì chỉ cần một phương án đúng ý.
    const level = ctx.level === 'easy' ? 'easy' : 'normal';
    if (fair && r.ok && !a.frame && !r.alternatives.some((h) => expected.some((e) => Speech.samePolarity(h, [e]) && Speech.scoreOne(h, e, level).score >= r.score))) r.ok = false;
    // Từ ngắn dễ nghe nhầm: lần đầu mời nghe mẫu và nói lại, lần sau nương tay.
    // Bài kiểm tra chỉ tính lần đầu nên không bắt nói lại.
    if (fair && r.ok && !a.frame && !ctx.exam && tries === 0 && !Speech.shortWordsHeard(r.alternatives, expected)) r.ok = false;
    setLive(false); setRes(r);
    if (r.reason) {
      // Lần thứ hai chưa được mà là do máy không nghe ra: nghe lại mẫu rồi đi tiếp, coi như chưa chấm (không trừ sao).
      if (fair && r.reason !== 'busy' && ++fails.current >= 2) { sfx('cham'); void Promise.resolve(a.audio ? say(ctx, a.audio) : machineSay(a.say)).catch(() => {}).then(() => ctx.done(false, Math.max(1, tries), undefined, true)); }
      return;
    }
    const n = tries + 1;
    setTries(n);
    const missed = a.frame ? undefined : r.words.filter((w) => !w.ok).map((w) => w.word);
    // Hai lần chưa được: nghe lại mẫu rồi cho qua, không chê, không bắt nói lần ba.
    if (fair && !r.ok && ++fails.current >= 2) { void Promise.resolve(a.audio ? say(ctx, a.audio) : machineSay(a.say)).catch(() => {}).then(() => ctx.done(false, n, missed)); return; }
    if (r.ok) { sfx('dung'); setTimeout(() => ctx.done(n === 1, n, a.frame ? undefined : r.words.filter((w) => !w.ok).map((w) => w.word)), 900); }
    else if (n >= 3) { sfx('cham'); setTimeout(() => ctx.done(false, n, a.frame ? undefined : r.words.filter((w) => !w.ok).map((w) => w.word)), 1200); }
    else { cheerWrong().then(() => { if (!a.frame) say(ctx, a.audio); }); }
  };
  return (
    <>
      <Ask a={a} ctx={ctx} />
      {a.img && <div class="fig"><Pic m={a.img} ctx={ctx} size={110} /></div>}
      <div class="glass" style={{ padding: '18px', borderRadius: '22px', textAlign: 'center' }}>
        <div class="sentence">{a.frame ?? a.say}</div>
        {a.bank && <p class="bank">{a.bank.map((w) => <span>{w}</span>)}</p>}
        {res && !res.reason && !a.frame && (
          <p style={{ fontSize: '22px' }}>{res.words.map((w) => <span style={{ color: w.ok ? 'var(--lime-ink)' : 'var(--pink-ink)', marginRight: '6px' }}>{isOn('britSpell') ? toUK(w.word) : w.word}</span>)}</p>
        )}
        {res?.reason && <p class="muted">{isOn('enUI') ? (res.reason === 'no-speech' ? "I can't hear you. Say it louder!" : res.reason === 'error' || res.reason === 'busy' ? 'Oops! Try again.' : "The mic doesn't work. Ask a parent.") : Speech.REASON_VI[res.reason]}</p>}
      </div>
      {/* Micro lỗi / máy không nghe được / con nói mãi chưa được: luôn có lối đi tiếp, không kẹt bài. */}
      {scored && !live && (res?.reason || tries > 0) && (
        <button class="link" style={{ alignSelf: 'center' }} onClick={() => { sfx('cham'); ctx.done(false, Math.max(1, tries), res && !res.reason && !a.frame ? res.words.filter((w) => !w.ok).map((w) => w.word) : undefined, res?.reason === 'denied' || res?.reason === 'error' || res?.reason === 'unsupported' || (isOn('fairSpeak') && res?.reason === 'no-speech')); }}>{isOn('enUI') ? 'Skip ➜' : 'Skip ➜ · Bỏ qua câu này'}</button>
      )}
      <div class="row" style={{ justifyContent: 'center' }}>
        {a.audio && <button class="btn" onClick={() => say(ctx, a.audio)}>🔊 Listen</button>}
        <button class={`btn pink ${live ? 'mic live' : ''}`} style={live ? { width: '80px', height: '80px', fontSize: '32px' } : undefined} onClick={go}>{live ? '👂' : '🎤 Say it!'}</button>
      </div>
    </>
  );
}

function CountV({ a, ctx }: { a: Extract<Activity, { type: 'count' }>; ctx: Ctx }) {
  const t = useTries(ctx);
  const [tapped, setTapped] = useState<number[]>([]);
  const [ok, setOk] = useState(false);
  const choices = useMemo(() => a.choices ?? shuffle([...new Set([a.n, Math.max(1, a.n - 1), a.n + 1, a.n + 2])].slice(0, 3)), [a.id]);
  const [bad, setBad] = useState<number[]>([]);
  useEffect(() => { setTapped([]); setOk(false); setBad([]); }, [a.id]);
  return (
    <>
      <Ask a={a} ctx={ctx}>{!a.prompt && <span>How many? 🔢</span>}</Ask>
      <div class="things glass">
        {Array.from({ length: a.n }, (_, i) => (
          <div class={`t ${tapped.includes(i) ? 'c' : ''}`} onClick={() => { if (!tapped.includes(i)) { setTapped([...tapped, i]); sfx('cham'); } }}>
            <Pic m={a.thing} ctx={ctx} size={isEmoji(a.thing) ? 44 : 56} />
          </div>
        ))}
      </div>
      <div class="numshow">{tapped.length || ''}</div>
      <div class="opts" style={{ gridTemplateColumns: `repeat(${choices.length}, minmax(0,1fr))` }}>
        {choices.map((c) => (
          <button class={`opt ${ok && c === a.n ? 'ok' : ''} ${bad.includes(c) ? 'bad done' : ''} ${t.hint && c === a.n ? 'hint' : ''}`}
            onClick={() => { if (ok) return; if (c === a.n) { setOk(true); setTimeout(() => t.right(), 700); } else { setBad([...bad, c]); t.wrong(); } }}>{c}</button>
        ))}
      </div>
    </>
  );
}

function NumberV({ a, ctx }: { a: Extract<Activity, { type: 'number' }>; ctx: Ctx }) {
  const t = useTries(ctx);
  const [v, setV] = useState('');
  const [bad, setBad] = useState(false);
  useEffect(() => setV(''), [a.id]);
  const check = () => {
    if (+v === a.answer && v !== '') t.right();
    else { t.wrong(); setBad(true); setTimeout(() => { setBad(false); setV(''); }, 500); }
  };
  return (
    <>
      <Ask a={a} ctx={ctx} />
      {a.img && <div class="fig"><Pic m={a.img} ctx={ctx} size={110} /></div>}
      <div class="numshow" style={bad ? { color: 'var(--pink-ink)', animation: 'shake .4s' } : undefined}>{v || '?'}</div>
      {t.hint && <p class="muted" style={{ textAlign: 'center' }}>💡 {a.answer}</p>}
      <div class="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].map((k) => (
          <button style={k === '✓' ? { background: 'var(--lime)', color: '#062033' } : undefined}
            onClick={() => (k === '⌫' ? setV(v.slice(0, -1)) : k === '✓' ? check() : v.length < 4 && setV(v + k))}>{k}</button>
        ))}
      </div>
    </>
  );
}

function FillV({ a, ctx }: { a: Extract<Activity, { type: 'fill' }>; ctx: Ctx }) {
  const t = useTries(ctx);
  const order = useMemo(() => shuffle(a.choices.map((_, i) => i)), [a.id]);
  const [ok, setOk] = useState(false);
  const [bad, setBad] = useState<number[]>([]);
  useEffect(() => { setOk(false); setBad([]); }, [a.id]);
  const [pre, post] = a.sentence.split('___');
  return (
    <>
      <Ask a={a} ctx={ctx}>{!a.prompt && <span>Fill in the blank ✏️</span>}</Ask>
      {a.img && <div class="fig"><Pic m={a.img} ctx={ctx} size={110} /></div>}
      <div class="sentence glass" style={{ padding: '16px', borderRadius: '22px' }}>{pre}<u>{ok ? a.choices[a.answer] : '     '}</u>{post}</div>
      <div class="pool">
        {order.map((i) => (
          <button class={`chip ${ok && i === a.answer ? 'ok' : ''} ${bad.includes(i) ? 'done' : ''} ${t.hint && i === a.answer ? 'opt hint' : ''}`} style={bad.includes(i) ? { opacity: 0.35 } : undefined}
            onClick={() => { if (ok || bad.includes(i)) return; if (i === a.answer) { setOk(true); setTimeout(() => t.right(), 800); } else { setBad([...bad, i]); t.wrong(); } }}>{a.choices[i]}</button>
        ))}
      </div>
    </>
  );
}

function ReadV({ a, ctx }: { a: Extract<Activity, { type: 'read' }>; ctx: Ctx }) {
  const [cur, setCur] = useState(-1);
  const [vi, setVi] = useState(-1);
  const run = useRef(0);
  useEffect(() => () => { run.current++; stopClip(); }, []);
  const playAll = async () => {
    const id = ++run.current;
    for (let i = 0; i < a.sentences.length && run.current === id; i++) { setCur(i); await say(ctx, a.sentences[i].audio); }
    if (run.current === id) setCur(-1);
  };
  const one = (i: number) => { run.current++; setCur(i); setVi(i); void say(ctx, a.sentences[i].audio); };
  return (
    <>
      <Ask a={a} ctx={ctx} />
      {a.img && <div class="fig" style={{ fontSize: '56px' }}><Pic m={a.img} ctx={ctx} size={56} /></div>}
      {a.hidden ? <div class="glass passage" style={{ textAlign: 'center' }}>{a.title && <h3>{a.title}</h3>}{cur < 0 ? isOn('enUI') ? '🎧 Tap Listen!' : '🎧 Bấm Listen rồi nghe nhé' : `🔊 ${cur + 1}/${a.sentences.length}`}</div> : <div class="glass passage">
        {a.title && <h3>{a.title}</h3>}
        {a.sentences.map((s, i) => <span class={cur === i ? 'now' : ''} onClick={() => one(i)}>{s.text} </span>)}
        {vi >= 0 && a.sentences[vi].vi && <small>🇻🇳 {a.sentences[vi].vi}</small>}
      </div>}
      <div class="row" style={{ justifyContent: 'center' }}>
        <button class="btn" onClick={playAll}>🔊 Listen</button>
        <button class="btn lime" onClick={() => { run.current++; stopClip(); ctx.done(true, 1); }}>Next ➜</button>
      </div>
    </>
  );
}

// colour hay color đều đúng.
const norm = (s: string) => toUS(s.toLowerCase()).replace(/[.!?,]+/g, '').replace(/\s+/g, ' ').trim();

/** Từ cùng nghĩa: câu chỉ nhìn hình (không nghe đọc) thì viết từ nào cũng đúng. */
const SAME = ['mother mom mum', 'father dad', 'grandmother grandma', 'grandfather grandpa', 'bike bicycle', 'plane airplane aeroplane', 'cook chef', 'present gift', 'rabbit bunny', 'sick ill',
  'math maths', 'bookstore bookshop', 'jacket coat', 'flashlight torch', 'ox bull', 'above over', 'light lamp', 'hello hi'].map((x) => x.split(' '));

function WriteV({ a, ctx }: { a: Extract<Activity, { type: 'write' }>; ctx: Ctx }) {
  const t = useTries(ctx);
  const word = a.word.toLowerCase();
  const pool = useMemo(() => shuffleDifferent([...word].map((c, i) => ({ c, i }))), [a.id]);
  const [built, setBuilt] = useState<{ c: string; i: number }[]>([]);
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const [ok, setOk] = useState(false);
  const en = isOn('enUI');
  // Lời đề không có tiếng thì đọc bằng giọng máy
  useEffect(() => { if (en && !a.audio && a.prompt) void machineSay(a.prompt); }, [a.id]);
  // Câu không có tiếng và không cho sẵn ý: bé bấm nghe từ cần viết thay cho nghĩa tiếng Việt
  const hear = () => void sayUrl(ctx.resolve(`audio/w-${toUS(word).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.mp3`), word);
  // Nút nổi 'Ask' đè lên câu và nút Check khi bàn phím mở: ẩn trong lúc viết
  useEffect(() => { document.body.classList.add('in-write'); return () => document.body.classList.remove('in-write'); }, []);
  const finish = () => { setOk(true); setTimeout(() => t.right(), 800); };
  const miss = () => { t.wrong(); setBad(true); setTimeout(() => { setBad(false); setBuilt([]); setText(''); }, 600); };
  const add = (p: { c: string; i: number }) => {
    if (ok || bad) return;
    // Sai nhiều lần: chỉ nhận đúng chữ tiếp theo (chữ đó sáng lên).
    if (t.hint && p.c !== word[built.length]) { void cheerWrong(); return; }
    const b = [...built, p];
    setBuilt(b);
    if (b.length === word.length) b.map((x) => x.c).join('') === word ? finish() : miss();
  };
  const check = () => {
    const v = norm(text);
    if (ok || bad || !v) return;
    const hit = (a.accept ?? (a.audio ? [word] : [word, ...(SAME.find((g) => g.includes(word)) ?? [])])).find((x) => norm(x) === v || (!!a.frame && norm(a.frame.replace('___', x)) === v));
    if (hit) { setText(hit); finish(); } else miss();
  };
  const shown = a.mode === 'letters' ? built.map((x) => x.c).join('') : ok ? word : '';
  const [pre, post] = a.frame ? a.frame.split('___') : ['', ''];
  return (
    <>
      <Ask a={a} ctx={ctx} />
      {a.img && <div class="fig"><Pic m={a.img} ctx={ctx} size={80} /></div>}
      {!en && a.vi && <p class="muted" style={{ margin: 0, textAlign: 'center' }}>{a.vi}</p>}
      {en && !a.audio && !a.accept && <div class="row" style={{ justifyContent: 'center' }}><button class="btn" onClick={hear}>🔊 Listen</button></div>}
      {a.frame && <div class="sentence glass" style={{ padding: '16px', borderRadius: '22px' }}>{pre}<u>{ok ? (a.accept ? norm(text) : a.word) : '______'}</u>{post}</div>}
      {a.accept && <p class="bank">{a.accept.map((w) => <span>{w}</span>)}</p>}
      {a.mode === 'letters' ? (
        <>
          <div class="slots letters" style={bad ? { animation: 'shake .4s', borderColor: 'var(--pink)' } : undefined}>
            {[...word].map((c, i) => <i class={i < shown.length ? 'on' : ''} onClick={() => !ok && setBuilt(built.slice(0, i))}>{c === ' ' ? '␣' : shown[i] ?? ''}</i>)}
          </div>
          <div class="pool">{pool.filter((p) => !built.includes(p)).map((p) => <button class={`chip ${t.hint && p.c === word[built.length] ? 'hint' : ''}`} onClick={() => add(p)}>{p.c === ' ' ? '␣' : p.c}</button>)}</div>
        </>
      ) : (
        <form class="writebox" onSubmit={(e) => { e.preventDefault(); check(); }}>
          <input value={text} onInput={(e) => setText((e.target as HTMLInputElement).value)} aria-label={en ? 'Type the word' : 'Gõ từ tiếng Anh'} placeholder="…" enterkeyhint="done"
            autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck={false} style={bad ? { animation: 'shake .4s', borderColor: 'var(--pink)' } : ok ? { borderColor: 'var(--lime)' } : undefined} />
          <button class="btn lime" type="submit">✓ Check</button>
        </form>
      )}
      {t.hint && a.mode === 'type' && !a.accept && <p class="muted" style={{ textAlign: 'center' }}>💡 {t.tries >= 4 ? word : word.slice(0, Math.ceil(word.length / 2)) + '…'}</p>}
    </>
  );
}

/** Vẽ một hoạt động bất kỳ từ dữ liệu. */
export function ActivityView({ a, ctx }: { a: Activity; ctx: Ctx }) {
  switch (a.type) {
    case 'flashcard': return <FlashcardV key={a.id} a={a} ctx={ctx} />;
    case 'read': return <ReadV key={a.id} a={a} ctx={ctx} />;
    case 'write': return <WriteV key={a.id} a={a} ctx={ctx} />;
    case 'choice': case 'listen': return <ChoiceV key={a.id} a={a} ctx={ctx} />;
    case 'match': return <MatchV key={a.id} a={a} ctx={ctx} />;
    case 'order': return <OrderV key={a.id} a={a} ctx={ctx} />;
    case 'sort': return <SortV key={a.id} a={a} ctx={ctx} />;
    case 'speak': return <SpeakV key={a.id} a={a} ctx={ctx} />;
    case 'count': return <CountV key={a.id} a={a} ctx={ctx} />;
    case 'number': return <NumberV key={a.id} a={a} ctx={ctx} />;
    case 'fill': return <FillV key={a.id} a={a} ctx={ctx} />;
    case 'find': return <FindV key={a.id} a={a} ctx={ctx} />;
    case 'shop': return <ShopV key={a.id} a={a} ctx={ctx} />;
  }
}
