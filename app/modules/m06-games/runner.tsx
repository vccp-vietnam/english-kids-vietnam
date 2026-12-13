/** Chạy một chuỗi hoạt động: thanh tiến độ, khen, màn kết thúc có sao (M6). */
import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx, stopClip } from '../m02-audio';
import { emit } from '../../core';
import { ActivityView, type Ctx } from './activities';
import { summarize, type Activity, type ActivityResult, type Media, type PlayLevel } from './types';
import '../../ui/kit.css';
import '../../ui/play.css';

const PRAISE = ['Great job!', 'Super!', 'Well done!', 'Awesome!', 'Yay!'];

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
}

export function Runner(p: RunnerProps) {
  useEffect(() => () => stopClip(), []); // rời bước/màn hình: ngắt tiếng đang đọc
  const [i, setI] = useState(0);
  const [cheer, setCheer] = useState<string | null>(null);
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
    done: (firstTry, tries, missedWords) => {
      if (results.current.some((r) => r.id === a.id)) return; // chạm 2 lần
      results.current.push({ id: a.id, type: a.type, firstTry, tries, missedWords });
      if (a.type !== 'flashcard') { setCheer(PRAISE[Math.floor(Math.random() * PRAISE.length)]); setTimeout(() => setCheer(null), 900); }
      if (i + 1 < p.activities.length) setTimeout(() => setI(i + 1), a.type === 'flashcard' ? 0 : 500);
      else {
        const s = summarize(results.current);
        setTimeout(() => { sfx('sao'); setEnd(s); }, 600);
      }
    },
  };

  if (end)
    return (
      <div class="play">
        <div class="done-scr glass" style={{ borderRadius: '28px' }}>
          <img class="mascot" src={`${import.meta.env.BASE_URL}img/${ctx.guide}.svg`} alt="" />
          <h2 style={{ fontSize: '34px', color: 'var(--glow)' }}>{end.stars === 3 ? 'Amazing!' : end.stars === 2 ? 'Great job!' : 'Good try!'}</h2>
          <div class="stars">{[1, 2, 3].map((k) => <i class={k <= end.stars ? '' : 'off'} style={{ animationDelay: `${k * 0.2}s` }}>⭐</i>)}</div>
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
      {cheer && <div class="cheer"><div>{cheer}</div></div>}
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
