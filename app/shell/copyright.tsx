/**
 * Bản quyền + kiểm tra app có đang chạy ở địa chỉ gốc không.
 * Bị đem lên web lạ thì hiện băng "Bản gốc miễn phí tại …" (không tắt hẳn được) để phụ huynh biết.
 */
import { useState } from 'preact/hooks';

export const COPYRIGHT = '© 2026 Trần Sỹ Phúc – VietKids English';
export const DEDICATION = 'Dành tặng miễn phí các em học sinh Việt Nam.';
export const LEGAL = 'VietKids English được bảo hộ theo Luật Sở hữu trí tuệ Việt Nam. Mọi hành vi sao chép, kinh doanh trái phép sẽ bị xử lý theo pháp luật.';
/** Tên GitHub đổi từ vccp-vietnam sang vietkids-english: chạy ở tên nào thì ghi link tên đó (nơi khác ghi tên mới). */
const OLD_HOST = 'vccp-vietnam.github.io', NEW_HOST = 'vietkids-english.github.io';
export const originalUrl = (host: string) => `https://${host.toLowerCase() === OLD_HOST ? OLD_HOST : NEW_HOST}/english-kids-vietnam/`;
export const ORIGINAL = originalUrl(location.hostname);

/** Mã băm ngắn (FNV-1a) của tên máy chủ: so mã băm thay vì so chữ, để khó gỡ bằng tìm-thay thế. */
const h = (s: string) => { let x = 0x811c9dc5; for (const c of s.toLowerCase()) x = Math.imul(x ^ c.charCodeAt(0), 0x01000193) >>> 0; return x; };
/** Địa chỉ được phép: bản chính GitHub Pages (tên cũ, tên mới), máy chạy thử (localhost, 127.0.0.1). */
const OK_HOSTS = [h(OLD_HOST), h(NEW_HOST), h('localhost'), h('127.0.0.1')];
const OK_PATH = /^\/english-kids-vietnam\//;

/** true khi app chạy ở địa chỉ gốc (hoặc máy chạy thử). */
export function isOriginal(loc: { hostname: string; pathname: string } = location): boolean {
  const host = h(loc.hostname);
  if (OK_HOSTS.indexOf(host) > 1) return true;
  return OK_HOSTS.includes(host) && OK_PATH.test(loc.pathname);
}

/** Khối bản quyền nổi bật: câu bảo hộ chữ đậm trong khung, dòng © bên dưới. */
export function CopyrightNote(p: { light?: boolean }) {
  return (
    <div class={'vk-legal' + (p.light ? ' light' : '')}>
      <p class="vk-legal-main">⚖️ {LEGAL}</p>
      <p class="vk-legal-sub">{COPYRIGHT}. {DEDICATION}</p>
    </div>
  );
}

/** Băng cảnh báo khi app bị đưa lên địa chỉ khác. Thu nhỏ được, không tắt được. */
export function NotOriginalBanner() {
  const [small, setSmall] = useState(false);
  if (isOriginal()) return null;
  return (
    <div class={'vk-foreign' + (small ? ' small' : '')} role="alert" onClick={() => setSmall(!small)}>
      {small ? (
        <span>⚠️ Bản sao không chính thức · Bản gốc: {ORIGINAL}</span>
      ) : (
        <>
          <b>⚠️ Đây không phải trang chính thức của VietKids English</b>
          <span>
            Bản gốc <b>miễn phí</b> tại <a href={ORIGINAL} target="_blank" rel="noopener">{ORIGINAL}</a>. Nếu ai đó thu tiền để dùng app này, xin bố mẹ đừng trả và hãy báo cho chúng tôi qua mục Góp ý ở bản gốc.
          </span>
        </>
      )}
    </div>
  );
}
