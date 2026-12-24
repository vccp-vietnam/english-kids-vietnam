/** Chạy một chuỗi hoạt động: thanh tiến độ, khen, màn kết thúc có sao (M6). */
import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx, stopClip } from '../m02-audio';
import { emit } from '../../core';
import { isOn } from '../../core/flags';
import { cheerRight, resetStreak } from '../m19-cheer/cheer';
import { MiniFireworks, Reward } from '../m19-cheer/fx';
import { currentChildId } from '../m07-profiles';
import { ActivityView, type Ctx } from './activities';
import { summarize, graded, type Activity, type ActivityResult, type Media, type PlayLevel } from './types';
import '../../ui/kit.css';
import '../../ui/play.css';


export interface RunnerProps {
  activities: Activity[];
  level: PlayLevel;
  resolve?: (m: Media) => string;
  guide?: 'pu' | 'sam';
  /** Hiện chữ lời đề (mặc định: chỉ lớp 3–5). */
  showText?: boolean;
  title?: string;
  onFinish: (r: { results: ActivityResult[]; score: number; stars: 1 | 2 | 3 }) => void;
  onExit?: () => void;
  /** Không hiện màn khen cuối (bài kiểm tra có bảng điểm riêng). */
  noEnd?: boolean;
}

export function Runner(p: RunnerProps) {
  const alive = useRef(true);
  useEffect(() => { resetStreak(); alive.current = true; return () => { alive.current = false; stopClip(); }; }, []); // rời bước/màn hình: ngắt tiếng đang đọc
  const [i, setI] = useState(0);
  const [cheer, setCheer] = useState<{ text: string; star: boolean } | null>(null);
  const [end, setEnd] = useState<ReturnType<typeof summarize> | null>(null);
  const results = useRef<ActivityResult[]>([]);
  const a = p.activities[i];
  const ctx: Ctx = {
    level: p.level,
    resolve: p.resolve ?? ((m) => m),
    showText: p.showText ?? p.level === 'normal',
    guide: p.guide ?? 'pu',
    activityId: a?.id,
    activityType: a?.type,
    exam: p.noEnd,
    done: (firstTry, tries, missedWords, noMic) => {
      if (results.current.some((r) => r.id === a.id)) return; // chạm 2 lần
      results.current.push({ id: a.id, type: a.type, firstTry, tries, missedWords, ...(noMic && { noMic }) });
      // Khen bằng giọng (mục 6): chờ đọc xong (tối đa ~1,8 giây) rồi mới sang câu sau, để giọng không bị cắt.
      let wait: Promise<unknown> = Promise.resolve();
      if (a.type !== 'flashcard' && a.type !== 'read') {
        const c = cheerRight();
        setCheer({ text: c.text, star: c.star }); setTimeout(() => setCheer(null), 1400);
        wait = Promise.race([c.spoken, new Promise((r) => setTimeout(r, 1800))]);
      }
      const next = () => wait.then(() => new Promise((r) => setTimeout(r, a.type === 'flashcard' ? 0 : 250)));
      if (i + 1 < p.activities.length) next().then(() => setI(i + 1));
      else {
        // Câu không chấm được (chưa bật micro) không tính vào sao.
        const s = summarize(isOn('fairSpeak') ? results.current.filter((r) => !r.noMic) : results.current);
        next().then(() => { if (p.noEnd) return alive.current && p.onFinish({ results: results.current, ...s }); sfx('sao'); setEnd(s); });
      }
    },
  };

  if (end && isOn('fairSpeak') && !graded(results.current))
    return (
      <div class="play">
        <div class="play-top"><button class="xbtn" aria-label="Thoát" onClick={() => p.onFinish({ results: results.current, ...end })}>✕</button></div>
        <div class="done-scr glass" style={{ borderRadius: '28px' }}>
          <img class="mascot" src={`${import.meta.env.BASE_URL}img/${ctx.guide}.svg`} alt="" />
          <h2 style={{ fontSize: '34px', color: 'var(--glow-ink)' }}>Well practised!</h2>
          <button class="btn lime wide" onClick={() => p.onFinish({ results: results.current, ...end })}>Continue ➜</button>
        </div>
      </div>
    );

  if (end)
    return (
      <div class="play">
        {/* ✕ ở màn khen: vẫn lưu kết quả như Continue rồi về danh sách bước */}
        <div class="play-top"><button class="xbtn" aria-label="Thoát" onClick={() => p.onFinish({ results: results.current, ...end })}>✕</button></div>
        <div class="done-scr glass" style={{ borderRadius: '28px' }}>
          <img class="mascot" src={`${import.meta.env.BASE_URL}img/${ctx.guide}.svg`} alt="" />
          <h2 style={{ fontSize: '34px', color: 'var(--glow-ink)' }}>{end.stars === 3 ? 'Amazing!' : end.stars === 2 ? 'Great job!' : 'Good try!'}</h2>
          <div class="stars">{[1, 2, 3].map((k) => <i class={k <= end.stars ? '' : 'off'} style={{ animationDelay: `${k * 0.2}s` }}>⭐</i>)}</div>
          <Reward childId={currentChildId()} stars={end.stars} />
          <button class="btn lime wide" onClick={() => p.onFinish({ results: results.current, ...end })}>Continue ➜</button>
        </div>
      </div>
    );

  return (
    <div class="play">
      <div class="play-top">
        {p.onExit && <button class="xbtn" aria-label="Thoát" onClick={() => { emit('lesson:quit', { where: (location.hash.slice(1) + ' ' + (p.title ?? '')).slice(0, 80), index: i, total: p.activities.length }); p.onExit!(); }}>✕</button>}
        <div class="pbar"><i style={{ width: `${(i / p.activities.length) * 100}%` }} /></div>
        <span class="muted" style={{ fontSize: '14px' }}>{i + 1}/{p.activities.length}</span>
      </div>
      {a && <ActivityView a={a} ctx={ctx} />}
      {cheer && <div class="cheer"><div class="cheer-bar"><img src={`${import.meta.env.BASE_URL}img/${ctx.guide}.svg`} alt="" />{cheer.text}</div><MiniFireworks /></div>}
    </div>
  );
}

declare module '../../core/events' {
  interface CoreEvents {
    /** Con sai nhiều lần, app tự cho qua câu. */
    'activity:giveup': { activity: string; type: string };
    /** Con bấm ✕ thoát giữa chừng một lượt chơi: đang ở câu index / total. */
    'lesson:quit': { where: string; index: number; total: number };
  }
}
