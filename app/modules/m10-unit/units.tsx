/** Danh sách Unit Global Success từng lớp + màn chọn Unit (M10). */
import { useEffect, useState } from 'preact/hooks';
import { listProgress, type Progress } from '../m06-games';
import { isOn, navigate } from '../../core';
import { EXAMS } from './exam';
import { GRADE_EN, type Child, type Grade } from '../m07-profiles';

const TABS: Grade[] = ['g1', 'g2', 'g3', 'g4', 'g5'];
import * as Audio from '../m02-audio';

import { listPacks, fileUrl } from '../m04-packs';
import { UNIT_DATA } from './units.gen';

export interface UnitInfo { n: number; title: string; vi?: string; emoji?: string; pack?: string }
/** Tên Unit Global Success từng lớp (sinh từ tools/gen/english/gN.txt). `pack` có giá trị khi đã làm nội dung. */
export const UNITS: Partial<Record<Grade, UnitInfo[]>> = UNIT_DATA as Partial<Record<Grade, UnitInfo[]>>;
/** Lớp chưa có danh sách: hiện số Unit (lớp 1–2: 16 Unit, lớp 3–5: 20 Unit), chờ nội dung. */
const COUNT: Record<Grade, number> = { k: 0, g1: 16, g2: 16, g3: 20, g4: 20, g5: 20 };
export function unitsOf(g: Grade): UnitInfo[] {
  return UNITS[g] ?? Array.from({ length: COUNT[g] }, (_, i) => ({ n: i + 1, title: `Unit ${i + 1}` }));
}
/** Unit đang học: Unit dở dang gần nhất, không có thì Unit đầu tiên chưa có sao. (Mã tiến độ của Unit là "g1-u3", không phải mã gói.) */
export function currentUnit(g: Grade, progress: Progress[]): UnitInfo | undefined {
  const us = unitsOf(g).filter((u) => u.pack);
  const by = new Map(progress.map((p) => [p.lessonId, p]));
  const at = (u: UnitInfo) => by.get(`${g}-u${u.n}`);
  const open = us.filter((u) => at(u) && !at(u)!.stars).sort((a, b) => (at(a)!.lastDoneAt < at(b)!.lastDoneAt ? 1 : -1));
  return open[0] ?? us.find((u) => !at(u)?.stars) ?? us[us.length - 1];
}
/** Mã gói → địa chỉ ảnh bìa (chỉ các bài đã có tranh). */
export function useCovers(): Record<string, string> {
  const [m, setM] = useState<Record<string, string>>({});
  useEffect(() => { listPacks().then((l) => setM(Object.fromEntries(l.filter((x) => x.cover).map((x) => [x.id, fileUrl(x, x.cover!)]))), () => {}); }, []);
  return m;
}
/** Sau Unit này có bài Review (rương báu). */
export const REVIEW_AFTER = [5, 10, 15, 20];

const Stars = ({ n }: { n: number }) => <span class="st" aria-label={`${n}/3 sao`}>{[1, 2, 3].map((k) => <i class={`sao ${k <= n ? '' : 'off'}`} />)}</span>;

export function UnitList(p: { child: Child; grade: Grade; onOpen: (packId: string) => void; onBack: () => void }) {
  const [prog, setProg] = useState<Progress[]>([]);
  useEffect(() => { listProgress(p.child.id).then(setProg); }, [p.child.id]);
  const stars: Record<string, number> = Object.fromEntries(prog.map((x) => [x.lessonId, x.stars]));
  const covers = useCovers();
  // Ảnh bìa không tải được (mất mạng, bài chưa tải) thì hiện biểu tượng.
  const [lost, setLost] = useState<string[]>([]);
  // ⭐ = lớp con đang học trên trường (Unit bám sách giáo khoa của lớp đó).
  const mine = p.child.grade ?? p.child.level;
  const [g, setG0] = useState<Grade>(p.grade);
  useEffect(() => setG0(p.grade), [p.grade]);
  const list = unitsOf(g);
  const cur = currentUnit(g, prog)?.n;
  // Lớp 1–2 (16 Unit): Review sau Unit 4/8/12/16; lớp 3–5 (20 Unit): sau Unit 5/10/15/20.
  const revAt = list.length === 16 ? [4, 8, 12, 16] : REVIEW_AFTER;
  return (
    <div class="play">
      <div class="play-top">
        <button class="xbtn" aria-label="Quay lại" onClick={p.onBack}>←</button>
        <h2 style={{ flex: 1, fontSize: '23px' }}>{GRADE_EN[g]}</h2>
      </div>
      <p class="muted" style={{ margin: 0 }}>Chọn bài con đang học trên lớp{g !== mine && mine !== 'k' ? (TABS.indexOf(g) > TABS.indexOf(mine) ? '. Lớp trên: học vượt, có thể hơi khó' : '. Lớp dưới: ôn lại bài cũ') : ''}</p>
      <div class="units">
        {list.map((u) => (
          <>
            <button class={`unit ${u.pack ? 'open' : 'soon'} ${u.n === cur ? 'now' : ''}`} onClick={() => { if (u.pack) { Audio.sfx('cham'); p.onOpen(u.pack); } }}>
              <span class="cov">{u.pack && covers[u.pack] && !lost.includes(u.pack) ? <img src={covers[u.pack]} alt="" loading="lazy" onError={() => setLost((x) => [...x, u.pack!])} /> : u.emoji ?? '📘'}</span>
              <span class="tx"><small>Unit {u.n}{u.vi ? `: ${u.vi}` : ''}</small><b>{u.title}</b>
                {!u.pack ? <small class="st">Coming soon</small> : u.n === cur ? <span class="go">▶ Học tiếp</span> : <Stars n={stars[`${g}-u${u.n}`] ?? 0} />}
              </span>
            </button>
            {revAt.includes(u.n) && (() => {
              const k = revAt.indexOf(u.n) + 1;
              const st = stars[`${g}-review${k}`];
              return list.some((x) => x.pack && x.n <= u.n) ? (
                <button class="unit review open" onClick={() => { Audio.sfx('cham'); navigate(`/review/${g}/${k}`); }}>
                  <span class="cov"><img src={`${import.meta.env.BASE_URL}img/ui/i-chest.webp`} alt="" /></span>
                  <span class="tx"><b>Review {k}</b><small>Ôn tập Unit {(revAt[k - 2] ?? 0) + 1}–{u.n}</small>{st ? <Stars n={st} /> : null}</span>
                </button>
              ) : <div class="unit review soon"><span class="cov">🎁</span><span class="tx"><b>Review {k}</b><small>Coming soon</small></span></div>;
            })()}
            {isOn('exam') && EXAMS.includes(`${g}-${revAt.indexOf(u.n) + 1}`) && (
              <button class="unit review open" onClick={() => { Audio.sfx('cham'); navigate(`/exam/${g}/${revAt.indexOf(u.n) + 1}`); }}>
                <span class="cov">📝</span>
                <span class="tx"><b>Kiểm tra 4 kỹ năng</b><small>Unit {(revAt[revAt.indexOf(u.n) - 1] ?? 0) + 1}–{u.n} (bản thử)</small>{stars[`${g}-test${revAt.indexOf(u.n) + 1}`] ? <Stars n={stars[`${g}-test${revAt.indexOf(u.n) + 1}`]} /> : null}</span>
              </button>
            )}
          </>
        ))}
      </div>
    </div>
  );
}
