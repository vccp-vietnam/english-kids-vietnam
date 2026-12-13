/** Danh sách Unit Global Success từng lớp + màn chọn Unit (M10). */
import { useEffect, useState } from 'preact/hooks';
import { listProgress } from '../m06-games';
import { GRADE_EN, type Child, type Grade } from '../m07-profiles';
import * as Audio from '../m02-audio';

/** Tên Unit lớp 3 (Global Success). Lớp khác điền khi làm tới. `pack` có giá trị khi đã làm nội dung. */
export const UNITS: Partial<Record<Grade, { n: number; title: string; pack?: string }[]>> = {
  g3: [
    'Hello', 'Our names', 'Our friends', 'Our bodies', 'My hobbies', 'Our school', 'Classroom instructions', 'My school things', 'Colours', 'Break time activities',
    'My family', "My friends' jobs", 'My house', 'My bedroom', 'At the dining table', 'My pets', 'Our toys', 'Playing and doing', 'Outdoor activities', 'At the zoo',
  ].map((title, i) => ({ n: i + 1, title, pack: i + 1 === 16 ? 'g3-u16-pets' : undefined })),
};
/** Sau Unit này có bài Review (rương báu). */
export const REVIEW_AFTER = [5, 10, 15, 20];

export function UnitList(p: { child: Child; grade: Grade; onOpen: (packId: string) => void; onBack: () => void }) {
  const [stars, setStars] = useState<Record<string, number>>({});
  useEffect(() => { listProgress(p.child.id).then((l) => setStars(Object.fromEntries(l.map((x) => [x.lessonId, x.stars])))); }, [p.child.id]);
  const list = UNITS[p.grade] ?? [];
  return (
    <div class="play">
      <div class="play-top">
        <button class="xbtn" aria-label="Quay lại" onClick={p.onBack}>←</button>
        <h2 style={{ flex: 1, fontSize: '24px', color: 'var(--glow)' }}>📘 {GRADE_EN[p.grade]} · Units</h2>
      </div>
      {!list.length && <p class="muted" style={{ textAlign: 'center' }}>Coming soon! 🌱</p>}
      <div class="units">
        {list.map((u) => (
          <>
            <button class={`unit ${u.pack ? 'open' : 'soon'}`} onClick={() => { if (u.pack) { Audio.sfx('cham'); p.onOpen(u.pack); } }}>
              <span class="num">{u.n}</span>
              <span><b>{u.title}</b>{!u.pack && <small class="muted"> · soon</small>}</span>
              {u.pack && <span class="st">{stars[`${p.grade}-u${u.n}`] ? '⭐'.repeat(stars[`${p.grade}-u${u.n}`]) : '▶'}</span>}
            </button>
            {REVIEW_AFTER.includes(u.n) && <div class="unit review soon"><span class="num">🎁</span><span><b>Review {REVIEW_AFTER.indexOf(u.n) + 1}</b><small class="muted"> · soon</small></span></div>}
          </>
        ))}
      </div>
    </div>
  );
}
