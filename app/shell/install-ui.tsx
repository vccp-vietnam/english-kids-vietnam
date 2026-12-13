/** Màn "Thêm VietKids English ra màn hình chính": hướng dẫn theo từng loại máy. */
import { useEffect, useState } from 'preact/hooks';
import { platform, promptInstall, onInstallChange, markAsked, type Platform } from './install';

const base = import.meta.env.BASE_URL;

export function InstallScreen(p: { onDone: () => void; light?: boolean }) {
  const [pf, setPf] = useState<Platform>(platform());
  const [msg, setMsg] = useState('');
  useEffect(() => { markAsked(); return onInstallChange(() => setPf(platform())); }, []);
  const Step = (n: number, t: any) => <li><b>{n}</b><span>{t}</span></li>;
  return (
    <div class={`panel glass install ${p.light ? 'light' : ''}`}>
      <img src={`${base}img/icon-192.png`} alt="" width={96} height={96} style={{ borderRadius: '22px', boxShadow: '0 0 30px rgba(125,249,255,.45)' }} />
      <h1 class="title-kid" style={{ fontSize: '26px' }}>Thêm VietKids English ra màn hình chính</h1>
      <p>Lần sau con và bố mẹ chỉ cần chạm biểu tượng Pu để vào học, không phải mở trình duyệt gõ địa chỉ. Học được cả khi không có mạng.</p>
      {pf === 'installed' && <p class="ok">✅ VietKids English đã có trên màn hình chính.</p>}
      {pf === 'prompt' && (
        <button class="btn lime wide" style={{ fontSize: '20px' }} onClick={async () => { const ok = await promptInstall(); setMsg(ok ? '✅ Đã thêm! Biểu tượng Pu ở màn hình chính.' : 'Chưa thêm. Bố mẹ có thể thêm sau trong Sổ liên lạc.'); if (ok) setTimeout(p.onDone, 1200); }}>
          📲 Thêm ra màn hình chính
        </button>
      )}
      {pf === 'ios' && (
        <ol class="steps">
          {Step(1, <>Chạm nút <b>Chia sẻ</b> <span class="ico">⬆︎</span> ở thanh dưới (hoặc trên) của Safari.</>)}
          {Step(2, <>Kéo xuống, chọn <b>Thêm vào MH chính</b> <span class="ico">➕</span>.</>)}
          {Step(3, <>Chạm <b>Thêm</b>. Biểu tượng Pu sẽ hiện trên màn hình.</>)}
        </ol>
      )}
      {pf === 'ios-other' && <p>Trên iPhone, hãy mở trang này bằng <b>Safari</b>, rồi chạm <b>Chia sẻ ⬆︎ → Thêm vào MH chính</b>.</p>}
      {pf === 'inapp' && <p>Bố mẹ đang mở trong Zalo/Facebook. Hãy chạm <b>⋯</b> → <b>Mở bằng trình duyệt</b> (Chrome hoặc Safari), rồi thêm ra màn hình chính từ đó.</p>}
      {pf === 'android' && (
        <ol class="steps">
          {Step(1, <>Mở trang bằng <b>Chrome</b>, chạm nút <b>⋮</b> ở góc trên bên phải.</>)}
          {Step(2, <>Chọn <b>Thêm vào màn hình chính</b> (hoặc <b>Cài đặt ứng dụng</b>).</>)}
          {Step(3, <>Chạm <b>Thêm</b> / <b>Cài đặt</b>.</>)}
        </ol>
      )}
      {pf === 'desktop' && <p>Trên máy tính: bấm biểu tượng <b>Cài đặt ⊕</b> ở cuối thanh địa chỉ Chrome/Edge để tạo lối tắt.</p>}
      {msg && <p class="ok">{msg}</p>}
      <p class="muted" style={{ fontSize: '13px' }}>Lưu ý: dữ liệu học của con nằm trong <b>trình duyệt này</b>. Mở bằng trình duyệt khác (Chrome ↔ Safari, Zalo) sẽ như một máy mới, chưa có hồ sơ. Muốn mang sang: Sổ liên lạc → <b>Chuyển máy</b>.</p>
      <button class="btn ghost wide" onClick={p.onDone}>{pf === 'installed' ? 'Tiếp tục ➜' : 'Để sau ➜'}</button>
    </div>
  );
}
