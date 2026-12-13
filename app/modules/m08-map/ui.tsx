/** Bản đồ phiêu lưu + kệ huy hiệu + chúc mừng (M8). Giao diện của con: tiếng Anh đơn giản. */
import { useEffect, useState } from 'preact/hooks';
import { on, isOn, getSetting } from '../../core';
import { sfx } from '../m02-audio';
import { listChildren, type Child } from '../m07-profiles';
import { ISLANDS, PATH, islandState, type IslandDef } from './islands';
import { BADGES, getRewards, type BadgeId, type Rewards } from './rewards';
import '../../ui/kit.css';
import '../../ui/map.css';

const base = import.meta.env.BASE_URL;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

function useRewards(childId: string) {
  const [r, setR] = useState<Rewards | null>(null);
  useEffect(() => {
    const load = () => getRewards(childId).then(setR);
    load();
    const a = on('reward:changed', (e) => e.childId === childId && load());
    const b = on('data:replaced', load);
    return () => { a(); b(); };
  }, [childId]);
  return r;
}

/** Sương phủ + quả cầu "?" cho đảo chưa tới. */
function Mist({ d, soon }: { d: IslandDef; soon?: boolean }) {
  const blobs: [number, number, number][] = [[-0.38, 0.05, 0.22], [-0.15, -0.08, 0.28], [0.12, -0.05, 0.27], [0.36, 0.06, 0.22], [0, 0.12, 0.3]];
  return (
    <g>
      <g filter="url(#mb6)" opacity={soon ? 0.7 : 0.5}>
        {blobs.map(([dx, dy, r]) => <circle cx={d.x + dx * d.w} cy={d.y - 6 + dy * d.w} r={r * d.w} fill={soon ? '#7A8BA8' : '#A9C8FF'} />)}
      </g>
      <circle cx={d.x} cy={d.y - 10} r="17" fill="url(#morb)" />
      <text x={d.x} y={d.y - 3} text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="20" fill="#5A3A00">{soon ? '…' : '?'}</text>
    </g>
  );
}

export function WorldMap(props: { child: Child; onIsland: (d: IslandDef) => void; onSwitch?: () => void }) {
  const c = props.child;
  const r = useRewards(c.id);
  const [sheet, setSheet] = useState<null | 'badges' | IslandDef>(null);
  const lib = isOn('library');
  const here = ISLANDS.find((i) => i.id === c.level)!;
  const litUntil = PATH.indexOf(c.level);
  const seg = (a: IslandDef, b: IslandDef) => `M${a.x} ${a.y} Q${(a.x + b.x) / 2 + 40} ${(a.y + b.y) / 2} ${b.x} ${b.y}`;
  const tap = (d: IslandDef) => {
    sfx('cham');
    const st = islandState(d.id, c.level, lib);
    if (st === 'misty' || st === 'soon') setSheet(d);
    else props.onIsland(d);
  };
  return (
    <div class="map-wrap">
      <div class="mapbar">
        <button class="who" onClick={props.onSwitch} aria-label="Đổi hồ sơ"><span>{c.avatar}</span><span>{c.name}</span></button>
        <button class="pill" aria-label="Sao" onClick={() => setSheet('badges')}>⭐ {r?.stars ?? 0}</button>
        <button class="pill" aria-label="Chuỗi ngày" onClick={() => setSheet('badges')}>🔥 {r?.streak ?? 0}</button>
        <button class="pill" aria-label="Huy hiệu" onClick={() => setSheet('badges')}>🏅 {r?.badges.length ?? 0}</button>
      </div>
      <div class="map">
        <img src={`${base}img/map/world.svg`} alt="" />
        <svg viewBox="0 0 390 844" aria-hidden="true">
          <defs>
            <filter id="mb6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
            <filter id="mb3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
            <radialGradient id="morb" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFF6CC" /><stop offset=".6" stop-color="#FFD66B" /><stop offset="1" stop-color="#F0A020" /></radialGradient>
          </defs>
          {PATH.slice(0, -1).map((id, i) => {
            const a = ISLANDS.find((x) => x.id === id)!, b = ISLANDS.find((x) => x.id === PATH[i + 1])!;
            const lit = i < litUntil;
            return (
              <g>
                {lit && <path d={seg(a, b)} stroke="#7DF9FF" stroke-width="10" stroke-opacity=".25" fill="none" filter="url(#mb3)" />}
                <path d={seg(a, b)} stroke={lit ? '#7DF9FF' : '#9FB8FF'} stroke-width={lit ? 5 : 4} stroke-opacity={lit ? 0.95 : 0.35} fill="none" stroke-linecap="round" stroke-dasharray="1 12" />
              </g>
            );
          })}
          <ellipse cx={here.x} cy={here.y} rx={here.w * 0.62} ry={here.w * 0.2} fill="none" stroke="#FFD66B" stroke-width="3" opacity=".9" style={{ filter: 'drop-shadow(0 0 6px #FFD66B)' }} />
          {ISLANDS.map((d) => { const st = islandState(d.id, c.level, lib); return st === 'misty' || st === 'soon' ? <Mist d={d} soon={st === 'soon'} /> : null; })}
        </svg>
        {ISLANDS.map((d) => (
          <>
            <button class="hot" style={{ left: pct(d.x, 390), top: pct(d.y, 844), width: pct(d.w, 390), height: pct(d.w * 0.75, 844) }} aria-label={d.name} onClick={() => tap(d)} />
            <div class="lab" style={{ left: pct(d.x, 390), top: pct(d.y + d.w * 0.32, 844) }}>{d.name}<small>{d.vi.includes('·') ? d.vi.split('·')[1].trim() : d.vi}</small></div>
          </>
        ))}
        <div class="start" style={{ left: pct(here.x + here.w * 0.18, 390), top: pct(here.y - 16, 844) }}>Start here!</div>
        <div class="me" style={{ left: pct(here.x - here.w * 0.3, 390), top: pct(here.y + 6, 844) }}>{c.avatar}</div>
      </div>
      {sheet === 'badges' && r && <BadgeSheet r={r} child={c} onClose={() => setSheet(null)} />}
      {sheet && sheet !== 'badges' && (
        <div class="sheet" onClick={() => setSheet(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ textAlign: 'center' }}>
            <img class="mascot" src={`${base}img/pu.svg`} alt="" />
            {islandState(sheet.id, c.level, lib) === 'soon' ? (
              <>
                <h2>{sheet.name}</h2>
                <p>Coming soon! 🌱</p>
                <button class="btn wide" onClick={() => setSheet(null)}>OK</button>
              </>
            ) : (
              <>
                <h2>{sheet.name} is still sleeping… 😴</h2>
                <p>Try <b style={{ color: 'var(--star)' }}>{here.name}</b> first!</p>
                <button class="btn lime wide" onClick={() => { setSheet(null); props.onIsland(here); }}>Go to {here.name} ➜</button>
                <button class="btn ghost wide" onClick={() => { const d = sheet; setSheet(null); props.onIsland(d); }}>Peek inside 👀</button>
              </>
            )}
          </div>
        </div>
      )}
      <BadgeCelebration childId={c.id} />
    </div>
  );
}

export function BadgeSheet(props: { r: Rewards; child: Child; onClose: () => void }) {
  const has = new Map(props.r.badges.map((b) => [b.id, b.at]));
  const [sibs, setSibs] = useState<{ c: Child; stars: number }[]>([]);
  const board = getSetting('leaderboard');
  useEffect(() => {
    if (!board) return;
    listChildren().then(async (l) => setSibs((await Promise.all(l.map(async (c) => ({ c, stars: (await getRewards(c.id)).stars })))).sort((a, b) => b.stars - a.stars)));
  }, [board]);
  return (
    <div class="sheet" onClick={props.onClose}>
      <div onClick={(e) => e.stopPropagation()}>
        <h2 style={{ textAlign: 'center' }}>{props.child.avatar} My treasures</h2>
        <div class="row" style={{ justifyContent: 'center' }}>
          <span class="pill">⭐ {props.r.stars} stars</span>
          <span class="pill">🔥 {props.r.streak} days</span>
          <span class="pill">🎧 {props.r.listenMin} min</span>
        </div>
        <div class="badges">
          {(Object.keys(BADGES) as BadgeId[]).map((id) => (
            <div class={`badge ${has.has(id) ? '' : 'off'}`}>
              <span class="i">{BADGES[id].icon}</span>
              <b>{BADGES[id].en}</b>
              <small>{has.has(id) ? '✓' : BADGES[id].how}</small>
            </div>
          ))}
        </div>
        {board && sibs.length > 1 && (
          <>
            <h3>🏆 Our family</h3>
            {sibs.map((s, i) => <div class="rank"><b>{i + 1}</b><span style={{ fontSize: '26px' }}>{s.c.avatar}</span><span style={{ flex: 1 }}>{s.c.name}</span><b>⭐ {s.stars}</b></div>)}
          </>
        )}
        <button class="btn wide" onClick={props.onClose}>OK</button>
      </div>
    </div>
  );
}

/** Hiện chúc mừng khi con có huy hiệu mới. */
export function BadgeCelebration({ childId }: { childId: string }) {
  const [b, setB] = useState<BadgeId | null>(null);
  useEffect(() => on('reward:badge', (e) => { if (e.childId === childId) { sfx('sao'); setB(e.badge); } }), [childId]);
  if (!b) return null;
  return (
    <div class="celebrate" onClick={() => setB(null)}>
      <div class="glass">
        <span class="i">{BADGES[b].icon}</span>
        <h2 style={{ color: 'var(--star)', fontSize: '30px' }}>New badge!</h2>
        <h3>{BADGES[b].en}</h3>
        <button class="btn lime wide" onClick={() => setB(null)}>Yay! 🎉</button>
      </div>
    </div>
  );
}
