import '../../app/security/guard';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card } from '../shared/ui';
import { db, on } from '../../app/core';
import { useSettings } from '../../app/core/preact';
import * as M5 from '../../app/modules/m05-setup';

let offset = 0;
M5._setClock(() => Date.now() + offset);

function Flow() {
  const [mode, setMode] = useState<'loading' | 'setup' | 'home' | 'gate' | 'open'>('loading');
  useEffect(() => { M5.isSetUp().then((s) => setMode(s ? 'home' : 'setup')); }, []);
  return (
    <Card n={1} title="Thử như phụ huynh thật" hint="Lần đầu: làm 4 bước thiết lập. Sau đó bấm 'Mở Sổ liên lạc', nhập PIN. Thử nhập sai 5 lần, thử 'Quên PIN?' cả 3 cách.">
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {mode === 'setup' && <M5.SetupWizard onDone={() => setMode('home')} />}
        {mode === 'home' && (
          <div class="panel glass">
            <img class="mascot" src={`${import.meta.env.BASE_URL}img/sam.svg`} alt="" />
            <h2>Màn hình của con</h2>
            <p>Con học ở đây, không cần PIN.</p>
            <button class="btn pink wide" onClick={() => setMode('gate')}>🔒 Mở Sổ liên lạc</button>
          </div>
        )}
        {mode === 'gate' && <M5.PinGate onUnlock={() => setMode('open')} onCancel={() => setMode('home')} />}
        {mode === 'open' && (
          <div class="panel glass">
            <h2>✅ Đã mở Sổ liên lạc</h2>
            <p>Sổ liên lạc thật làm ở M13.</p>
            <button class="btn wide" onClick={() => setMode('home')}>Khóa lại</button>
          </div>
        )}
      </div>
    </Card>
  );
}

function StateCard() {
  const s = useSettings();
  const [p, setP] = useState<M5.ParentRow | undefined>();
  const [, tick] = useState(0);
  const refresh = () => M5.getParent().then(setP);
  useEffect(() => {
    refresh();
    const t = setInterval(() => { refresh(); tick((x) => x + 1); }, 1000);
    const off = on('parent:changed', refresh);
    return () => { clearInterval(t); off(); };
  }, []);
  const lockLeft = p ? Math.max(0, p.lockUntil - M5.now()) : 0;
  return (
    <Card n={2} title="Bên trong máy lưu gì" hint="Chỉ lưu bản băm, không ai đọc ngược ra được PIN. Nút tua đồng hồ chỉ có ở trang thử, để anh khỏi phải chờ thật 15 phút.">
      {!p ? <p class="muted">Chưa thiết lập.</p> : (
        <ul class="log">
          <li>PIN: <code>{p.pin.hash.slice(0, 22)}…</code> ({p.pinLength} số, băm {p.pin.iter.toLocaleString('vi-VN')} vòng)</li>
          <li>Câu hỏi: {p.question.text} → câu trả lời <code>{p.question.hash.slice(0, 16)}…</code></li>
          <li>Mã khôi phục: <code>{p.recovery.hash.slice(0, 16)}…</code></li>
          <li>Sai liên tiếp: <b>{p.fails}</b> · mức khóa: <b>{p.lockLevel}</b> · {lockLeft ? `đang khóa ${Math.ceil(lockLeft / 1000)} giây` : 'không khóa'}</li>
          <li>Chờ 15 phút: {p.resetStartedAt ? `bắt đầu lúc ${new Date(p.resetStartedAt).toLocaleTimeString('vi-VN')}` : 'không'}</li>
          <li>Micro: <b>{s.micConsent ? 'đã đồng ý' : 'chưa đồng ý'}</b></li>
        </ul>
      )}
      <div class="row">
        <button class="btn star" onClick={() => { offset += 15 * 60_000; tick((x) => x + 1); }}>⏩ Tua đồng hồ +15 phút</button>
        <button class="btn ghost" onClick={() => { offset += 5 * 60_000; tick((x) => x + 1); }}>⏩ +5 phút (hết khóa tạm)</button>
        <button class="btn ghost" onClick={async () => { await db.del('parent'); location.reload(); }}>Xóa thiết lập, làm lại</button>
      </div>
      <p class="hint">Đồng hồ thử đang lệch: {Math.round(offset / 60000)} phút</p>
    </Card>
  );
}

render(
  <LabShell code="M5" title="Thiết lập + PIN" version={M5.M05_VERSION} intro="Phụ huynh thiết lập lần đầu, khóa Sổ liên lạc bằng PIN, quên PIN có 3 cách lấy lại. Phần học của con không bao giờ bị khóa.">
    {() => (<><Flow /><StateCard /></>)}
  </LabShell>,
  document.getElementById('app')!,
);
