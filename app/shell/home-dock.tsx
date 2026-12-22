/** Thanh dưới của bản đồ: thẻ "Học tiếp" (một chạm vào bài đang dở) + 5 nút khu vực. */
import { useEffect, useState } from 'preact/hooks';
import { sfx } from '../modules/m02-audio';
import type { Child } from '../modules/m07-profiles';
import { useCovers } from '../modules/m10-unit';
import { useGifts } from '../modules/m17-gifts';
import { nextUnit } from '../modules/m19-cheer';

const ICONS = {
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  sounds: 'M3 17l4-11 4 11M4.500 13.500h5M14 6v11M14 13.500a3.300 3.300 0 1 1 0 1',
  words: 'M12 6.500C9.500 4.700 6.500 4.300 3.500 4.500v13.500c3-.2 6 .2 8.500 2 2.500-1.800 5.500-2.200 8.500-2V4.500c-3-.2-6 .2-8.500 2zM12 6.500V20',
  gifts: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-6-4-3.500-4S12 7 12 7s1-4 3.500-4S17 7 12 7',
  parents: 'M5 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5zM5 3v18M9 8h6M9 12h6',
};
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

export function HomeDock(p: { child: Child; onGo: (route: string) => void }) {
  const [u, setU] = useState<Awaited<ReturnType<typeof nextUnit>>>(null);
  const covers = useCovers();
  const gems = useGifts(p.child.id)?.gems ?? 0;
  useEffect(() => { nextUnit(p.child).then(setU); }, [p.child.id, p.child.level, p.child.grade]);
  const go = (to: string) => { sfx('cham'); p.onGo(to); };
  return (
    <div class="home-dock">
      {/* Giữ chỗ khi chưa đọc xong tiến độ để bản đồ không bị co lại sau khi đã cuộn tới chỗ của con */}
      {!u ? <div class="cont" /> : (
        <div class="cont">
          <span class="cov">{covers[u.pack] ? <img src={covers[u.pack]} alt="" /> : u.emoji ?? '📘'}</span>
          <span class="t"><small>Học tiếp</small><b>{u.n ? `Unit ${u.n}: ` : ''}{u.title}</b></span>
          <button class="btn star" onClick={() => go(u.grade === 'k' ? `/kinder/${u.pack}/play` : `/lesson/${u.pack}`)}>▶ Go!</button>
        </div>
      )}
      <nav>
        <button class="on" aria-current="page"><Icon d={ICONS.map} />Bản đồ</button>
        <button onClick={() => go('/phonics')}><Icon d={ICONS.sounds} />Âm chữ</button>
        <button onClick={() => go('/words')}><Icon d={ICONS.words} />Sổ từ</button>
        <button onClick={() => go('/gifts')}><Icon d={ICONS.gifts} />Tủ quà{gems > 0 && <span class="gf-badge">{gems > 999 ? '999+' : gems}</span>}</button>
        <button onClick={() => go('/parent')}><Icon d={ICONS.parents} />Bố mẹ</button>
      </nav>
    </div>
  );
}
