/** Bé đọc lại từng câu của trang truyện (mục 16): micro nghe, tô từ đúng/chưa đúng, đọc tốt cả trang thì được thưởng. Giọng bé chỉ giữ tạm để nghe lại, không lưu. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { pause, playClip, sfx, stopClip } from '../m02-audio';
import * as Speech from '../m03-speech';
import { cheerRight, cheerWrong } from '../m19-cheer/cheer';
import { MiniFireworks } from '../m19-cheer/fx';
import { startTake, type Take } from './recorder';

/** Có máy Android không cho vừa thu vừa nhận dạng giọng: lỗi 2 lần liền khi đang thu thì thôi thu, ưu tiên chấm điểm. */
let recFails = 0;

/** Tô màu theo từng chữ trên trang: máy chấm theo từ đã mở rút gọn ("can't" → "can not") nên phải gộp lại. */
export function tokenMarks(line: string, words: { ok: boolean }[]): { text: string; ok: boolean }[] {
  let k = 0;
  return line.split(/\s+/).filter(Boolean).map((text) => {
    const part = words.slice(k, (k += Speech.normalize(text).length));
    return { text, ok: part.every((w) => w.ok) };
  });
}

/** Số sao của một trang: tỉ lệ từ đọc đúng (lấy lần đọc tốt nhất của mỗi câu; câu bỏ qua tính 0). */
export const pageStars = (ratios: number[]): 0 | 1 | 2 | 3 => {
  const s = ratios.reduce((a, b) => a + b, 0) / Math.max(1, ratios.length);
  return s >= 0.9 ? 3 : s >= 0.7 ? 2 : s >= 0.4 ? 1 : 0;
};

export function ReadAloud(p: { lines: string[]; level: 'kinder' | 'easy' | 'normal'; hear: (i: number) => void; onClose: () => void }) {
  const [n, setN] = useState(0);
  const [live, setLive] = useState(false);
  const [res, setRes] = useState<Speech.ListenResult | null>(null);
  const [tries, setTries] = useState(0);
  const [end, setEnd] = useState<0 | 1 | 2 | 3 | null>(null);
  const best = useRef<number[]>(p.lines.map(() => 0));
  const gone = useRef(false);
  const timer = useRef<any>(0);
  const [mine, setMine] = useState('');
  const take = useRef<Take | null>(null);
  // Đổi câu / thoát: bỏ bản thu.
  useEffect(() => () => { if (mine) URL.revokeObjectURL(mine); }, [mine]);
  // Mầm non / chưa bật micro: không chấm, không tính sao.
  const scored = p.level !== 'kinder' && Speech.canUse();
  useEffect(() => { document.body.classList.add('in-shop'); return () => { gone.current = true; document.body.classList.remove('in-shop'); Speech.stop(); stopClip(); void take.current?.stop().then((u) => u && URL.revokeObjectURL(u)); clearTimeout(timer.current); }; }, []);

  const next = () => {
    stopClip(); setMine(''); setRes(null); setTries(0);
    if (n + 1 < p.lines.length) return setN(n + 1);
    const stars = scored ? pageStars(best.current) : 0;
    setEnd(stars);
    if (!scored || stars >= 2) void cheerRight();
  };
  const go = async () => {
    stopClip(); pause(); // ngắt giọng mẫu / giọng truyện: micro chỉ được nghe bé
    if (!scored) {
      if (live) return;
      setLive(true); sfx('cham');
      timer.current = setTimeout(() => { setLive(false); next(); }, 3000);
      return;
    }
    if (live) return Speech.stop();
    setLive(true); setRes(null); setMine('');
    // Gọi nhận dạng trước (ngay trong lần chạm), rồi mới mở thu âm song song.
    const heard = Speech.listen({ expected: p.lines[n], level: p.level === 'easy' ? 'easy' : 'normal', timeoutMs: 10000 });
    const t = (take.current = recFails < 2 ? startTake() : null);
    const r = await heard;
    const url = t ? await t.stop() : null;
    take.current = null;
    if (gone.current) { if (url) URL.revokeObjectURL(url); return; }
    if (t) recFails = r.reason === 'error' || r.reason === 'no-speech' ? recFails + 1 : 0;
    if (url) { if (r.reason) URL.revokeObjectURL(url); else setMine(url); }
    setLive(false); setRes(r);
    if (r.reason) return;
    setTries((t) => t + 1);
    best.current[n] = Math.max(best.current[n], r.words.filter((w) => w.ok).length / Math.max(1, r.words.length));
    if (r.ok) sfx('dung'); else void cheerWrong();
  };

  if (end != null)
    return (
      <div class="ra glass">
        {scored ? <div class="stars">{[1, 2, 3].map((k) => <i class={k <= end ? '' : 'off'}>⭐</i>)}</div> : <div class="ra-big">👏</div>}
        <p class="ra-line">{!scored ? 'You did it!' : end >= 2 ? 'Great reading!' : 'Good try!'}</p>
        {(!scored || end >= 2) && <MiniFireworks />}
        <div class="row">
          <button class="btn ghost" onClick={() => { best.current = p.lines.map(() => 0); setN(0); setEnd(null); }}>🔁 Again</button>
          <button class="btn lime" onClick={p.onClose}>Next ➜</button>
        </div>
      </div>
    );

  const done = !!res && !res.reason;
  return (
    <div class="ra glass">
      <small class="muted">🎤 Your turn! {n + 1}/{p.lines.length}</small>
      <p class="ra-line">
        {done ? tokenMarks(p.lines[n], res!.words).map((w, i) => <span key={i} class={w.ok ? 'ok' : 'no'}>{w.text} </span>) : p.lines[n]}
      </p>
      {res?.reason && <p class="muted">{Speech.REASON_VI[res.reason]}</p>}
      <div class="row">
        <button class="btn" aria-label="Nghe mẫu" onClick={() => { Speech.stop(); stopClip(); p.hear(n); }}>🔊</button>
        <button class={`btn pink ${live ? 'mic live' : ''}`} onClick={go}>{live ? '👂' : done ? '🎤 Again' : '🎤 Read'}</button>
        {(done && (res!.ok || tries >= 3)) && <button class="btn lime" onClick={next}>Next ➜</button>}
      </div>
      {mine && !live && <button class="btn ghost" onClick={() => { pause(); stopClip(); void playClip(mine).catch(() => {}); }}>🎧 My voice</button>}
      {scored && !live && (res?.reason || (done && !res!.ok && tries < 3)) && <button class="link" onClick={next}>Skip ➜ · Bỏ qua câu này</button>}
      {p.level !== 'kinder' && !scored && <p class="muted">Bố mẹ: cho phép micro trong Sổ liên lạc (máy Chrome/Safari) thì app mới chấm được.</p>}
    </div>
  );
}
