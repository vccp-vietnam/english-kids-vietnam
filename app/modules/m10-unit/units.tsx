/** Danh sách Unit Global Success từng lớp + màn chọn Unit (M10). */
import { useEffect, useState } from 'preact/hooks';
import { listProgress } from '../m06-games';
import { navigate } from '../../core';
import { GRADE_EN, type Child, type Grade } from '../m07-profiles';

const TABS: Grade[] = ['g1', 'g2', 'g3', 'g4', 'g5'];
import * as Audio from '../m02-audio';

import { UNIT_DATA } from './units.gen';

/** Tên Unit Global Success từng lớp (sinh từ tools/gen/english/gN.txt). `pack` có giá trị khi đã làm nội dung. */
export const UNITS: Partial<Record<Grade, { n: number; title: string; pack?: string }[]>> = UNIT_DATA as Partial<Record<Grade, { n: number; title: string; pack?: string }[]>>;
/** Lớp chưa có danh sách: hiện số Unit (lớp 1–2: 16 Unit, lớp 3–5: 20 Unit), chờ nội dung. */
const COUNT: Record<Grade, number> = { k: 0, g1: 16, g2: 16, g3: 20, g4: 20, g5: 20 };
export function unitsOf(g: Grade): { n: number; title: string; pack?: string }[] {
  return UNITS[g] ?? Array.from({ length: COUNT[g] }, (_, i) => ({ n: i + 1, title: `Unit ${i + 1}` }));
}
/** Sau Unit này có bài Review (rương báu). */
export const REVIEW_AFTER = [5, 10, 15, 20];

export function UnitList(p: { child: Child; grade: Grade; onOpen: (packId: string) => void; onBack: () => void }) {
  const [stars, setStars] = useState<Record<string, number>>({});
  useEffect(() => { listProgress(p.child.id).then((l) => setStars(Object.fromEntries(l.map((x) => [x.lessonId, x.stars])))); }, [p.child.id]);
  // ⭐ = lớp con đang học trên trường (Unit bám sách giáo khoa của lớp đó).
  const mine = p.child.grade ?? p.child.level;
  const [g, setG0] = useState<Grade>(p.grade);
  useEffect(() => setG0(p.grade), [p.grade]);
  // Đổi tab thì đổi luôn địa chỉ (#/english/g4), để vào bài rồi quay lại vẫn đúng lớp đang xem.
  const setG = (x: Grade) => { setG0(x); navigate(`/english/${x}`, true); };
  const list = unitsOf(g);
  // Lớp 1–2 (16 Unit): Review sau Unit 4/8/12/16; lớp 3–5 (20 Unit): sau Unit 5/10/15/20.
  const revAt = list.length === 16 ? [4, 8, 12, 16] : REVIEW_AFTER;
  return (
    <div class="play">
      <div class="play-top">
        <button class="xbtn" aria-label="Quay lại" onClick={p.onBack}>←</button>
        <h2 style={{ flex: 1, fontSize: '24px', color: 'var(--glow)' }}>📘 {GRADE_EN[g]} · Units</h2>
      </div>
      <div class="rtabs" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}>
        {TABS.map((x) => (
          <button class={`${x === g ? 'on' : ''} ${x === mine ? 'mine' : ''}`} style={{ '--rc': 'var(--glow)' } as any} onClick={() => { Audio.sfx('cham'); setG(x); }}>
            <span>{x === mine ? '⭐' : '📘'}</span><small>{GRADE_EN[x]}</small>
          </button>
        ))}
      </div>
      <p class="muted" style={{ textAlign: 'center', margin: 0 }}>Choose a unit! · Chọn bài con đang học trên lớp{g !== mine && mine !== 'k' ? (TABS.indexOf(g) > TABS.indexOf(mine) ? ' · Lớp trên: học vượt, có thể hơi khó' : ' · Lớp dưới: ôn lại bài cũ') : ''}</p>
      <div class="units">
        {list.map((u) => (
          <>
            <button class={`unit ${u.pack ? 'open' : 'soon'}`} onClick={() => { if (u.pack) { Audio.sfx('cham'); p.onOpen(u.pack); } }}>
              <span class="num">{u.n}</span>
              <span><b>{UNITS[g] ? `Unit ${u.n} · ` : ''}{u.title}</b></span>
              <span class="st">{u.pack ? (stars[`${g}-u${u.n}`] ? '⭐'.repeat(stars[`${g}-u${u.n}`]) : '▶ Play') : '🔒 soon'}</span>
            </button>
            {revAt.includes(u.n) && (() => {
              const k = revAt.indexOf(u.n) + 1;
              const st = stars[`${g}-review${k}`];
              return list.some((x) => x.pack && x.n <= u.n) ? (
                <button class="unit review open" onClick={() => { Audio.sfx('cham'); navigate(`/review/${g}/${k}`); }}>
                  <span class="num">🎁</span><span><b>Review {k}</b><small class="muted"> · Ôn tập Unit {(revAt[k - 2] ?? 0) + 1}–{u.n}</small></span>
                  <span class="st">{st ? '⭐'.repeat(st) : '▶ Play'}</span>
                </button>
              ) : <div class="unit review soon"><span class="num">🎁</span><span><b>Review {k}</b><small class="muted"> · soon</small></span></div>;
            })()}
          </>
        ))}
      </div>
    </div>
  );
}
