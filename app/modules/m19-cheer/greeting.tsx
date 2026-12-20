/** Lời chào đầu buổi (mục 5): "Good morning, <tên>! Today is <thứ>." + "Today we are learning: Unit X" + nút Let's go! vào đúng bài đang dở. */
import { useEffect, useState } from 'preact/hooks';
import { sfx, stopClip } from '../m02-audio';
import { getGifts } from '../m17-gifts/gifts';
import { listProgress } from '../m06-games/progress';
import { unitsOf } from '../m10-unit/units';
import type { Child, Grade } from '../m07-profiles';
import { machineSay, say, stopVoice } from './voice';
import './cheer.css';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const base = import.meta.env.BASE_URL;
let greeted = '';

export const partOfDay = (h: number): 'morning' | 'afternoon' | 'evening' => (h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening');
const dayDiff = (a: string, b: Date) => Math.round((b.getTime() - Date.parse(a + 'T00:00:00')) / 86_400_000);

/** Unit đang dở: Unit đầu tiên của lớp bé có bài mà chưa có sao. Mầm non chưa có Unit → null. */
export async function nextUnit(c: Child): Promise<{ n: number; title: string; pack: string; grade: Grade } | null> {
  const g = (c.grade ?? c.level) as Grade;
  if (g === 'k') return null;
  const done = new Set((await listProgress(c.id)).filter((p) => p.stars > 0).map((p) => p.lessonId));
  const us = unitsOf(g).filter((u) => u.pack);
  const u = us.find((x) => !done.has(x.pack!)) ?? us[us.length - 1];
  return u ? { n: u.n, title: u.title, pack: u.pack!, grade: g } : null;
}

export function Hello(p: { child: Child; onGo: (route: string) => void }) {
  const c = p.child;
  const [d, setD] = useState<{ unit: Awaited<ReturnType<typeof nextUnit>>; back: boolean } | null>(null);
  const [open, setOpen] = useState(greeted !== c.id);
  const now = new Date();
  const part = partOfDay(now.getHours());
  const day = DAYS[now.getDay()];

  useEffect(() => {
    if (!open) return;
    let off = false;
    (async () => {
      const [unit, g] = await Promise.all([nextUnit(c), getGifts(c.id)]);
      if (off) return;
      const back = !!g.lastDay && dayDiff(g.lastDay, now) >= 3;
      setD({ unit, back });
      // đọc nối nhau: chào → tên → hôm nay là thứ mấy → bài hôm nay
      if (back) await say('g-welcome', 'Welcome back! I missed you!');
      else { await say(`g-${part}`, `Good ${part}!`); if (!off) await machineSay(c.name); }
      if (off) return;
      await say('g-todayis', 'Today is'); if (off) return;
      await say(`d-${day.toLowerCase()}`, day); if (off || !unit) return;
      await say('g-learning', 'Today we are learning'); if (off) return;
      await say(`u-${unit.grade}-${unit.n}`, `Unit ${unit.n}. ${unit.title}`);
    })();
    return () => { off = true; stopClip(); stopVoice(); };
  }, [open, c.id]);

  if (!open || !d) return null;
  const close = () => { greeted = c.id; stopClip(); stopVoice(); setOpen(false); };
  const go = () => { sfx('cham'); close(); p.onGo(d.unit ? `/lesson/${d.unit.pack}` : '/kinder'); };
  return (
    <div class="greet" role="dialog" aria-label="Hello">
      <div class="glass">
        <img class="mascot" src={`${base}img/${now.getDate() % 2 ? 'pu' : 'sam'}.svg`} alt="" />
        <div class="g1">{d.back ? `Welcome back, ${c.name}!` : `Good ${part}, ${c.name}!`}</div>
        <div class="g2">{d.back ? 'I missed you! ' : ''}Today is {day}.</div>
        <div class="g3">{d.unit ? <>Today we are learning:<br />Unit {d.unit.n} – {d.unit.title}!</> : <>Let's play and learn!</>}</div>
        <button class="btn lime wide" onClick={go}>Let's go! ➜</button>
        <button class="link" style={{ marginTop: '10px' }} onClick={close}>Later · Để sau</button>
      </div>
    </div>
  );
}
