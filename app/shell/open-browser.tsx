/** Đang mở trong Zalo/Facebook/Claude…: dữ liệu sẽ nằm trong kho riêng của app đó → mời mở bằng Chrome/Safari. */
import { useEffect, useState } from 'preact/hooks';
import { isAndroid, isIOS, chromeIntent } from './install';

const base = import.meta.env.BASE_URL;

export function OpenInBrowser() {
  const [copied, setCopied] = useState(false);
  const android = isAndroid();
  const ios = isIOS();
  // Android: thử tự mở bằng Chrome ngay.
  useEffect(() => { if (android) location.href = chromeIntent(); }, []);
  const copy = async () => { try { await navigator.clipboard.writeText(location.origin + base); setCopied(true); } catch {} };
  return (
    <div class="panel glass install">
      <img src={`${base}img/icon-192.png`} alt="" width={84} height={84} style={{ borderRadius: '20px' }} />
      <h1 class="title-kid" style={{ fontSize: '24px' }}>Mở VietKids English bằng {ios ? 'Safari' : 'Chrome'}</h1>
      <p>Bố mẹ đang mở trong một ứng dụng khác (Zalo, Facebook, Claude…). Ở đây dữ liệu học của con lưu riêng và dễ mất, mỗi nơi mở lại thành một tài khoản khác. Hãy mở bằng trình duyệt chính của máy và thêm ra màn hình chính, lần sau chỉ chạm biểu tượng Pu.</p>
      {android && <a class="btn lime wide" style={{ textDecoration: 'none', fontSize: '20px' }} href={chromeIntent()}>Mở bằng Chrome</a>}
      {ios ? (
        <ol class="steps">
          <li><b>1</b><span>Chạm nút <b>⋯</b> hoặc <b>⬆︎</b> (góc trên/dưới màn hình).</span></li>
          <li><b>2</b><span>Chọn <b>Mở bằng Safari</b> / <b>Mở trong trình duyệt</b>.</span></li>
        </ol>
      ) : (
        !android && <p>Chạm <b>⋯</b> → <b>Mở bằng trình duyệt</b>.</p>
      )}
      <button class="btn ghost wide" onClick={copy}>{copied ? '✓ Đã sao chép link, dán vào trình duyệt' : 'Sao chép link'}</button>
      <p class="muted" style={{ fontSize: '13px' }}>Mẹo: chọn một trình duyệt cố định (Chrome hoặc Safari) cho VietKids English. Nếu lỡ học ở trình duyệt khác, chuyển dữ liệu bằng Sổ liên lạc → Chuyển máy → Mã sao lưu dạng chữ.</p>
    </div>
  );
}
