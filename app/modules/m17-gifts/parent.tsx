/** M17 · Phần bố mẹ trong Sổ liên lạc: quà thật (đặt giá ngọc) + xác nhận đã trao + ngọc từng con. */
import { useEffect, useState } from 'preact/hooks';
import { on } from '../../core';
import { listChildren, type Child } from '../m07-profiles';
import { familyGifts, saveFamilyGifts, getGifts, deliver, levelOf, FAMILY_IDEAS, LEVELS, type FamilyGift, type GiftState } from './gifts';

export function GiftsParent() {
  const [fam, setFam] = useState<FamilyGift[]>([]);
  const [kids, setKids] = useState<{ c: Child; s: GiftState }[]>([]);
  const [icon, setIcon] = useState('🎁');
  const [name, setName] = useState('');
  const [price, setPrice] = useState(300);
  const [level, setLevel] = useState(3);
  const load = async () => {
    setFam(await familyGifts());
    const cs = await listChildren();
    setKids(await Promise.all(cs.map(async (c) => ({ c, s: await getGifts(c.id) }))));
  };
  useEffect(() => { load(); return on('gifts:changed', () => { load(); }); }, []);
  const add = async (g: Omit<FamilyGift, 'id'>) => {
    if (!g.name.trim()) return;
    await saveFamilyGifts([...fam, { ...g, name: g.name.trim(), price: Math.max(10, Math.round(g.price)), id: 'f' + Date.now().toString(36) }]);
    setName('');
  };
  const del = (id: string) => saveFamilyGifts(fam.filter((f) => f.id !== id));
  const byId = (id: string) => fam.find((f) => f.id === id);
  return (
    <>
      <section class="bk-card">
        <h3>🎁 Tủ quà của các con</h3>
        <p class="bk-muted">Con tích 💎 ngọc chăm chỉ khi học bài mới, đọc truyện, nghe, và học đều mỗi ngày. Quà đẹp cần cả ngọc lẫn <b>Cấp chăm chỉ</b> (tính theo số ngày đã học), nên con phải học đều mới đạt.</p>
        {kids.map(({ c, s }) => {
          const lv = levelOf(s.days.length).cur;
          return (
            <div class="bk-row" style={{ cursor: 'default' }}>
              <span>{c.avatar} <b>{c.name}</b><br /><small class="bk-muted">{lv.icon} Cấp {lv.n} {lv.vi} · {s.days.length} ngày học · 🔥 {s.streak}</small></span>
              <span><b>💎 {s.gems}</b><br /><small class="bk-muted">{s.owned.length} quà</small></span>
            </div>
          );
        })}
      </section>
      {kids.some((k) => k.s.pending.length) && (
        <section class="bk-card bk-tip">
          <h3>💌 Con đã đổi quà thật, chờ bố mẹ trao</h3>
          {kids.flatMap(({ c, s }) => s.pending.map((o, i) => (
            <div class="bk-row" style={{ cursor: 'default' }}>
              <span>{c.avatar} {c.name}: {byId(o.id)?.icon ?? '🎁'} <b>{byId(o.id)?.name ?? 'Quà đã xóa'}</b></span>
              <button class="bk-btn" style={{ marginTop: 0 }} onClick={() => deliver(c.id, i)}>Đã trao ✓</button>
            </div>
          )))}
        </section>
      )}
      <section class="bk-card">
        <h3>👨‍👩‍👧 Quà thật bố mẹ hứa</h3>
        <p class="bk-muted">Thêm phần thưởng thật (kem, đi công viên…) vào Tủ quà. Khi con đổi, bố mẹ sẽ thấy ở đây để trao tận tay.</p>
        {fam.map((f) => (
          <div class="bk-row" style={{ cursor: 'default' }}>
            <span>{f.icon} <b>{f.name}</b><br /><small class="bk-muted">💎 {f.price} · cần Cấp {f.level}</small></span>
            <button class="bk-btn ghost" style={{ marginTop: 0 }} onClick={() => del(f.id)}>Xóa</button>
          </div>
        ))}
        {!fam.length && (
          <>
            <p><b>Gợi ý nhanh</b> (bấm để thêm):</p>
            <div class="bk-badges">{FAMILY_IDEAS.map((g) => <button class="bk-btn ghost" style={{ marginTop: 0 }} onClick={() => add(g)}>{g.icon} {g.name} · 💎{g.price}</button>)}</div>
          </>
        )}
        <div class="bk-form">
          <div style={{ display: 'flex', gap: '6px' }}>
            <select class="bk-input" style={{ width: '72px' }} value={icon} onChange={(e) => setIcon((e.target as HTMLSelectElement).value)}>
              {['🎁', '🍦', '📚', '🎡', '🧸', '🎮', '🍕', '🏊', '🎬', '⚽'].map((x) => <option>{x}</option>)}
            </select>
            <input class="bk-input" placeholder="Tên quà, ví dụ: Đi sở thú" maxLength={40} value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
          </div>
          <label>Giá 💎 <input class="bk-input" type="number" min={10} step={10} value={price} onInput={(e) => setPrice(+(e.target as HTMLInputElement).value || 0)} /></label>
          <label>Cần cấp chăm chỉ
            <select class="bk-input" value={level} onChange={(e) => setLevel(+(e.target as HTMLSelectElement).value)}>
              {LEVELS.map((l) => <option value={l.n}>{l.icon} Cấp {l.n} {l.vi} ({l.days} ngày học)</option>)}
            </select>
          </label>
          <button class="bk-btn" disabled={!name.trim()} onClick={() => add({ icon, name, price, level })}>Thêm quà</button>
        </div>
      </section>
    </>
  );
}
