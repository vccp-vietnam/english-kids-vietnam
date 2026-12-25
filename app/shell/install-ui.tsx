/** Màn "Thêm VietKids English ra màn hình chính": hướng dẫn theo từng loại máy. */
import { useEffect, useState } from 'preact/hooks';
import { platform, promptInstall, onInstallChange, markAsked, snooze, shouldNudge, desktopBrowser, type Platform } from './install';

const base = import.meta.env.BASE_URL;

export function InstallScreen(p: { onDone: () => void; light?: boolean }) {
  const [pf, setPf] = useState<Platform>(platform());
  const [msg, setMsg] = useState('');
  useEffect(() => { markAsked(); return onInstallChange(() => setPf(platform())); }, []);
  const Step = (n: number, t: any) => <li><b>{n}</b><span>{t}</span></li>;
  return (
    <div class={`panel glass install ${p.light ? 'light' : ''}`}>
      <img src={`${base}img/icon-192.png`} alt="" width={96} height={96} style={{ borderRadius: '22px', boxShadow: '0 3px 0 var(--shade)' }} />
      <h1 class="title-kid" style={{ fontSize: '26px' }}>Thêm VietKids English ra màn hình chính</h1>
      <p>Lần sau con và bố mẹ chỉ cần chạm biểu tượng Pu để vào học, không phải mở trình duyệt gõ địa chỉ. Học được cả khi không có mạng.</p>
      {pf === 'installed' && <p class="ok">✅ VietKids English đã có trên màn hình chính.</p>}
      {pf === 'prompt' && (
        <button class="btn lime wide install-big" style={{ fontSize: '22px' }} onClick={async () => { const ok = await promptInstall(); setMsg(ok ? '✅ Đã thêm! Biểu tượng Pu ở màn hình chính.' : 'Chưa thêm. Bố mẹ có thể thêm sau trong Sổ liên lạc.'); if (ok) setTimeout(p.onDone, 1200); }}>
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
      {pf === 'desktop' && <DesktopSteps />}
      {(pf === 'prompt' || pf === 'desktop') && <p class="muted" style={{ fontSize: '14px' }}>Trên máy tính Windows: biểu tượng Pu hiện ở <b>màn hình Desktop</b> và <b>menu Start</b>. Muốn để ở thanh dưới cùng: bấm chuột phải vào biểu tượng → <b>Ghim vào thanh tác vụ</b>.</p>}
      {msg && <p class="ok">{msg}</p>}
      <p class="muted" style={{ fontSize: '14px' }}>Lưu ý: dữ liệu học của con nằm trong <b>trình duyệt này</b>. Mở bằng trình duyệt khác (Chrome ↔ Safari, Zalo) sẽ như một máy mới, chưa có hồ sơ. Muốn mang sang: Sổ liên lạc → <b>Chuyển máy</b>.</p>
      <button class="btn ghost wide" onClick={() => { if (pf !== 'installed') snooze(); p.onDone(); }}>{pf === 'installed' ? 'Tiếp tục ➜' : 'Để sau ➜'}</button>
    </div>
  );
}

/** Hỏi một câu sau khi tạo hồ sơ: "Có" thì bật bảng cài (máy không bật được thì xem hướng dẫn), "Không" thì vào học. */
export function AskInstall(p: { onDone: () => void; onGuide: () => void }) {
  const skip = () => { snooze(); p.onDone(); };
  const yes = async () => {
    if (platform() !== 'prompt') return p.onGuide();
    if (await promptInstall()) p.onDone(); else skip();
  };
  return (
    <div class="panel glass" style={{ textAlign: 'center' }}>
      <img src={`${base}img/icon-192.png`} alt="" width={96} height={96} style={{ borderRadius: '22px' }} />
      <h2>Tạo biểu tượng VietKids English ngoài màn hình?</h2>
      <button class="btn lime wide" onClick={yes}>Có</button>
      <button class="btn ghost wide" onClick={skip}>Không</button>
    </div>
  );
}

/** Hướng dẫn máy tính khi trình duyệt chưa cho nút cài một chạm. */
function DesktopSteps() {
  const b = desktopBrowser();
  const S = (n: number, t: any) => <li><b>{n}</b><span>{t}</span></li>;
  const drag = <>Cách nào cũng được: kéo <b>biểu tượng ổ khóa 🔒</b> ở đầu thanh địa chỉ thả ra màn hình Desktop để tạo lối tắt.</>;
  return (
    <ol class="steps">
      {b === 'chrome' && <>
        {S(1, <>Bấm biểu tượng <b>Cài đặt</b> <span class="ico">🖥️⬇</span> ở cuối thanh địa chỉ (bên phải). Nếu không thấy: bấm <b>⋮</b> → <b>Truyền, lưu và chia sẻ</b> → <b>Cài đặt trang này làm ứng dụng</b>.</>)}
        {S(2, <>Bấm <b>Cài đặt</b>.</>)}
        {S(3, drag)}
      </>}
      {b === 'edge' && <>
        {S(1, <>Bấm biểu tượng <b>Ứng dụng có sẵn</b> <span class="ico">⊞</span> ở cuối thanh địa chỉ. Nếu không thấy: bấm <b>⋯</b> → <b>Ứng dụng</b> → <b>Cài đặt trang web này dưới dạng ứng dụng</b>.</>)}
        {S(2, <>Bấm <b>Cài đặt</b>, đánh dấu <b>Tạo lối tắt trên màn hình nền</b> nếu được hỏi.</>)}
        {S(3, drag)}
      </>}
      {b === 'safari' && <>
        {S(1, <>Trên thanh menu, bấm <b>Tệp</b> → <b>Thêm vào Dock</b>.</>)}
        {S(2, <>Bấm <b>Thêm</b>. Biểu tượng Pu hiện ở Dock.</>)}
      </>}
      {(b === 'firefox' || b === 'other') && <>
        {S(1, <>Thu nhỏ cửa sổ trình duyệt để thấy màn hình Desktop.</>)}
        {S(2, <>Kéo <b>biểu tượng ổ khóa 🔒</b> ở đầu thanh địa chỉ thả ra Desktop. Lối tắt VietKids English sẽ hiện ở đó.</>)}
        {S(3, <>Đẹp nhất là mở trang bằng <b>Chrome</b> hoặc <b>Edge</b>: có nút cài một chạm, biểu tượng Pu, mở toàn màn hình.</>)}
      </>}
    </ol>
  );
}

/** Thẻ nhỏ nhắc tạo biểu tượng ngoài màn hình (màn chọn con, bản đồ). Bấm "Để sau" thì nhắc lại sau vài ngày. */
export function InstallNudge(p: { onGuide: () => void; floating?: boolean }) {
  const [show, setShow] = useState(shouldNudge());
  const [, tick] = useState(0);
  useEffect(() => onInstallChange(() => { setShow(shouldNudge()); tick((x) => x + 1); }), []);
  if (!show) return null;
  const pf = platform();
  const make = async () => {
    if (pf === 'prompt') { const ok = await promptInstall(); if (ok) setShow(false); return; }
    p.onGuide();
  };
  return (
    <div class={`install-nudge glass ${p.floating ? 'floating' : ''}`} role="region" aria-label="Tạo biểu tượng VietKids English">
      <img src={`${base}img/icon-192.png`} alt="" width={52} height={52} />
      <div class="txt">
        <b>Tạo biểu tượng VietKids English ngoài màn hình</b>
        <span>Lần sau con chỉ cần bấm vào biểu tượng Pu là vào học, không phải gõ địa chỉ.</span>
      </div>
      <div class="acts">
        <button class="btn lime" onClick={make}>📲 Tạo biểu tượng</button>
        <button class="btn ghost" onClick={() => { snooze(); setShow(false); }}>Để sau</button>
      </div>
    </div>
  );
}
