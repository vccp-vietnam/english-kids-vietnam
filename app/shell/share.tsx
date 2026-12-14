/** Chia sẻ app: mã QR (sinh tại chỗ, không gọi dịch vụ ngoài), sao chép link, gửi qua Zalo/Facebook (Web Share API). */
import { useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import { ORIGINAL } from './copyright';

const base = import.meta.env.BASE_URL;
/** Luôn chia sẻ bản chính, kể cả khi đang mở bản thử /beta/. */
export const SHARE_URL = ORIGINAL;
export const SHARE_SHORT = SHARE_URL.replace(/^https:\/\//, '').replace(/\/$/, '');
export const SHARE_TEXT = 'VietKids English: app học tiếng Anh và Toán tiếng Anh miễn phí cho bé 5–11 tuổi, bám sát chương trình Bộ GD&ĐT. Không quảng cáo, không cần tài khoản.';
const IMG = `${base}share/vietkids-english-qr.jpg`;

/** Ma trận QR mức sửa lỗi H (chịu che 30%), chừa ô giữa cho linh vật Pu (~5% diện tích). */
export function qrMatrix(text: string) {
  const q = qrcode(0, 'H');
  q.addData(text, 'Byte');
  q.make();
  const n = q.getModuleCount();
  const hole = n >= 41 ? 9 : 7;
  const h0 = (n - hole) / 2;
  const finder = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  const inHole = (r: number, c: number) => r >= h0 - 0.5 && r < h0 + hole && c >= h0 - 0.5 && c < h0 + hole;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c) && !finder(r, c) && !inHole(r, c)) d += `M${c} ${r}h1v1h-1z`;
  /** Ô tối đúng như hình vẽ ra (mắt định vị vẽ riêng nhưng cùng hình chuẩn). Dùng để tự kiểm quét được. */
  const drawn = (r: number, c: number) => q.isDark(r, c) && !inHole(r, c);
  return { n, d, hole, h0, drawn };
}

/** Mã QR dạng SVG dựng bằng phần tử Preact (không chèn chuỗi HTML, hợp CSP/Trusted Types). */
export function ShareQr({ text = SHARE_URL, color = '#0b1a4a' }: { text?: string; color?: string }) {
  const { n, d, hole, h0 } = qrMatrix(text);
  const m = 4, S = n + 2 * m;
  const eye = (x: number, y: number) => [
    <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1.6} fill="none" stroke={color} stroke-width={1} />,
    <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.8} fill={color} />,
  ];
  const hp = h0 + m - 0.3, hs = hole + 0.6;
  return (
    <svg class="share-qr" xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`Mã QR mở ${text}`}>
      <rect width={S} height={S} fill="#fff" />
      <path d={d} fill={color} transform={`translate(${m} ${m})`} shape-rendering="crispEdges" />
      {eye(m, m)}{eye(m + n - 7, m)}{eye(m, m + n - 7)}
      <rect x={hp} y={hp} width={hs} height={hs} rx={1.6} fill="#fff" stroke="#ff7be5" stroke-width={0.35} />
      <image href={`${base}img/pu.svg`} x={hp + 0.2} y={hp + 0.2} width={hs - 0.4} height={hs - 0.4} />
    </svg>
  );
}

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* trình duyệt cũ */ }
  try {
    const t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  } catch { return false; }
}

/** Thẻ chia sẻ: QR + link + 3 nút. Dùng ở trang Chia sẻ và Sổ liên lạc. */
export function ShareCard() {
  const [msg, setMsg] = useState('');
  const nav = navigator as any;
  const canShare = typeof nav.share === 'function';

  const copyLink = async () => setMsg((await copy(SHARE_URL)) ? '✓ Đã sao chép link. Dán vào Zalo, Messenger… để gửi.' : 'Chưa sao chép được, bố mẹ giữ ngón tay lên dòng link để chép.');
  const shareLink = async () => {
    if (!canShare) return copyLink();
    try { await nav.share({ title: 'VietKids English', text: SHARE_TEXT, url: SHARE_URL }); setMsg(''); }
    catch (e: any) { if (e?.name !== 'AbortError') copyLink(); }
  };
  const shareImage = async () => {
    try {
      if (canShare && typeof nav.canShare === 'function') {
        const blob = await (await fetch(IMG)).blob();
        const file = new File([blob], 'vietkids-english-qr.jpg', { type: 'image/jpeg' });
        if (nav.canShare({ files: [file] })) { await nav.share({ files: [file], title: 'VietKids English', text: `${SHARE_TEXT} ${SHARE_URL}` }); return; }
      }
    } catch (e: any) { if (e?.name === 'AbortError') return; }
    // Không gửi được tệp: tải ảnh về máy.
    const a = document.createElement('a');
    a.href = IMG; a.download = 'vietkids-english-qr.jpg';
    document.body.appendChild(a); a.click(); a.remove();
    setMsg('Đã tải ảnh mã QR về máy. Mở Zalo/Facebook và gửi ảnh đó.');
  };

  return (
    <section class="bk-card share-card">
      <h3>📤 Giới thiệu VietKids English cho bạn bè</h3>
      <p>Người nhận chỉ cần mở camera điện thoại, quét mã là vào học. Miễn phí, không quảng cáo, không cần tài khoản.</p>
      <div class="share-qr-box"><ShareQr /></div>
      <p class="share-link" onClick={copyLink}>{SHARE_SHORT}</p>
      <div class="share-btns">
        <button class="bk-btn" onClick={shareLink}>{canShare ? '📨 Gửi link qua Zalo, Facebook…' : '📋 Sao chép link'}</button>
        <button class="bk-btn ghost" onClick={shareImage}>🖼️ {canShare ? 'Gửi ảnh mã QR' : 'Tải ảnh mã QR'}</button>
        {canShare && <button class="bk-btn ghost" onClick={copyLink}>📋 Sao chép link</button>}
      </div>
      {msg && <p class="share-msg" role="status">{msg}</p>}
      <p class="bk-muted share-tip">Mẹo: bạn bè đang ở cạnh thì đưa màn hình này cho họ quét luôn.</p>
    </section>
  );
}

/** Trang #/share. */
export function SharePage(p: { onBack: () => void }) {
  return (
    <div class="book">
      <header><button class="bk-x" aria-label="Quay lại" onClick={p.onBack}>←</button><h2>Chia sẻ app</h2></header>
      <main><ShareCard /></main>
    </div>
  );
}
