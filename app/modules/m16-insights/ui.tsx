/** Giao diện M16 trong Sổ liên lạc: hỏi đồng ý chia sẻ tiến độ học tập, công tắc, xem trước dữ liệu, form góp ý. */
import { isOn } from '../../core/flags';
import { useState } from 'preact/hooks';
import * as I from './insights';

const WHAT_OLD = 'Gửi tiến độ học tập của con: bài đã học, điểm, số phút, chỗ con còn khó hoặc bỏ dở, lớp của con. Không gửi tên, ảnh, giọng nói của con. Bố mẹ tắt lúc nào cũng được. (App luôn đếm số máy đang dùng bằng một mã ngẫu nhiên, không kèm thông tin của con.)';
// Đếm không mã máy thì bỏ câu trong ngoặc (không còn đúng).
const what = () => (isOn('anonCount') ? WHAT_OLD.slice(0, WHAT_OLD.indexOf(' (App')) : WHAT_OLD);

/** Thẻ hỏi một lần ở đầu Sổ liên lạc (chỉ khi đã mở nơi nhận dữ liệu và bố mẹ chưa trả lời). */
export function ConsentAsk() {
  const [show, setShow] = useState(I.enabled() && !I.asked());
  if (!show) return null;
  const pick = (v: boolean) => { I.setConsent(v); setShow(false); };
  return (
    <section class="bk-card bk-tip">
      <h3>📈 Chia sẻ tiến độ học tập với VietKids English?</h3>
      <p>Khi bố mẹ đồng ý, app gửi <b>tiến độ học tập</b> của con về đội ngũ VietKids English. Nhờ đó đội ngũ biết bài nào con thích, bài nào còn khó, để làm các bài tiếp theo hợp với các con hơn.</p>
      <p class="bk-muted">{what()}</p>
      <ProvincePick />
      <div class="bk-row2">
        <button class="bk-btn" onClick={() => pick(true)}>Đồng ý</button>
        <button class="bk-btn ghost" onClick={() => pick(false)}>Không, cảm ơn</button>
      </div>
    </section>
  );
}

/** Công tắc trong tab Cài đặt. */
export function ConsentSwitch() {
  const [on, setOn] = useState(I.consent());
  const [peek, setPeek] = useState(false);
  if (!I.enabled()) return null;
  return (
    <>
      <label class="bk-row">
        <span><b>Chia sẻ tiến độ học tập</b><small>{what()}</small></span>
        <input type="checkbox" role="switch" checked={on} onChange={(e) => { const v = (e.target as HTMLInputElement).checked; I.setConsent(v); setOn(v); }} />
      </label>
      <ProvincePick />
      {on && <button class="bk-link" onClick={() => setPeek(!peek)}>{peek ? 'Ẩn' : 'Xem'} dữ liệu sắp gửi</button>}
      {peek && <pre class="bk-pre">{JSON.stringify(I.preview(), null, 1) || '[]'}</pre>}
    </>
  );
}

/** Tab Góp ý: chấm điểm + viết vài dòng, gửi thẳng về đội ngũ VietKids English. */
export function FeedbackTab() {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [contact, setContact] = useState('');
  const [state, setState] = useState<'' | 'sending' | 'ok' | 'err' | 'wait'>('');
  if (!I.enabled()) return <section class="bk-card"><h3>💬 Góp ý</h3><p class="bk-muted">Phần góp ý sẽ mở trong bản cập nhật tới.</p></section>;
  if (state === 'ok') return <section class="bk-card"><h3>💚 Cảm ơn bố mẹ!</h3><p>Góp ý đã gửi tới đội ngũ VietKids English. {contact ? 'Chúng tôi sẽ liên hệ lại khi cần.' : ''}</p><button class="bk-btn ghost" onClick={() => { setText(''); setRating(0); setState(''); }}>Gửi góp ý khác</button></section>;
  const send = async () => {
    if (!rating && text.trim().length < 3) return;
    setState('sending');
    const r = await I.sendFeedback({ rating, text, contact });
    setState(r === 'wait' ? 'wait' : r ? 'ok' : 'err');
  };
  return (
    <section class="bk-card">
      <h3>💬 Góp ý cho VietKids English</h3>
      <p class="bk-muted">Con thích gì, chỗ nào khó, bài nào lỗi, bố mẹ muốn có thêm gì… Mỗi góp ý đều được đọc.</p>
      <p style={{ margin: '8px 0 4px' }}><b>Con và bố mẹ thấy app thế nào?</b></p>
      <div class="bk-stars">{[1, 2, 3, 4, 5].map((k) => <button aria-label={`${k} sao`} class={k <= rating ? 'on' : ''} onClick={() => setRating(k)}>{['😣', '😕', '🙂', '😀', '🤩'][k - 1]}</button>)}</div>
      <textarea class="bk-input" rows={5} maxLength={2000} placeholder="Ví dụ: Bé 5 tuổi thích phần Move, nhưng phần Say it bé chưa hiểu phải làm gì…" value={text} onInput={(e) => setText((e.target as HTMLTextAreaElement).value)} />
      <input class="bk-input" placeholder="Zalo hoặc email (không bắt buộc, nếu muốn được trả lời)" value={contact} onInput={(e) => setContact((e.target as HTMLInputElement).value)} />
      <p class="bk-muted" style={{ fontSize: '14px' }}>Xin đừng ghi họ tên đầy đủ hay thông tin riêng của con.</p>
      <button class="bk-btn" disabled={state === 'sending' || (!rating && text.trim().length < 3)} onClick={send}>{state === 'sending' ? 'Đang gửi…' : 'Gửi góp ý'}</button>
      {state === 'wait' && <p class="bk-msg">Bố mẹ vừa gửi góp ý rồi. Đợi khoảng {I.feedbackWait()} phút nữa rồi gửi tiếp nhé.</p>}
      {state === 'err' && <p class="bk-msg" style={{ background: '#fdecea', color: '#8a1c1c' }}>Chưa gửi được (mất mạng?). Bố mẹ thử lại sau nhé.</p>}
    </section>
  );
}

/** Chọn tỉnh/thành (không bắt buộc) để biết app đến được vùng nào. */
export function ProvincePick(p: { dark?: boolean }) {
  const [v, setV] = useState(I.province());
  return (
    <label style={{ display: 'block', margin: '8px 0', textAlign: 'left' }}>
      <span style={{ display: 'block', fontWeight: 700, marginBottom: '4px' }}>Gia đình ở tỉnh, thành phố nào? <small style={{ fontWeight: 400, opacity: 0.75 }}>(không bắt buộc)</small></span>
      <select class={p.dark ? 'prov dark' : 'prov'} value={v} onChange={(e) => { const x = (e.target as HTMLSelectElement).value; I.setProvince(x); setV(x); }}>
        <option value="">— Chọn —</option>
        {I.PROVINCES.map((x) => <option value={x}>{x}</option>)}
      </select>
    </label>
  );
}
