/** Hiệu ứng thưởng ngẫu nhiên sau mỗi thành công (mục 15) + pháo hoa nhỏ khi khen (mục 6). */
import { useEffect, useState } from 'preact/hooks';
import { sfx } from '../m02-audio';
import { fanfare } from './cheer';
import { ALL_STICKERS, openBox } from './stickers';
import { say } from './voice';
import './cheer.css';

const rand = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Mưa hạt emoji bay lên/rơi xuống. */
export function Burst({ icons, n = 14, dir = 'up' }: { icons: string[]; n?: number; dir?: 'up' | 'down' }) {
  return (
    <div class={`fxburst ${dir}`} aria-hidden="true">
      {range(n).map((i) => <i style={{ left: `${(i * 97) % 100}%`, animationDelay: `${(i % 7) * 0.08}s`, fontSize: `${22 + (i % 4) * 8}px` }}>{icons[i % icons.length]}</i>)}
    </div>
  );
}

/** Pháo hoa nhỏ mỗi lần đúng. */
export const MiniFireworks = () => <Burst icons={['✨', '🎉', '⭐', '🎊']} n={10} />;

export type RewardKind = 'box' | 'fireworks' | 'laurel' | 'cup' | 'stars' | 'candy' | 'balloons';
const SMALL: RewardKind[] = ['box', 'fireworks', 'stars', 'candy', 'balloons', 'box'];
const BIG: RewardKind[] = ['cup', 'laurel', 'box', 'fireworks'];
export const pickReward = (stars: number, big = false, last?: RewardKind): RewardKind => {
  const pool = (big || stars === 3 ? BIG : SMALL).filter((k) => k !== last);
  return rand(pool);
};
let lastKind: RewardKind | undefined;

const BODY: Record<Exclude<RewardKind, 'box'>, { icon: string; en: string; icons: string[]; dir: 'up' | 'down' }> = {
  fireworks: { icon: '🎆', en: 'Fireworks!', icons: ['🎆', '🎇', '✨', '🎉'], dir: 'up' },
  laurel: { icon: '🏵️', en: 'A laurel wreath for you!', icons: ['🌿', '⭐', '✨'], dir: 'down' },
  cup: { icon: '🏆', en: 'You won the cup!', icons: ['🎊', '🎉', '⭐', '🏅'], dir: 'down' },
  stars: { icon: '🌟', en: 'Stars for your bag!', icons: ['⭐', '🌟', '✨'], dir: 'up' },
  candy: { icon: '🍬', en: 'Candy rain!', icons: ['🍬', '🍭', '🍫', '🧁'], dir: 'down' },
  balloons: { icon: '🎈', en: 'Balloons!', icons: ['🎈', '🎈', '🎉'], dir: 'up' },
};

/** Phần thưởng sau một bước/bài. big = xong cả bài (lễ trao cúp, nhạc chiến thắng). */
export function Reward(p: { childId: string | null; stars: number; big?: boolean }) {
  const [kind] = useState<RewardKind>(() => (lastKind = pickReward(p.stars, !!p.big, lastKind)));
  const [box, setBox] = useState<'closed' | 'open'>('closed');
  const [got, setGot] = useState<{ sticker: string | null; owned: number } | null>(null);
  useEffect(() => { if (p.big) { fanfare(); say('g-big', 'Hooray! You did it!'); } else if (kind !== 'box') sfx('sao'); }, []);
  if (kind === 'box') {
    const open = async () => {
      if (box === 'open') return;
      setBox('open'); sfx('sao');
      setGot(p.childId ? await openBox(p.childId) : { sticker: rand(ALL_STICKERS), owned: 0 });
    };
    return (
      <div class="reward">
        {box === 'open' && <Burst icons={['🎉', '✨', '🎊']} />}
        <button class={`gift ${box}`} onClick={open} aria-label="Open the gift">{box === 'closed' ? '🎁' : got?.sticker ?? '🌟'}</button>
        <div class="rtxt">{box === 'closed' ? 'Tap to open!' : got?.sticker ? `New sticker! (${got.owned}/${ALL_STICKERS.length})` : 'You have all stickers!'}</div>
      </div>
    );
  }
  const b = BODY[kind];
  return (
    <div class="reward">
      <Burst icons={b.icons} dir={b.dir} n={p.big ? 24 : 16} />
      <div class={`rbig ${p.big ? 'big' : ''}`}>{b.icon}</div>
      <div class="rtxt">{b.en}</div>
    </div>
  );
}
