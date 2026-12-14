/** Giao diện Mã gia đình (M19): thẻ trong Sổ liên lạc + màn "Nhập Mã gia đình" (#/join, #/join/<mã>). */
import { useEffect, useState } from 'preact/hooks';
import { on } from '../../core';
import { Qr } from '../m13-parent/transfer-ui';
import { state, createFamily, joinFamily, leaveFamily, syncNow, joinLink, normCode, type SyncState } from './sync';

const when = (iso: string | null) => {
  if (!iso) return 'chưa lần nào';
  const d = new Date(iso);
  const t = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return new Date().toDateString() === d.toDateString() ? `hôm nay lúc ${t}` : `${t} ngày ${d.getDate()}/${d.getMonth() + 1}`;
};

function useSync(): SyncState | null {
  const [s, setS] = useState(state);
  useEffect(() => on('sync:changed', () => setS(state())), []);
  return s;
}

/** Thẻ trong Sổ liên lạc. */
export function FamilyCodeCard(p: { onJoin: () => void }) {
  const s = useSync();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  const [sure, setSure] = useState(false);
  const run = async (f: () => Promise<unknown>, ok: string) => {
    setBusy(true); setMsg('');
    try { await f(); setMsg(ok); } catch (e: any) { setMsg('❌ ' + (e?.message ?? e)); }
    setBusy(false);
  };
  if (!s)
    return (
      <section class="bk-card">
        <h3>🔑 Mã gia đình: một hồ sơ cho mọi trình duyệt, mọi máy</h3>
        <p>Con học ở Chrome, Brave, Safari, biểu tượng Pu ngoài màn hình, máy tính bảng hay điện thoại của bố mẹ… đều là <b>cùng một hồ sơ</b>: sao, ngọc, bài đã học, tủ quà tự đồng bộ hai chiều.</p>
        <ul>
          <li>Không cần đăng nhập, không cần email.</li>
          <li>Dữ liệu được <b>khóa bằng chính Mã gia đình</b> trước khi gửi đi. Không ai khác đọc được, kể cả người làm app.</li>
          <li>Hai nơi cùng học: app tự gộp, luôn giữ tiến độ cao hơn.</li>
        </ul>
        <button class="bk-btn" disabled={busy} onClick={() => run(createFamily, '✅ Đã bật Mã gia đình trên máy này.')}>{busy ? 'Đang tạo…' : 'Tạo Mã gia đình'}</button>
        <button class="bk-btn ghost" onClick={p.onJoin}>Đã có mã từ máy khác? Nhập mã</button>
        {msg && <p class="bk-msg">{msg}</p>}
      </section>
    );
  const link = joinLink(s.code);
  const share = async () => {
    const text = `Mã gia đình VietKids English: ${s.code}\nMở link này bằng Chrome/Safari trên máy hoặc trình duyệt khác để học tiếp cùng hồ sơ:\n${link}`;
    try { if ((navigator as any).share) await (navigator as any).share({ title: 'Mã gia đình VietKids English', text }); else { await navigator.clipboard.writeText(text); setMsg('Đã sao chép mã và link.'); } } catch {}
  };
  return (
    <section class="bk-card">
      <h3>🔑 Mã gia đình đang bật</h3>
      <p class="bk-code" style={{ fontSize: '21px', letterSpacing: '1px', whiteSpace: 'nowrap' }} aria-label="Mã gia đình">{show ? s.code : s.code.slice(0, 7) + '-••••-••••'}</p>
      <button class="bk-btn ghost" onClick={() => setShow(!show)}>{show ? 'Ẩn mã' : 'Hiện mã + QR'}</button>
      {show && (
        <>
          <Qr text={link} />
          <p>Trên máy/trình duyệt khác: <b>quét QR này bằng camera</b>, hoặc mở VietKids English → <b>Nhập Mã gia đình</b> và gõ mã trên.</p>
          <button class="bk-btn" onClick={share}>📤 Gửi mã sang máy khác (Zalo, tin nhắn…)</button>
          <p class="bk-warn">Giữ mã này như chìa khóa nhà: ai có mã sẽ thấy và sửa được tiến độ của các con.</p>
        </>
      )}
      <p class={s.err ? 'bk-warn' : 'bk-muted'}>{s.err ? `⚠️ ${s.err}` : `✅ Đồng bộ ${when(s.at)}.`}</p>
      <button class="bk-btn" disabled={busy} onClick={() => run(syncNow, '✅ Đã đồng bộ.')}>{busy ? 'Đang đồng bộ…' : '🔄 Đồng bộ ngay'}</button>
      {!sure ? <button class="bk-btn ghost" onClick={() => setSure(true)}>Tắt Mã gia đình trên máy này</button>
        : <button class="bk-btn danger" onClick={() => { leaveFamily(); setSure(false); setMsg('Đã tắt trên máy này. Dữ liệu vẫn ở đây, các máy khác vẫn đồng bộ với nhau.'); }}>Chắc chắn tắt trên máy này</button>}
      {msg && <p class="bk-msg">{msg}</p>}
    </section>
  );
}

/** Màn nhập Mã gia đình. fresh = máy/trình duyệt chưa có dữ liệu (nhận toàn bộ); ngược lại hòa trộn hai bên. */
export function JoinFamily(p: { code?: string; fresh: boolean; onDone: (kids: number) => void; onCancel: () => void }) {
  const [code, setCode] = useState(p.code ? decodeURIComponent(p.code) : '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const cur = state();
  const ok = !!normCode(code);
  const go = async () => {
    setBusy(true); setMsg('');
    try { const n = await joinFamily(code); p.onDone(n); } catch (e: any) { setMsg('❌ ' + (e?.message ?? e)); }
    setBusy(false);
  };
  return (
    <section class="bk-card">
      <h3>🔑 Nhập Mã gia đình</h3>
      {cur && normCode(code) !== cur.code && <p class="bk-warn">Máy này đang dùng mã {cur.code.slice(0, 7)}…. Nhập mã khác sẽ chuyển sang gia đình mới (dữ liệu hai bên được gộp).</p>}
      <p>{p.fresh
        ? 'Nhập mã hiện ở Sổ liên lạc → Mã gia đình trên máy/trình duyệt con đã học. Toàn bộ hồ sơ, sao, ngọc, bài đã học sẽ về đây và từ nay tự đồng bộ.'
        : 'Tiến độ ở máy này và tiến độ của gia đình sẽ được gộp làm một (luôn giữ tiến độ cao hơn). Hồ sơ cùng tên được coi là một bé. Mã PIN theo lần đổi gần nhất.'}</p>
      <input class="bk-input bk-code" style={{ fontSize: '20px' }} autoCapitalize="characters" autoComplete="off" spellcheck={false} placeholder="VK-XXXX-XXXX-XXXX" value={code} onInput={(e) => setCode((e.target as HTMLInputElement).value)} />
      <button class="bk-btn" disabled={!ok || busy} onClick={go}>{busy ? 'Đang lấy tiến độ…' : p.fresh ? 'Lấy tiến độ về máy này' : 'Gộp và bật đồng bộ'}</button>
      <button class="bk-btn ghost" onClick={p.onCancel}>Quay lại</button>
      {!ok && code.length > 6 && <p class="bk-muted">Mã gồm VK và 12 chữ/số, ví dụ VK-7K3P-M2QX-9HDA.</p>}
      {msg && <p class="bk-msg">{msg}</p>}
    </section>
  );
}
