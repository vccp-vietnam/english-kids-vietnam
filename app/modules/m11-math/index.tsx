/** M11 · Mảng C Toán tiếng Anh — Đảo Toán 6 vùng (Mầm non → lớp 5). Bài chạy bằng trình 7 bước của M10. Xem MODULE.md. */
import { useEffect, useState } from 'preact/hooks';
import * as Audio from '../m02-audio';
import { listProgress } from '../m06-games';
import { GRADE_EN, type Child, type Grade } from '../m07-profiles';
import '../../ui/kit.css';
import '../../ui/play.css';
import { CURRICULUM, STRANDS, byStrand } from './curriculum';
export * from './curriculum';

export const M11_VERSION = 'm11-v0.2';

/** Lớp đã có đề kiểm tra Toán (gói content/math/m-<lớp>-test1). */
export const MATH_TESTS: Grade[] = ['g1', 'g2', 'g3', 'g4', 'g5'];

export interface Region { id: string; name: string; vi: string; grade: Grade; emoji: string; color: string; lessons: { pack: string; id: string; title: string; vi: string }[] }

/** 6 vùng của Đảo Toán theo giáo trình Toán tiếng Anh đã duyệt; bài xếp theo thứ tự bài Toán Kết nối tri thức. */
export const REGIONS: Region[] = [
  { id: 'counting-cove', name: 'Counting Cove', vi: 'Vịnh Đếm Số', grade: 'k', emoji: '🐚', color: '#6bb8e0', get lessons() { return lessonsOf(this.grade); } },
  { id: 'number-garden', name: 'Number Garden', vi: 'Vườn Con Số', grade: 'g1', emoji: '🌻', color: '#8cc95a', get lessons() { return lessonsOf(this.grade); } },
  { id: 'clock-tower-town', name: 'Clock Tower Town', vi: 'Phố Tháp Đồng Hồ', grade: 'g2', emoji: '🕰️', color: '#f7b733', get lessons() { return lessonsOf(this.grade); } },
  { id: 'multiplication-mountain', name: 'Multiplication Mountain', vi: 'Núi Phép Nhân', grade: 'g3', emoji: '⛰️', color: '#ee7f9f', get lessons() { return lessonsOf(this.grade); } },
  { id: 'fraction-falls', name: 'Fraction Falls', vi: 'Thác Phân Số', grade: 'g4', emoji: '🌊', color: '#6bb8e0', get lessons() { return lessonsOf(this.grade); } },
  { id: 'decimal-space-station', name: 'Decimal Space Station', vi: 'Trạm Vũ Trụ Thập Phân', grade: 'g5', emoji: '🚀', color: '#f7b733', get lessons() { return lessonsOf(this.grade); } },
];

/** Bài đã có của một lớp. */
export function lessonsOf(g: Grade) { return CURRICULUM[g].filter((t) => t.pack).map((t) => ({ pack: t.pack!, id: t.pack!, title: t.en, vi: t.vi })); }

export const regionFor = (g: Grade) => REGIONS.find((r) => r.grade === g) ?? REGIONS[0];

/** Đảo Toán: chọn vùng (mỗi lớp một vùng, mặc định vùng của con) → các mạch chủ đề → bài. Mọi vùng đều mở. */
export function MathIsland(p: { child: Child; onOpen: (packId: string) => void; onTest: (g: Grade) => void; onBack: () => void }) {
  const [stars, setStars] = useState<Record<string, number>>({});
  useEffect(() => { listProgress(p.child.id).then((l) => setStars(Object.fromEntries(l.filter((x) => x.strand === 'C').map((x) => [x.lessonId, x.stars])))); }, [p.child.id]);
  const mine = regionFor(p.child.level ?? p.child.grade);
  const [sel, setSel] = useState(mine.id);
  const r = REGIONS.find((x) => x.id === sel) ?? mine;
  const total = Object.values(stars).reduce((a, b) => a + b, 0);
  return (
    <div class="play">
      <div class="play-top">
        <button class="xbtn" aria-label="Quay lại" onClick={p.onBack}>←</button>
        <h2 style={{ flex: 1, fontSize: '24px', color: 'var(--glow-ink)' }}>🔢 Math Island</h2>
        <span class="chip">⭐ {total}</span>
      </div>
      <div class="rtabs">
        {REGIONS.map((x) => (
          <button class={`${x.id === sel ? 'on' : ''} ${x.id === mine.id ? 'mine' : ''}`} style={{ '--rc': x.color } as any} onClick={() => { Audio.sfx('cham'); setSel(x.id); }}>
            <span>{x.emoji}</span><small>{GRADE_EN[x.grade]}</small>
          </button>
        ))}
      </div>
      <div class={`region ${r.id === mine.id ? 'here' : ''}`} style={{ '--rc': r.color } as any}>
        {r.id === mine.id && <span class="here-tag">Start here!</span>}
        <div class="rhead"><span class="re">{r.emoji}</span><span><b>{r.name}</b><small>{GRADE_EN[r.grade]} · {r.vi}</small></span></div>
        {byStrand(r.grade).map(([sid, topics]) => (
          <div class="strand">
            <h4>{STRANDS[sid].icon} {STRANDS[sid].en} <small>· {STRANDS[sid].vi}</small></h4>
            {topics.map((t) => (
              <button class={`rles ${t.pack ? '' : 'soon'}`} disabled={!t.pack} onClick={() => { if (t.pack) { Audio.sfx('cham'); p.onOpen(t.pack); } }}>
                <span>{t.en}<small> · {t.vi}</small></span>
                <span class="st">{t.pack ? (stars[t.pack] ? '⭐'.repeat(stars[t.pack]) : '▶') : 'soon'}</span>
              </button>
            ))}
          </div>
        ))}
        {MATH_TESTS.includes(r.grade) && (
          <div class="strand">
            <button class="rles" onClick={() => { Audio.sfx('cham'); p.onTest(r.grade); }}>
              <span>📝 Math test<small> · Bài kiểm tra</small></span>
              <span class="st">{stars[`m-${r.grade}-test1`] ? '⭐'.repeat(stars[`m-${r.grade}-test1`]) : '▶'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
