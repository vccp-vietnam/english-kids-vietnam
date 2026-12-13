/** M17 · Tủ quà (đổi quà) + Tủ của con (quà đã có) + đồng hồ chăm chỉ. */
import { useEffect, useState } from 'preact/hooks';
import { on } from '../../core';
import { sfx } from '../m02-audio';
import type { Child } from '../m07-profiles';
import { GIFTS, TIERS, LEVELS, levelOf, streakBonus, canBuy, buy, getGifts, familyGifts, EARN, type GiftState, type Gift, type FamilyGift } from './gifts';
import '../../ui/kit.css';
import '../../ui/play.css';
import './gifts.css';

const base = import.meta.env.BASE_URL;

export function useGifts(childId: string): GiftState | null {
  const [s, setS] = useState<GiftState | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => getGifts(childId).then((x) => live && setS(x));
    load();
    const off = on('gifts:changed', (e) => { if (e.childId === childId) load(); });
    return () => { live = false; off(); };
  }, [childId]);
  return s;
}

/** Đồng hồ chăm chỉ: cấp, số ngày tới cấp sau, chuỗi ngày và hệ số thưởng. */
export function DiligenceMeter(p: { s: GiftState }) {
  const d = p.s.days.length;
  const { cur, next } = levelOf(d);
  const pct = next ? Math.round(((d - cur.days) / (next.days - cur.days)) * 100) : 100;
  const mult = streakBonus(p.s.streak || 1);
  return (
    <div class="glass gf-meter">
      <div class="gf-lv"><span class="gf-lvi">{cur.icon}</span><div><b>Level {cur.n} · {cur.en}</b><small>Cấp chăm chỉ: {cur.vi} · {d} ngày đã học</small></div></div>
      <div class="gf-bar"><i style={{ width: pct + '%' }} /></div>
      <small class="muted">{next ? <>Còn <b>{next.days - d} ngày học</b> nữa lên {next.icon} {next.vi} — mở quà đẹp hơn</> : 'Cấp cao nhất rồi! 🌟'}</small>
      <div class="gf-streak">🔥 {p.s.streak} day{p.s.streak === 1 ? '' : 's'} · thưởng mỗi ngày ×{mult} ({Math.round(EARN.dailyGoal * mult)} 💎)</div>
    </div>
  );
}

type Item = (Gift & { fam?: false }) | (FamilyGift & { fam: true; tier: 0 });

export function GiftRoom(p: { child: Child; onBack: () => void }) {
  const s = useGifts(p.child.id);
  const [tab, setTab] = useState<'shop' | 'mine'>('shop');
  const [fam, setFam] = useState<FamilyGift[]>([]);
  const [pick, setPick] = useState<Item | null>(null);
  const [joy, setJoy] = useState<Item | null>(null);
  useEffect(() => { const l = () => familyGifts().then(setFam); l(); return on('gifts:changed', (e) => { if (e.childId === '_family-gifts') l(); }); }, []);
  if (!s) return null;
  const lv = levelOf(s.days.length).cur.n;
  const has = (id: string) => s.owned.some((o) => o.id === id);
  const doBuy = async (it: Item) => {
    const r = await buy(p.child.id, it as any, !!it.fam);
    if (r === 'ok') { sfx('sao'); setPick(null); setJoy(it); } else sfx('sai');
  };
  const famById = (id: string) => fam.find((f) => f.id === id);
  return (
    <div class="play gf">
      <div class="play-top">
        <button class="xbtn" aria-label="Quay lại" onClick={p.onBack}>←</button>
        <h2 style={{ flex: 1, fontSize: '24px', color: 'var(--glow)', margin: 0 }}>🎁 Gift shop</h2>
        <span class="gf-gems" aria-label="Ngọc chăm chỉ">💎 {s.gems}</span>
      </div>
      <DiligenceMeter s={s} />
      <div class="seg">
        <button class={tab === 'shop' ? 'on' : ''} onClick={() => { sfx('cham'); setTab('shop'); }}>🎁 Tủ quà</button>
        <button class={tab === 'mine' ? 'on' : ''} onClick={() => { sfx('cham'); setTab('mine'); }}>🏆 Tủ của con ({s.owned.length + s.pending.length + s.delivered.length})</button>
      </div>
      {tab === 'shop' ? (
        <>
          {([1, 2, 3, 4, 5] as const).map((t) => {
            const list = GIFTS.filter((g) => g.tier === t);
            return (
              <section class={`gf-shelf t${t}`}>
                <h3 style={{ color: TIERS[t].color }}>{TIERS[t].en} <small>· Quà {TIERS[t].vi}</small></h3>
                <div class="gf-row">
                  {list.map((g) => {
                    const lock = lv < g.level, own = has(g.id);
                    return (
                      <button class={`gf-item ${own ? 'own' : ''} ${lock ? 'lock' : ''}`} onClick={() => { sfx('cham'); setPick(g); }} aria-label={g.en}>
                        <span class="gf-ic">{lock ? '❔' : g.icon}</span>
                        <b>{lock ? '???' : g.en}</b>
                        <small>{own ? '✅ Đã có' : lock ? `🔒 Level ${g.level}` : `💎 ${g.price}`}</small>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {fam.length > 0 && (
            <section class="gf-shelf fam">
              <h3>👨‍👩‍👧 From Mom & Dad <small>· Quà thật bố mẹ hứa</small></h3>
              <div class="gf-row">
                {fam.map((f) => {
                  const lock = lv < f.level;
                  return (
                    <button class={`gf-item ${lock ? 'lock' : ''}`} onClick={() => { sfx('cham'); setPick({ ...f, fam: true, tier: 0 }); }}>
                      <span class="gf-ic">{f.icon}</span><b>{f.name}</b>
                      <small>{lock ? `🔒 Level ${f.level}` : `💎 ${f.price}`}</small>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
          <HowToEarn />
        </>
      ) : (
        <Cabinet s={s} famById={famById} />
      )}
      {pick && <BuySheet s={s} it={pick} lv={lv} onBuy={() => doBuy(pick)} onClose={() => setPick(null)} />}
      {joy && (
        <div class="sheet" onClick={() => setJoy(null)}>
          <div class="gf-joy" onClick={(e) => e.stopPropagation()}>
            <div class="gf-big">{joy.icon}</div>
            <h2>Yay! {joy.fam ? joy.name : (joy as Gift).en}!</h2>
            <p>{joy.fam ? 'Bố mẹ sẽ trao quà cho con nhé! 💌' : 'Quà đã vào Tủ của con. Con chăm quá! 🌟'}</p>
            <button class="btn lime wide" onClick={() => { setJoy(null); setTab('mine'); }}>See my cabinet 🏆</button>
          </div>
        </div>
      )}
    </div>
  );
}

function BuySheet(p: { s: GiftState; it: Item; lv: number; onBuy: () => void; onClose: () => void }) {
  const it = p.it;
  const r = canBuy(p.s, it, !!it.fam);
  const lvNeed = LEVELS.find((l) => l.n === it.level)!;
  const daysLeft = lvNeed.days - p.s.days.length;
  const name = it.fam ? it.name : `${(it as Gift).en}`;
  return (
    <div class="sheet" onClick={p.onClose}>
      <div class="gf-buy" onClick={(e) => e.stopPropagation()}>
        <div class="gf-big">{r === 'level' && !it.fam ? '❔' : it.icon}</div>
        <h2>{r === 'level' && !it.fam ? 'Mystery gift' : name}</h2>
        {!it.fam && r !== 'level' && <p class="muted">{(it as Gift).vi}</p>}
        {r === 'owned' && <p>✅ Con đã có quà này rồi.</p>}
        {r === 'level' && <p>🔒 Cần <b>Level {it.level} {lvNeed.icon} {lvNeed.vi}</b>.<br />Học thêm <b>{daysLeft} ngày</b> nữa để mở nhé!</p>}
        {r === 'gems' && <p>💎 Cần <b>{it.price}</b> ngọc. Con còn thiếu <b>{it.price - p.s.gems}</b>.<br />Học bài mới, đọc truyện mỗi ngày để tích thêm!</p>}
        {r === 'ok' && <button class="btn lime wide" style={{ fontSize: '22px' }} onClick={p.onBuy}>Đổi lấy 💎 {it.price}</button>}
        <button class="btn ghost wide" onClick={p.onClose}>Đóng</button>
      </div>
    </div>
  );
}

function Cabinet(p: { s: GiftState; famById: (id: string) => FamilyGift | undefined }) {
  const owned = GIFTS.filter((g) => p.s.owned.some((o) => o.id === g.id));
  const slots = GIFTS.length;
  return (
    <>
      <div class="gf-cab">
        <img class="gf-pu" src={`${base}img/pu.svg`} alt="" />
        <p class="gf-cnt">{owned.length}/{slots} gifts</p>
        <div class="gf-grid">
          {GIFTS.map((g) => {
            const own = owned.includes(g);
            return <div class={`gf-slot t${g.tier} ${own ? 'own' : ''}`} title={own ? g.en : ''}>{own ? g.icon : ''}</div>;
          })}
        </div>
        {!owned.length && <p class="muted" style={{ textAlign: 'center' }}>Tủ còn trống. Vào 🎁 Tủ quà đổi món đầu tiên nhé!</p>}
      </div>
      {(p.s.pending.length > 0 || p.s.delivered.length > 0) && (
        <section class="gf-shelf fam">
          <h3>💌 Quà thật từ bố mẹ</h3>
          {p.s.pending.map((o) => { const f = p.famById(o.id); return <div class="gf-real">{f?.icon ?? '🎁'} {f?.name ?? 'Quà'} <span class="chip">⏳ Chờ bố mẹ trao</span></div>; })}
          {p.s.delivered.map((o) => { const f = p.famById(o.id); return <div class="gf-real done">{f?.icon ?? '🎁'} {f?.name ?? 'Quà'} <span class="chip">✅ Đã nhận</span></div>; })}
        </section>
      )}
      {p.s.log.length > 0 && (
        <section class="gf-shelf">
          <h3>💎 Gần đây</h3>
          {p.s.log.slice(-6).reverse().map((l) => <div class="gf-log"><span>{l.why}</span><b>+{l.gems}</b></div>)}
        </section>
      )}
    </>
  );
}

function HowToEarn() {
  return (
    <section class="gf-shelf how">
      <h3>💡 Kiếm ngọc thế nào?</h3>
      <ul>
        <li>✅ Xong một bước học mới: +{EARN.step} 💎</li>
        <li>⭐ Mỗi sao MỚI trong bài: +{EARN.perStar} 💎</li>
        <li>📚 Đọc xong một truyện: +{EARN.story} 💎</li>
        <li>🎧 Nghe đủ 10 phút: +{EARN.listen10} 💎</li>
        <li>🔥 Học mỗi ngày: +{EARN.dailyGoal} 💎, học liền 3 ngày ×1.5, 7 ngày ×2, 14 ngày ×3</li>
        <li>🌱 Quà đẹp cần Level cao: Level tăng theo <b>số ngày học</b>, không học dồn được.</li>
      </ul>
    </section>
  );
}

/** Nút 🎁 trên bản đồ, kèm số ngọc. */
export function GiftButton(p: { child: Child; onOpen: () => void }) {
  const s = useGifts(p.child.id);
  return (
    <button class="btn star round gf-dock" aria-label="Tủ quà" onClick={() => { sfx('cham'); p.onOpen(); }}>
      🎁{s && s.gems > 0 && <span class="gf-badge">{s.gems > 999 ? '999+' : s.gems}</span>}
    </button>
  );
}
