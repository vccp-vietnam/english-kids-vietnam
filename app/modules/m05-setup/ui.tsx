/** Giao diện M5: thiết lập lần đầu, cổng PIN, quên PIN 3 lớp. Tiếng Việt (dành cho phụ huynh). */
import { useEffect, useRef, useState } from 'preact/hooks';
import { updateSettings } from '../../core';
import * as P from './pin';
import * as Share from '../m16-insights/insights';
import { ProvincePick } from '../m16-insights/ui';
import '../../ui/kit.css';

const base = import.meta.env.BASE_URL;
const fmtMs = (ms: number) => { const s = Math.ceil(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} giây`; };

/** Bàn phím số. */
export function Keypad(props: { value: string; max?: number; disabled?: boolean; onChange: (v: string) => void }) {
  const max = props.max ?? 6;
  const press = (d: string) => props.value.length < max && props.onChange(props.value + d);
  return (
    <div class="keypad">
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button disabled={props.disabled} onClick={() => press(d)}>{d}</button>)}
      <span />
      <button disabled={props.disabled} onClick={() => press('0')}>0</button>
      <button disabled={props.disabled} aria-label="Xóa" onClick={() => props.onChange(props.value.slice(0, -1))}>⌫</button>
    </div>
  );
}

function Dots({ n, filled, shake }: { n: number; filled: number; shake?: boolean }) {
  return <div class={`dots ${shake ? 'shake' : ''}`}>{Array.from({ length: n }, (_, i) => <i class={i < filled ? 'on' : ''} />)}</div>;
}

/** Nhập PIN mới 2 lần. */
function NewPin(props: { step?: string; title?: string; onDone: (pin: string) => void }) {
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState('');
  const cur = confirm ? b : a;
  return (
    <div class="panel glass">
      {props.step && <div class="stepn">{props.step}</div>}
      <h2>{confirm ? 'Nhập lại mã PIN' : props.title ?? 'Đặt mã PIN'}</h2>
      <p>{confirm ? 'Nhập lại đúng mã vừa đặt.' : 'Mã PIN 4 đến 6 số, dùng để mở Sổ liên lạc. Phần học của con không bao giờ bị khóa.'}</p>
      <Dots n={Math.max(4, confirm ? a.length : Math.max(4, a.length))} filled={cur.length} shake={!!err} />
      <div class="err">{err}</div>
      <Keypad value={cur} max={confirm ? a.length : 6} onChange={(v) => { setErr(''); confirm ? setB(v) : setA(v); }} />
      {!confirm && <button class="btn wide" disabled={!P.isValidPin(a)} onClick={() => setConfirm(true)}>Tiếp tục</button>}
      {confirm && (
        <>
          <button class="btn wide" disabled={b.length !== a.length} onClick={() => (b === a ? props.onDone(a) : (setErr('Hai lần nhập chưa khớp, đặt lại nhé'), setB(''), setA(''), setConfirm(false)))}>Xác nhận</button>
          <button class="link" onClick={() => { setConfirm(false); setA(''); setB(''); }}>← Đặt lại từ đầu</button>
        </>
      )}
    </div>
  );
}

/** Thiết lập lần đầu: chào mừng → PIN → câu hỏi bảo mật → mã khôi phục → micro → (chia sẻ tiến độ học tập, khi đã có nơi nhận). */
export function SetupWizard(props: { onDone: () => void }) {
  const [step, setStep] = useState<'welcome' | 'pin' | 'question' | 'code' | 'mic' | 'share'>('welcome');
  // Có nơi nhận tiến độ học tập thì thêm bước 5: hỏi bố mẹ có chia sẻ không.
  const N = Share.enabled() ? 5 : 4;
  const [pin, setPin] = useState('');
  const [q, setQ] = useState(P.SECURITY_QUESTIONS[0]);
  const [ans, setAns] = useState('');
  const [code, setCode] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  if (step === 'welcome')
    return (
      <div class="panel glass">
        <img class="mascot" src={`${base}img/pu.svg`} alt="" />
        <p class="kick">Dành cho phụ huynh</p>
        <h1>Chào mừng đến VietKids English</h1>
        <p>Bố mẹ dành 2 phút thiết lập: đặt mã PIN cho Sổ liên lạc và tạo hồ sơ cho con. Mọi dữ liệu chỉ lưu trên máy này.</p>
        <button class="btn wide" onClick={() => setStep('pin')}>Bắt đầu thiết lập</button>
        <p class="note">Không cần tài khoản · Miễn phí đầy đủ</p>
      </div>
    );
  if (step === 'pin') return <NewPin step={`Bước 1 / ${N}`} onDone={(p) => { setPin(p); setStep('question'); }} />;
  if (step === 'question')
    return (
      <div class="panel glass">
        <div class="stepn">Bước 2 / {N}</div>
        <h2>Câu hỏi bảo mật</h2>
        <p>Dùng khi bố mẹ quên PIN. Viết có dấu hay không dấu đều được.</p>
        <select class="field" value={q} onChange={(e) => setQ((e.target as HTMLSelectElement).value)}>
          {P.SECURITY_QUESTIONS.map((x) => <option value={x}>{x}</option>)}
        </select>
        <input class="field" placeholder="Câu trả lời" value={ans} onInput={(e) => setAns((e.target as HTMLInputElement).value)} />
        <button class="btn wide" disabled={!P.normalizeAnswer(ans) || busy} onClick={async () => {
          setBusy(true);
          setCode(await P.setupParent({ pin, question: q, answer: ans }));
          setBusy(false);
          setStep('code');
        }}>{busy ? 'Đang lưu…' : 'Tiếp tục'}</button>
      </div>
    );
  if (step === 'code')
    return (
      <div class="panel glass">
        <div class="stepn">Bước 3 / {N}</div>
        <h2>Mã khôi phục</h2>
        <p>Nếu quên PIN, nhập mã này để đặt PIN mới. Bố mẹ chép ra giấy hoặc chụp màn hình và cất kỹ.</p>
        <p class="kick" style={{ color: 'var(--star-ink)' }}>Mã của gia đình</p>
        <div class="code">{code}</div>
        <button class="btn ghost" onClick={() => navigator.clipboard?.writeText(code).then(() => setCopied(true), () => {})}>{copied ? '✓ Đã sao chép' : 'Sao chép mã'}</button>
        <label class="check"><input type="checkbox" checked={saved} onChange={(e) => setSaved((e.target as HTMLInputElement).checked)} /> <span>Tôi đã cất mã khôi phục ở nơi an toàn</span></label>
        <p class="note">Quên cả PIN và mã này vẫn khôi phục được: làm thử thách người lớn rồi chờ 15 phút. Tiến độ học của con luôn được giữ nguyên.</p>
        <button class="btn wide" disabled={!saved} onClick={() => setStep('mic')}>Tiếp tục</button>
      </div>
    );
  const afterMic = () => (N === 5 ? setStep('share') : props.onDone());
  if (step === 'share')
    return (
      <div class="panel glass">
        <div class="stepn">Bước 5 / 5</div>
        <h2>Chia sẻ tiến độ học tập với VietKids English?</h2>
        <p>Khi bố mẹ đồng ý, app gửi tiến độ học tập của con (bài đã học, điểm, số phút, chỗ con còn khó hoặc bỏ dở, lớp của con) về đội ngũ VietKids English để làm các bài tiếp theo hợp với các con hơn. Không gửi tên, ảnh, giọng nói của con. Bố mẹ tắt lúc nào cũng được trong Sổ liên lạc.</p>
        <ProvincePick dark />
        <button class="btn lime wide" onClick={() => { Share.setConsent(true); props.onDone(); }}>Đồng ý chia sẻ tiến độ học tập</button>
        <button class="btn ghost wide" onClick={() => { Share.setConsent(false); props.onDone(); }}>Chưa, để sau</button>
      </div>
    );
  return (
    <div class="panel glass">
      <div class="stepn">Bước 4 / {N}</div>
      <h2>Cho con luyện nói bằng micro?</h2>
      <p>Khi con bấm micro, giọng nói được trình duyệt gửi tới dịch vụ nhận dạng của Google (Android) hoặc Apple (iPhone) để chuyển thành chữ. VietKids English không lưu và không gửi giọng của con đi đâu; khi con đọc truyện, tiếng đọc chỉ được giữ tạm trong máy để con nghe lại rồi bỏ. Bố mẹ đổi được trong Sổ liên lạc.</p>
      <button class="btn lime wide" onClick={async () => { await updateSettings({ micConsent: true }); afterMic(); }}>Đồng ý cho dùng micro</button>
      <button class="btn ghost wide" onClick={async () => { await updateSettings({ micConsent: false }); afterMic(); }}>Chưa, để sau</button>
    </div>
  );
}

/** Cổng PIN trước Sổ liên lạc. Khóa tạm vẫn bấm được "Quên PIN". */
export function PinGate(props: { onUnlock: () => void; onCancel?: () => void }) {
  const [pin, setPin] = useState('');
  const [len, setLen] = useState(4);
  const [err, setErr] = useState('');
  const [lock, setLock] = useState(0);
  const [forgot, setForgot] = useState(false);
  const busy = useRef(false);

  useEffect(() => { P.getParent().then((p) => p && setLen(p.pinLength)); P.lockState().then((s) => setLock(s.until)); }, [forgot]);
  const [, tick] = useState(0);
  useEffect(() => { if (lock <= P.now()) return; const t = setInterval(() => tick((x) => x + 1), 500); return () => clearInterval(t); }, [lock]);
  const remaining = Math.max(0, lock - P.now());

  const change = async (v: string) => {
    setErr('');
    setPin(v);
    if (v.length < len || busy.current) return;
    busy.current = true;
    const r = await P.verifyPin(v);
    busy.current = false;
    setPin('');
    if (r.ok) return props.onUnlock();
    if (r.locked) { setLock(P.now() + r.remainingMs); setErr(''); }
    else setErr(`Chưa đúng. Còn ${r.triesLeft} lần thử trước khi khóa tạm.`);
  };

  if (forgot) return <Forgot onDone={() => { setForgot(false); setLock(0); }} onBack={() => setForgot(false)} />;
  return (
    <div class="panel glass">
      <p class="kick">Sổ liên lạc</p>
      <h2>Nhập mã PIN</h2>
      <p>Chỉ dành cho bố mẹ.</p>
      <Dots n={len} filled={pin.length} shake={!!err} />
      <div class="err">{remaining > 0 ? `Nhập sai nhiều lần. Thử lại sau ${fmtMs(remaining)}.` : err}</div>
      <Keypad value={pin} max={len} disabled={remaining > 0} onChange={change} />
      <button class="link" onClick={() => setForgot(true)}>Quên PIN?</button>
      {props.onCancel && <button class="link" onClick={props.onCancel}>← Quay lại cho con học</button>}
    </div>
  );
}

/** Quên PIN: 3 lớp. */
export function Forgot(props: { onDone: () => void; onBack: () => void }) {
  const [mode, setMode] = useState<'menu' | 'answer' | 'code' | 'adult' | 'wait' | 'newpin'>('menu');
  const [via, setVia] = useState<'answer' | 'code' | 'wait'>('answer');
  const [q, setQ] = useState('');
  const [val, setVal] = useState('');
  const [err, setErr] = useState('');
  const [ch] = useState(() => P.makeChallenge());
  const [readyAt, setReadyAt] = useState(0);
  const [, tick] = useState(0);
  useEffect(() => { P.getParent().then((p) => setQ(p?.question.text ?? '')); P.resetState().then((s) => { if (s.started) { setReadyAt(s.readyAt); setMode('wait'); } }); }, []);
  useEffect(() => { if (mode !== 'wait') return; const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, [mode]);

  if (mode === 'newpin')
    return <NewPin title="Đặt mã PIN mới" onDone={async (pin) => {
      const ok = via === 'answer' ? await P.recoverWithAnswer(val, pin) : via === 'code' ? await P.recoverWithCode(val, pin) : await P.completeReset(pin);
      if (ok) props.onDone(); else { setErr('Không đặt được PIN mới, thử lại nhé.'); setMode('menu'); }
    }} />;

  if (mode === 'menu')
    return (
      <div class="panel glass">
        <h2>Quên mã PIN</h2>
        <p>Chọn một cách. Tiến độ học của con luôn được giữ nguyên.</p>
        {err && <div class="err">{err}</div>}
        <button class="choice" onClick={() => { setVal(''); setMode('answer'); }}><span class="ic">❓</span><span><b>Trả lời câu hỏi bảo mật</b><small>{q}</small></span></button>
        <button class="choice" onClick={() => { setVal(''); setMode('code'); }}><span class="ic">🔑</span><span><b>Nhập mã khôi phục</b><small>Mã 8 ký tự lúc thiết lập, dạng ABCD-EFGH</small></span></button>
        <button class="choice" onClick={() => { setVal(''); setMode('adult'); }}><span class="ic">⏳</span><span><b>Tôi là phụ huynh, quên hết</b><small>Làm một thử thách rồi chờ 15 phút</small></span></button>
        <button class="link" onClick={props.onBack}>← Quay lại nhập PIN</button>
      </div>
    );

  if (mode === 'answer' || mode === 'code') {
    const isA = mode === 'answer';
    return (
      <div class="panel glass">
        <h2>{isA ? 'Câu hỏi bảo mật' : 'Mã khôi phục'}</h2>
        <p>{isA ? q : 'Nhập mã 8 ký tự (không cần gạch ngang, chữ hoa hay thường đều được).'}</p>
        <input class="field" value={val} autoCapitalize={isA ? 'off' : 'characters'} onInput={(e) => { setVal((e.target as HTMLInputElement).value); setErr(''); }} placeholder={isA ? 'Câu trả lời' : 'ABCD-EFGH'} />
        <div class="err">{err}</div>
        <button class="btn wide" disabled={!val.trim()} onClick={async () => {
          // Kiểm tra trước khi cho đặt PIN mới (băm thử với câu hỏi/mã đã lưu)
          const p = await P.getParent();
          const ok = p && (isA ? await P.checkSecret(P.normalizeAnswer(val), p.question) : await P.checkSecret(P.normalizeCode(val), p.recovery));
          if (!ok) return setErr(isA ? 'Câu trả lời chưa đúng.' : 'Mã chưa đúng.');
          setVia(isA ? 'answer' : 'code');
          setMode('newpin');
        }}>Tiếp tục</button>
        <button class="link" onClick={() => setMode('menu')}>← Cách khác</button>
      </div>
    );
  }

  if (mode === 'adult')
    return (
      <div class="panel glass">
        <h2>Thử thách người lớn</h2>
        <p>Gõ con số này bằng chữ số:</p>
        <div class="code" style={{ fontSize: '24px', letterSpacing: 0 }}>{ch.words}</div>
        <input class="field" inputMode="numeric" value={val} onInput={(e) => { setVal((e.target as HTMLInputElement).value); setErr(''); }} placeholder="Ví dụ: 125" />
        <div class="err">{err}</div>
        <button class="btn wide" onClick={async () => {
          if (val.replace(/\D/g, '') !== String(ch.n)) return setErr('Chưa đúng, đọc lại con số nhé.');
          setReadyAt(await P.startReset());
          setMode('wait');
        }}>Bắt đầu chờ 15 phút</button>
        <button class="link" onClick={() => setMode('menu')}>← Cách khác</button>
      </div>
    );

  const left = Math.max(0, readyAt - P.now());
  return (
    <div class="panel glass">
      <h2>Đợi một chút nhé</h2>
      <p>Để chắc chắn là bố mẹ, app chờ 15 phút. Đóng app vẫn tính giờ. Trong lúc chờ, con vẫn học bình thường.</p>
      <div class="big-timer">{left > 0 ? fmtMs(left) : '✓'}</div>
      <button class="btn wide" disabled={left > 0} onClick={() => { setVia('wait'); setMode('newpin'); }}>Đặt mã PIN mới</button>
      <button class="link" onClick={async () => { await P.cancelReset(); setMode('menu'); }}>Hủy chờ</button>
    </div>
  );
}
