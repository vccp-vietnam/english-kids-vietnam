/** Giao diện chuyển máy (M13): máy cũ hiện chuỗi QR + mã ghép; máy mới quét camera hoặc dán mã sao lưu. */
import { useEffect, useRef, useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import jsQR from 'jsqr';
import { db } from '../../core';
import { exportFamily, importFamily, makePairCode, Collector } from './transfer';

/** Vẽ một khung QR thành SVG. */
export function Qr({ text }: { text: string }) {
  const q = qrcode(0, 'L');
  q.addData(text, 'Byte');
  q.make();
  // Vẽ bằng phần tử Preact, không chèn chuỗi HTML (an toàn với chính sách Trusted Types).
  const n = q.getModuleCount();
  const m = 4;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return (
    <div class="bk-qr">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${n + 2 * m} ${n + 2 * m}`} shape-rendering="crispEdges">
        <rect width="100%" height="100%" fill="#fff" />
        <path d={d} fill="#000" />
      </svg>
    </div>
  );
}

/** Máy cũ: tạo mã ghép + chạy lần lượt các khung QR. */
export function SendTransfer() {
  const [d, setD] = useState<{ code: string; frames: string[]; packed: string } | null>(null);
  const [i, setI] = useState(0);
  const [speed, setSpeed] = useState(600);
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (!d || d.frames.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % d.frames.length), speed);
    return () => clearInterval(t);
  }, [d, speed]);
  const make = async () => { const code = makePairCode(); const r = await exportFamily(code); setD({ code, frames: r.frames, packed: r.packed }); setI(0); };
  if (!d)
    return (
      <section class="bk-card">
        <h3>📤 Gửi dữ liệu sang máy khác</h3>
        <p>Dùng khi đi du lịch, đổi điện thoại, hoặc cho con học trên máy tính bảng. Không cần mạng, không qua máy chủ.</p>
        <ol>
          <li>Trên máy mới: mở VietKids English, chọn <b>Nhận dữ liệu từ máy khác</b>.</li>
          <li>Trên máy này: bấm nút bên dưới, đưa màn hình cho máy mới quét.</li>
          <li>Nhập <b>mã ghép 6 số</b> trên máy mới.</li>
        </ol>
        <button class="bk-btn" onClick={make}>Tạo mã QR chuyển máy</button>
      </section>
    );
  const share = async () => {
    const text = `Mã sao lưu VietKids English (mã ghép gửi riêng):\n${d.packed}`;
    try { if ((navigator as any).share) await (navigator as any).share({ title: 'Mã sao lưu VietKids English', text }); else { await navigator.clipboard.writeText(d.packed); setCopied('Đã sao chép mã sao lưu.'); } } catch {}
  };
  return (
    <>
      <section class="bk-card" style={{ textAlign: 'center' }}>
        <h3>Đưa màn hình này cho máy mới quét</h3>
        <Qr text={d.frames[i]} />
        <p class="bk-muted">Khung {i + 1} / {d.frames.length} · giữ yên đến khi máy mới báo đủ</p>
        <div class="bk-seg" style={{ justifyContent: 'center' }}>
          <button class={speed === 900 ? 'on' : ''} onClick={() => setSpeed(900)}>Chậm</button>
          <button class={speed === 600 ? 'on' : ''} onClick={() => setSpeed(600)}>Vừa</button>
          <button class={speed === 350 ? 'on' : ''} onClick={() => setSpeed(350)}>Nhanh</button>
        </div>
        <p style={{ marginTop: '12px' }}>Mã ghép</p>
        <p class="bk-code">{d.code.slice(0, 3)} {d.code.slice(3)}</p>
        <button class="bk-btn ghost" onClick={make}>Tạo mã mới</button>
      </section>
      <section class="bk-card">
        <h3>🧾 Mã sao lưu dạng chữ (dự phòng)</h3>
        <p>Máy mới không có camera (ví dụ máy tính khách sạn)? Gửi mã này cho chính mình qua Zalo/email, mở trên máy mới, dán vào ô <b>Dán mã sao lưu</b> rồi nhập mã ghép <b>{d.code}</b>. Mã đã được khóa bằng mã ghép, người khác có mã cũng không đọc được.</p>
        <textarea class="bk-pack" readOnly value={d.packed} onFocus={(e) => (e.target as HTMLTextAreaElement).select()} />
        <button class="bk-btn" onClick={share}>Gửi / sao chép mã sao lưu</button>
        {copied && <p class="bk-msg">{copied}</p>}
      </section>
    </>
  );
}

/** Quét QR liên tục từ camera sau. */
function Scanner(p: { onText: (t: string) => void; onError: (m: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    let stream: MediaStream | null = null; let stop = false; let timer = 0;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const BD = (window as any).BarcodeDetector;
    const det = BD ? new BD({ formats: ['qr_code'] }) : null;
    (async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); }
      catch { return p.onError('Không mở được camera. Hãy cho phép dùng camera, hoặc dùng "Dán mã sao lưu" bên dưới.'); }
      const v = video.current!; v.srcObject = stream; v.setAttribute('playsinline', ''); await v.play().catch(() => {});
      const tick = async () => {
        if (stop) return;
        if (v.readyState >= 2) {
          try {
            if (det) { for (const c of await det.detect(v)) p.onText(c.rawValue); }
            else {
              const w = Math.min(800, v.videoWidth); const h = Math.round((v.videoHeight / v.videoWidth) * w);
              canvas.width = w; canvas.height = h; ctx.drawImage(v, 0, 0, w, h);
              const r = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
              if (r) p.onText(r.data);
            }
          } catch {}
        }
        timer = window.setTimeout(tick, 120);
      };
      tick();
    })();
    return () => { stop = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);
  return <video ref={video} class="bk-cam" muted playsInline />;
}

/** Máy mới: quét QR hoặc dán mã sao lưu, nhập mã ghép, thay dữ liệu. */
export function ReceiveTransfer(p: { onDone: (children: number) => void; replaceWarning?: boolean }) {
  const col = useRef(new Collector());
  const [mode, setMode] = useState<'scan' | 'paste'>('scan');
  const [n, setN] = useState({ got: 0, total: 0 });
  const [packed, setPacked] = useState('');
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const onText = (t: string) => {
    if (!col.current.add(t)) return;
    setN({ got: col.current.count, total: col.current.total });
    if (col.current.done) { setPacked(col.current.join()); navigator.vibrate?.(120); }
  };
  const go = async () => {
    setBusy(true); setMsg('');
    try { const k = await importFamily(packed, code.replace(/\D/g, '')); p.onDone(k); }
    catch (e: any) { setMsg('❌ ' + e.message); }
    setBusy(false);
  };
  const ready = packed && code.replace(/\D/g, '').length === 6;
  return (
    <section class="bk-card">
      <h3>📥 Nhận dữ liệu từ máy khác</h3>
      {p.replaceWarning && <p class="bk-warn">Dữ liệu hiện có trên máy này sẽ được thay bằng dữ liệu nhận về.</p>}
      <div class="bk-seg">
        <button class={mode === 'scan' ? 'on' : ''} onClick={() => setMode('scan')}>📷 Quét QR</button>
        <button class={mode === 'paste' ? 'on' : ''} onClick={() => setMode('paste')}>🧾 Dán mã sao lưu</button>
      </div>
      {mode === 'scan' && !packed && (
        <>
          <p>Trên máy cũ: Sổ liên lạc → <b>Chuyển máy</b> → <b>Tạo mã QR</b>. Hướng camera máy này vào màn hình máy cũ.</p>
          <Scanner onText={onText} onError={(m) => { setMsg(m); setMode('paste'); }} />
          <div class="bk-prog"><i style={{ width: `${n.total ? (n.got / n.total) * 100 : 0}%` }} /></div>
          <p class="bk-muted">{n.total ? `Đã nhận ${n.got} / ${n.total} khung` : 'Đang tìm mã QR…'}</p>
        </>
      )}
      {mode === 'paste' && !packed && (
        <>
          <p>Dán mã sao lưu dạng chữ (gửi từ máy cũ qua Zalo/email):</p>
          <textarea class="bk-pack" placeholder="Dán mã sao lưu vào đây" onInput={(e) => setPacked((e.target as HTMLTextAreaElement).value.trim())} />
        </>
      )}
      {packed && (
        <>
          <p class="bk-msg">✅ {mode === 'scan' ? 'Đã nhận đủ dữ liệu.' : 'Đã có mã sao lưu.'} Nhập mã ghép 6 số hiện trên máy cũ:</p>
          <input class="bk-pair" inputMode="numeric" maxLength={7} placeholder="000 000" value={code} onInput={(e) => setCode((e.target as HTMLInputElement).value)} />
          <button class="bk-btn" disabled={!ready || busy} onClick={go}>{busy ? 'Đang chuyển…' : 'Nhận dữ liệu vào máy này'}</button>
          <button class="bk-btn ghost" onClick={() => { col.current = new Collector(); setPacked(''); setN({ got: 0, total: 0 }); setCode(''); }}>Làm lại</button>
        </>
      )}
      {msg && <p class="bk-msg">{msg}</p>}
    </section>
  );
}

/** Máy mượn (khách sạn, máy bạn): xóa sạch dữ liệu gia đình khi dùng xong. */
export function WipeDevice(p: { onDone: () => void }) {
  const [sure, setSure] = useState(false);
  return (
    <section class="bk-card">
      <h3>🧹 Dùng máy mượn xong?</h3>
      <p>Trước khi trả máy (khách sạn, máy của bạn bè), xóa toàn bộ dữ liệu VietKids English khỏi máy này. Nhớ chuyển dữ liệu về máy của mình trước nếu con đã học thêm.</p>
      {!sure ? <button class="bk-btn ghost" onClick={() => setSure(true)}>Xóa dữ liệu khỏi máy này</button>
        : <button class="bk-btn danger" onClick={async () => { await db.clearAll(); clearLocal(); p.onDone(); }}>Chắc chắn xóa hết</button>}
    </section>
  );
}

/** Xóa các mục VietKids English của đúng bản này (bản chính và bản thử /beta/ chung tên miền, không xóa lẫn nhau). */
function clearLocal() {
  const beta = import.meta.env.BASE_URL.includes('/beta/');
  for (const k of Object.keys(localStorage)) if (k.startsWith('vk-') && k.startsWith('vk-beta-') === beta) localStorage.removeItem(k);
}
