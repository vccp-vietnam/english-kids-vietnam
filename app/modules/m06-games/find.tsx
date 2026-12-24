/** Trò "Tìm hình" (mục 3): nghe "Find the monkey!" rồi chạm đúng vật trong cảnh ghép. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { playClip, sfx, stopClip } from '../m02-audio';
import { cheerWrong } from '../m19-cheer/cheer';
import type { Ctx } from './activities';
import { shuffle, type Find, type Media } from './types';

/** Cảnh vườn thú dọc 360×430: cây, đồi, hàng rào, hồ nước, tảng băng. */
function Zoo() {
  return (
    <g>
      <defs><linearGradient id="find-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc4f0" /><stop offset="1" stop-color="#cdf3ff" /></linearGradient></defs>
      <rect width="360" height="430" fill="url(#find-sky)" />
      <circle cx="215" cy="36" r="20" fill="#ffd66b" />
      <path d="M0 150q90-60 190-20t170-30v330H0z" fill="#8fd47a" />
      <path d="M0 215q110-30 220-6t140-10v231H0z" fill="#6cc466" />
      <path d="M0 300q120-24 240-2t120-8v140H0z" fill="#e9d28f" />
      <path d="M40 215V110" stroke="#8a5a2a" stroke-width="16" stroke-linecap="round" />
      <path d="M44 128q40 4 110-18" stroke="#8a5a2a" stroke-width="9" fill="none" stroke-linecap="round" />
      {[[30, 76, 44], [78, 58, 36], [20, 118, 26]].map(([x, y, r]) => <circle cx={x} cy={y} r={r} fill="#3a9a52" />)}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <path d={`M${i * 40 + 4} 196v22`} stroke="#c98a4a" stroke-width="5" />)}
      <path d="M0 203h360" stroke="#c98a4a" stroke-width="5" />
      <ellipse cx="82" cy="366" rx="86" ry="42" fill="#3fa9dd" />
      <path d="M40 378h30M100 388h34" stroke="#d6f6ff" stroke-width="3" stroke-linecap="round" />
      <path d="M246 392l24-34h56l24 34z" fill="#eef9ff" stroke="#9fdcf5" stroke-width="3" />
    </g>
  );
}

const shelf = (y: number) => <path d={`M14 ${y}h332`} stroke="#b9783f" stroke-width="10" stroke-linecap="round" />;

/** Trong nhà: tường, cửa sổ mờ, hai kệ gỗ, sàn. */
function Room() {
  return (
    <g>
      <rect width="360" height="430" fill="#fde8c4" />
      <rect x="118" y="6" width="124" height="66" rx="8" fill="#d8f0ff" stroke="#e7c48d" stroke-width="5" />
      <rect y="272" width="360" height="158" fill="#d9a066" />
      {[312, 352, 392].map((y) => <path d={`M0 ${y}h360`} stroke="#c58a50" stroke-width="2" />)}
      {shelf(118)}{shelf(228)}
      <ellipse cx="180" cy="362" rx="150" ry="46" fill="#f4c9d6" opacity=".7" />
    </g>
  );
}

/** Cửa hàng / chợ / căng tin: mái che sọc, kệ, quầy. */
function Shop() {
  return (
    <g>
      <rect width="360" height="430" fill="#fff3d6" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <path d={`M${i * 40} 0h40v30q-20 22-40 0z`} fill={i % 2 ? '#ffffff' : '#ff8a7a'} />)}
      {shelf(118)}{shelf(228)}
      <rect y="344" width="360" height="86" fill="#c98a4a" />
      <rect y="344" width="360" height="12" fill="#a86a33" />
    </g>
  );
}

function Sky() {
  return (
    <g>
      <rect width="360" height="430" fill="#bfeaff" />
      {[[170, 46], [190, 40], [206, 50]].map(([x, y]) => <circle cx={x} cy={y} r="18" fill="#fff" />)}
    </g>
  );
}

/** Công viên, sân trường, vườn, sân bóng. */
function Park() {
  return (
    <g>
      <Sky />
      <path d="M0 140q90-50 190-16t170-22v328H0z" fill="#9ada80" />
      <path d="M0 225q110-30 220-6t140-10v221H0z" fill="#7cca6c" />
      <path d="M0 330q120-26 240-4t120-8v112H0z" fill="#ecd598" />
    </g>
  );
}

/** Bờ hồ: bờ cỏ phía trên, mặt nước ở giữa, bờ cát phía dưới. */
function Lake() {
  return (
    <g>
      <Sky />
      <path d="M0 140q90-40 190-12t170-18v320H0z" fill="#8fd47a" />
      <path d="M0 230q90-18 180 0t180 0v120q-90 18-180 0t-180 0z" fill="#4fb6e6" />
      {[[30, 250], [140, 336], [300, 326]].map(([x, y]) => <path d={`M${x} ${y}h34`} stroke="#d6f6ff" stroke-width="3" stroke-linecap="round" />)}
      <path d="M0 350q90 18 180 0t180 0v80H0z" fill="#ecd598" />
    </g>
  );
}

/** Bến xe: nhà, vỉa hè, lòng đường. */
function Street() {
  return (
    <g>
      <Sky />
      {[[8, 100, '#f6b7a0'], [96, 84, '#f9dc8f'], [184, 108, '#bcd8a8'], [272, 92, '#c9c1f0']].map(([x, y, c]) => <rect x={x} y={y} width="80" height={215 - (y as number)} rx="6" fill={c as string} />)}
      <rect y="210" width="360" height="30" fill="#d9d4cb" />
      <rect y="240" width="360" height="100" fill="#8b919c" />
      {[20, 120, 220, 320].map((x) => <path d={`M${x} 327h36`} stroke="#fff" stroke-width="5" />)}
      <rect y="340" width="360" height="90" fill="#d9d4cb" />
    </g>
  );
}

const SCENES = { zoo: Zoo, room: Room, shop: Shop, park: Park, lake: Lake, street: Street };

export function FindV({ a, ctx }: { a: Find; ctx: Ctx }) {
  const targets = useMemo(() => shuffle(a.items).slice(0, a.rounds), [a.id]);
  const [n, setN] = useState(0);
  const [hit, setHit] = useState('');
  const [bad, setBad] = useState('');
  const [rWrong, setRWrong] = useState(0);
  const wrongs = useRef(0);
  const busy = useRef(false);
  const seq = useRef(0); // đã chạm đúng / chạm lần mới thì chuỗi tiếng cũ không hỏi lại nữa
  const timers = useRef<any[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  const want = targets[n];
  const Bg = SCENES[a.scene];
  const play = (m?: Media) => (m ? playClip(ctx.resolve(m)).catch(() => {}) : Promise.resolve());
  const ask = () => play(want.ask.audio);
  // Nút nổi 'Ask' che góc dưới của cảnh: ẩn trong lúc chơi (dùng chung lớp với trò đi chợ)
  useEffect(() => { document.body.classList.add('in-shop'); return () => { document.body.classList.remove('in-shop'); seq.current++; timers.current.forEach(clearTimeout); stopClip(); }; }, []);
  useEffect(() => { setHit(''); setBad(''); setRWrong(0); busy.current = false; const id = setTimeout(ask, 350); return () => clearTimeout(id); }, [n]);
  const tap = (word: string, audio?: Media) => {
    if (hit) return;
    if (word === want.word) {
      seq.current++; setHit(word); setBad(''); sfx('dung'); play(audio);
      later(() => { if (n + 1 < targets.length) setN(n + 1); else ctx.done(wrongs.current === 0, wrongs.current + 1); }, 1500);
    } else {
      if (busy.current) return;
      busy.current = true; wrongs.current++; setRWrong((x) => x + 1); setBad(word);
      // Chạm nhầm: đọc tên con vừa chạm (bé học thêm), nhắc thử lại rồi hỏi lại câu cũ.
      const id = ++seq.current;
      play(audio).then(() => (seq.current === id ? cheerWrong() : undefined)).then(() => {
        if (seq.current !== id) return;
        busy.current = false; setBad(''); void ask();
      });
    }
  };
  return (
    <>
      <div class="ask glass">
        <img class="guide" src={`${import.meta.env.BASE_URL}img/${ctx.guide === 'pu' ? 'pu' : 'sam'}.svg`} alt="" />
        <div class="txt">{ctx.showText ? want.ask.text : '👂 Listen and find!'}</div>
        <button class="btn spk" aria-label="Nghe lại" onClick={() => { seq.current++; busy.current = false; setBad(''); void ask(); }}>🔊</button>
      </div>
      <svg class="find-scene" viewBox="0 0 360 430" data-want={want.word}>
        <Bg />
        {a.items.map((it) => (
          <g class={`find-it${bad === it.word ? ' bad' : ''}${hit === it.word ? ' hit' : ''}`} role="button" aria-label={it.word} data-word={it.word} onClick={() => tap(it.word, it.audio)}>
            {hit === it.word && <circle cx={it.x} cy={it.y} r={it.size * 0.66} fill="#fff" fill-opacity=".55" stroke="#22a447" stroke-width="5" />}
            {rWrong >= 2 && !hit && it.word === want.word && <circle class="find-hint" cx={it.x} cy={it.y} r={it.size * 0.66} fill="none" stroke="#ff8a00" stroke-width="5" />}
            <circle cx={it.x} cy={it.y} r={it.size * 0.55} fill="transparent" />
            {/* Hình trong bài có thể là emoji hoặc tranh (đường dẫn file trong gói) */}
            {/\.(svg|png|jpe?g|webp)$/i.test(it.img)
              ? <image href={ctx.resolve(it.img)} x={it.x - it.size / 2} y={it.y - it.size / 2} width={it.size} height={it.size} />
              : <text x={it.x} y={it.y} font-size={it.size} text-anchor="middle" dominant-baseline="central">{it.img}</text>}
          </g>
        ))}
        {[hit, bad].map((w) => { const it = a.items.find((i) => i.word === w); return it ? <text class="find-word" x={Math.min(310, Math.max(50, it.x))} y={it.y + it.size * 0.66 + 12} text-anchor="middle">{it.word}</text> : null; })}
      </svg>
      <div class="find-stars">{targets.map((_, i) => <span class={i < n || (i === n && hit) ? '' : 'off'}>⭐</span>)}</div>
    </>
  );
}
