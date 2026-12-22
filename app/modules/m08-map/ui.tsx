/** Bản đồ phiêu lưu + kệ huy hiệu + chúc mừng (M8). Giao diện của con: tiếng Anh đơn giản. */
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { on, isOn, getSetting } from '../../core';
import { sfx } from '../m02-audio';
import { listChildren, type Child } from '../m07-profiles';
import { ISLANDS, islandState, type IslandDef } from './islands';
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

export function WorldMap(props: { child: Child; onIsland: (d: IslandDef) => void; onSwitch?: () => void }) {
  const c = props.child;
  const r = useRewards(c.id);
  const [sheet, setSheet] = useState<null | 'badges' | IslandDef>(null);
  const lib = isOn('library');
  const here = ISLANDS.find((i) => i.id === c.level)!;
  // Mở bản đồ: cuộn sẵn tới chỗ của con
  const view = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const v = view.current; if (v) v.scrollTop = (here.y / 1120) * v.scrollHeight - v.clientHeight * 0.5; }, [here.id]);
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
      <div class="map-view" ref={view}>
        <div class="map">
          <img src={`${base}img/map/world.webp`} alt="" />
          {ISLANDS.map((d) => (
            <>
              <button class="hot" style={{ left: pct(d.x, 360), top: pct(d.y, 1120), width: pct(d.w, 360), height: pct(d.h, 1120) }} aria-label={d.name} onClick={() => tap(d)} />
              <div class={`lab ${d.id === here.id ? 'here' : ''}`} style={{ left: pct(Math.min(d.x, 282), 360), top: pct(d.ly, 1120) }}>{d.name}<small>{d.vi.includes('·') ? d.vi.split('·')[1].trim() : d.vi}</small></div>
            </>
          ))}
          {here.me && <div class="me" style={{ left: pct(here.me[0], 360), top: pct(here.me[1], 1120) }}>{c.avatar}</div>}
        </div>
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
                <p>Try <b style={{ color: 'var(--star-ink)' }}>{here.name}</b> first!</p>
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
        <h2 style={{ color: 'var(--star-ink)', fontSize: '30px' }}>New badge!</h2>
        <h3>{BADGES[b].en}</h3>
        <button class="btn lime wide" onClick={() => setB(null)}>Yay! 🎉</button>
      </div>
    </div>
  );
}
