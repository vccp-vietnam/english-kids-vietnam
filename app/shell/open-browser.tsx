/**
 * Đang mở trong Zalo/Facebook/Messenger/TikTok…: dữ liệu nằm trong kho riêng của app đó, mỗi lần bấm link
 * có thể thành một "máy" mới → mời mở bằng Chrome (Android) / Safari (iPhone), hoặc chạm biểu tượng Pu.
 * - <OpenInBrowser>: màn hình to khi trình duyệt nhúng chưa có dữ liệu (không cho tạo dữ liệu ở đó).
 * - <InAppBanner>: dải nhắc trên cùng khi trình duyệt nhúng ĐÃ có dữ liệu (không chặn con học).
 * - <IconTip>: đã có biểu tượng ngoài màn hình mà vẫn mở bằng tab trình duyệt → nhắc chạm biểu tượng.
 */
import { useEffect, useState } from 'preact/hooks';
import { isOn as familyOn } from '../modules/m19-sync/sync';
import { isAndroid, isIOS, chromeIntent, safariUrl, embeddedName, shouldTipIcon, hideTipIcon } from './install';

const base = import.meta.env.BASE_URL;
const appLink = () => location.origin + base;

function useCopy(): [boolean, () => void] {
  const [copied, setCopied] = useState(false);
  return [copied, async () => { try { await navigator.clipboard.writeText(appLink()); setCopied(true); } catch {} }];
}

/** Hướng dẫn bấm menu của app đang nhúng (iPhone và Android đều có nút ⋯/⋮ góc trên bên phải). */
function MenuSteps(p: { app: string; ios: boolean }) {
  const target = p.ios ? 'Safari' : 'Chrome';
  const item = p.app === 'Zalo' ? 'Mở bằng trình duyệt' : p.ios ? 'Mở trong Safari / Mở bằng trình duyệt ngoài' : 'Mở bằng Chrome / Mở trong trình duyệt';
  return (
    <ol class="steps">
      <li><b>1</b><span>Chạm nút <b>{p.ios ? '⋯' : '⋮'}</b> ở <b>góc trên bên phải</b> màn hình {p.app}{p.app === 'Facebook' || p.app === 'Messenger' ? ' (có máy để ở góc dưới)' : ''}.</span></li>
      <li><b>2</b><span>Chọn <b>{item}</b>. Trang VietKids English sẽ mở trong {target}.</span></li>
      <li><b>3</b><span>Trong {target}, thêm VietKids English ra màn hình chính. Lần sau chỉ chạm <b>biểu tượng Pu</b>, không bấm link {p.app} nữa.</span></li>
    </ol>
  );
}

export function OpenInBrowser(p: { onJoin?: () => void }) {
  const [copied, copy] = useCopy();
  const android = isAndroid();
  const ios = isIOS();
  const app = embeddedName();
  const target = ios ? 'Safari' : 'Chrome';
  // Android: thử tự mở bằng Chrome ngay (Zalo/Facebook đa số cho phép).
  useEffect(() => { if (android) location.href = chromeIntent(); }, []);
  return (
    <div class="panel glass install open-browser">
      <div class="ob-arrow" aria-hidden="true">{ios ? '⋯' : '⋮'} <span>☝️</span></div>
      <img src={`${base}img/icon-192.png`} alt="" width={84} height={84} style={{ borderRadius: '20px' }} />
      <h1 class="title-kid" style={{ fontSize: '24px' }}>Mở VietKids English bằng {target} để giữ tiến độ của con</h1>
      <p>Bố mẹ đang mở trong <b>{app}</b>. Ở đây dữ liệu học lưu riêng và dễ mất: mỗi lần bấm link có thể thành một hồ sơ mới. Mở bằng {target} thì mọi lần mở sau, kể cả từ biểu tượng Pu ngoài màn hình, đều là <b>cùng một hồ sơ</b>.</p>
      {android && <a class="btn lime wide install-big" style={{ textDecoration: 'none', fontSize: '20px' }} href={chromeIntent()}>🚀 Mở bằng Chrome</a>}
      {ios && <a class="btn lime wide install-big" style={{ textDecoration: 'none', fontSize: '20px' }} href={safariUrl()}>🧭 Mở bằng Safari</a>}
      <p class="muted" style={{ fontSize: '14px', margin: 0 }}>{android || ios ? 'Nút không chạy? Làm theo 3 bước:' : 'Làm theo 3 bước:'}</p>
      <MenuSteps app={app} ios={ios} />
      <p class="ob-icon">📱 Máy đã có <b>biểu tượng Pu</b> ngoài màn hình? Thoát {app} và chạm vào biểu tượng đó.</p>
      <button class="btn ghost wide" onClick={copy}>{copied ? `✓ Đã sao chép link, dán vào ${target}` : 'Sao chép link'}</button>
      {p.onJoin && <button class="btn ghost wide" onClick={p.onJoin}>🔑 Đã có Mã gia đình? Học tạm ở đây</button>}
      <p class="muted" style={{ fontSize: '13px' }}>Mẹo: chọn một trình duyệt cố định (Chrome hoặc Safari) cho VietKids English. Học ở nhiều trình duyệt hoặc nhiều máy: bật <b>Mã gia đình</b> trong Sổ liên lạc để tiến độ tự đồng bộ.</p>
    </div>
  );
}

const BANNER = 'vk-inapp-banner';
/** Dải nhắc trên cùng khi đang học trong Zalo/Facebook (trình duyệt nhúng đã có dữ liệu). Ẩn trong phiên này nếu bố mẹ tắt. */
export function InAppBanner() {
  const [hide, setHide] = useState(() => sessionStorage.getItem(BANNER) === '1');
  if (hide) return null;
  const android = isAndroid();
  const ios = isIOS();
  const app = embeddedName();
  const href = android ? chromeIntent() : ios ? safariUrl() : '';
  return (
    <div class="inapp-banner" role="region" aria-label="Mở bằng trình duyệt">
      <span>{familyOn() ? <>🔑 Đang mở trong <b>{app}</b>. Mã gia đình đang bật nên tiến độ vẫn được giữ; mở bằng trình duyệt cho mượt hơn.</> : <>⚠️ Đang mở trong <b>{app}</b>: tiến độ ở đây tách riêng.</>} {href ? '' : <>Chạm <b>⋯</b> → <b>Mở bằng trình duyệt</b>.</>}</span>
      {href && <a class="btn lime" href={href}>Mở bằng {ios ? 'Safari' : 'Chrome'}</a>}
      <button class="ib-x" aria-label="Đóng" onClick={() => { sessionStorage.setItem(BANNER, '1'); setHide(true); }}>✕</button>
    </div>
  );
}

/** Đã có biểu tượng Pu (cài từ trình duyệt này) mà lại mở bằng tab trình duyệt: nhắc nhẹ, không bắt buộc. */
export function IconTip() {
  const [show, setShow] = useState(() => shouldTipIcon());
  if (!show) return null;
  return (
    <div class="install-nudge glass" role="note">
      <img src={`${base}img/icon-192.png`} alt="" width={44} height={44} />
      <div class="txt">
        <b>Lần sau chạm biểu tượng Pu ngoài màn hình nhé</b>
        <span>Máy này đã có biểu tượng VietKids English. Mở bằng biểu tượng gọn hơn, toàn màn hình, vẫn là hồ sơ này.</span>
      </div>
      <div class="acts"><button class="btn ghost" onClick={() => { hideTipIcon(); setShow(false); }}>Đã hiểu</button></div>
    </div>
  );
}
