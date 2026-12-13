/** M11 · Mảng C Toán tiếng Anh — Đảo Toán 6 vùng (Mầm non → lớp 5). Bài chạy bằng trình 7 bước của M10. Xem MODULE.md. */
import { useEffect, useState } from 'preact/hooks';
import * as Audio from '../m02-audio';
import { listProgress } from '../m06-games';
import { GRADE_EN, type Child, type Grade } from '../m07-profiles';
import '../../ui/kit.css';
import '../../ui/play.css';

export const M11_VERSION = 'm11-v0.1';

export interface Region { id: string; name: string; vi: string; grade: Grade; emoji: string; color: string; lessons: { pack: string; id: string; title: string; vi: string }[] }

/** 6 vùng của Đảo Toán theo giáo trình Toán tiếng Anh đã duyệt; bài xếp theo thứ tự bài Toán Kết nối tri thức. */
export const REGIONS: Region[] = [
  { id: 'counting-cove', name: 'Counting Cove', vi: 'Vịnh Đếm Số', grade: 'k', emoji: '🐚', color: '#7DF9FF', lessons: [{ pack: 'm-k-count5', id: 'm-k-count5', title: 'Count to 5', vi: 'Đếm đến 5' }] },
  { id: 'number-garden', name: 'Number Garden', vi: 'Vườn Con Số', grade: 'g1', emoji: '🌻', color: '#B6FF6B', lessons: [{ pack: 'm-g1-add10', id: 'm-g1-add10', title: 'Adding within 10', vi: 'Cộng trong phạm vi 10' }] },
  { id: 'clock-tower-town', name: 'Clock Tower Town', vi: 'Phố Tháp Đồng Hồ', grade: 'g2', emoji: '🕰️', color: '#FFD66B', lessons: [{ pack: 'm-g2-time', id: 'm-g2-time', title: 'Telling the time', vi: 'Xem đồng hồ' }] },
  { id: 'multiplication-mountain', name: 'Multiplication Mountain', vi: 'Núi Phép Nhân', grade: 'g3', emoji: '⛰️', color: '#FF7BE5', lessons: [{ pack: 'm-g3-times3', id: 'm-g3-times3', title: 'Times table of 3', vi: 'Bảng nhân 3' }] },
  { id: 'fraction-falls', name: 'Fraction Falls', vi: 'Thác Phân Số', grade: 'g4', emoji: '🌊', color: '#7DF9FF', lessons: [{ pack: 'm-g4-fractions', id: 'm-g4-fractions', title: 'Fractions', vi: 'Phân số' }] },
  { id: 'decimal-space-station', name: 'Decimal Space Station', vi: 'Trạm Vũ Trụ Thập Phân', grade: 'g5', emoji: '🚀', color: '#FFD66B', lessons: [{ pack: 'm-g5-decimals', id: 'm-g5-decimals', title: 'Decimals: tenths', vi: 'Số thập phân' }] },
];

export const regionFor = (g: Grade) => REGIONS.find((r) => r.grade === g) ?? REGIONS[0];

/** Đảo Toán: mọi vùng đều mở; vùng hợp lớp của con có vòng vàng "Start here!". */
export function MathIsland(p: { child: Child; onOpen: (packId: string) => void; onBack: () => void }) {
  const [stars, setStars] = useState<Record<string, number>>({});
  useEffect(() => { listProgress(p.child.id).then((l) => setStars(Object.fromEntries(l.filter((x) => x.strand === 'C').map((x) => [x.lessonId, x.stars])))); }, [p.child.id]);
  const mine = regionFor(p.child.level ?? p.child.grade);
  const total = Object.values(stars).reduce((a, b) => a + b, 0);
  return (
    <div class="play">
      <div class="play-top">
        <button class="xbtn" aria-label="Quay lại" onClick={p.onBack}>←</button>
        <h2 style={{ flex: 1, fontSize: '24px', color: 'var(--glow)' }}>🔢 Math Island</h2>
        <span class="chip">⭐ {total}</span>
      </div>
      <div class="regions">
        {REGIONS.map((r, i) => (
          <div class={`region ${r.id === mine.id ? 'here' : ''}`} style={{ '--rc': r.color, marginLeft: i % 2 ? '18%' : '0', marginRight: i % 2 ? '0' : '18%' } as any}>
            {r.id === mine.id && <span class="here-tag">Start here!</span>}
            <div class="rhead"><span class="re">{r.emoji}</span><span><b>{r.name}</b><small>{GRADE_EN[r.grade]} · {r.vi}</small></span></div>
            {r.lessons.map((l) => (
              <button class="rles" onClick={() => { Audio.sfx('cham'); p.onOpen(l.pack); }}>
                <span>{l.title}</span><span class="st">{stars[l.id] ? '⭐'.repeat(stars[l.id]) : '▶'}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
