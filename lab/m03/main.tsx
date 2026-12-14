import '../../app/security/guard';
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card, Toggle } from '../shared/ui';
import { updateSettings, setFlag } from '../../app/core';
import { useSettings, useFlag } from '../../app/core/preact';
import * as S from '../../app/modules/m03-speech';

const TARGETS = [
  { text: 'cat', vi: 'con mèo', level: 'easy' as const },
  { text: 'I have a dog.', vi: 'Tớ có một con chó.', level: 'easy' as const },
  { text: 'What colour is it?', vi: 'Nó màu gì?', level: 'normal' as const },
  { text: 'Three plus five is eight.', vi: '3 + 5 = 8', level: 'normal' as const },
  { text: 'thirteen', vi: 'mười ba (dễ nhầm với thirty)', level: 'normal' as const },
];

function ConsentCard() {
  const s = useSettings();
  const speech = useFlag('speech');
  const why = S.whyNot();
  return (
    <Card n={1} title="Điều kiện để hiện nút micro" hint="Nút micro chỉ hiện khi máy hỗ trợ, phụ huynh đồng ý và tính năng đang bật. Thiếu một trong ba thì nút ẩn, phần học khác vẫn chạy bình thường.">
      <div class="glass" style={{ padding: '12px', fontSize: '14px', lineHeight: 1.5 }}>
        Khi con bấm micro, giọng nói được trình duyệt gửi tới dịch vụ nhận dạng của <b>Google</b> (Android/Chrome) hoặc <b>Apple</b> (iPhone/Safari) để chuyển thành chữ. VietKids English không ghi âm và không lưu giọng của con.
      </div>
      <Toggle on={s.micConsent} label="Phụ huynh đồng ý dùng micro" sub="Lưu trong cài đặt (M1)" onChange={(v) => updateSettings({ micConsent: v })} />
      <Toggle on={speech} label="Tính năng luyện nói" sub="Cờ speech" onChange={(v) => setFlag('speech', v)} />
      <p class="msg">
        Máy này hỗ trợ nghe giọng nói: <b>{S.isSupported() ? 'Có ✅' : 'Không ❌'}</b>
        <br />
        {why ? `Nút micro: ẨN. ${S.REASON_VI[why]}` : 'Nút micro: HIỆN ✅'}
      </p>
    </Card>
  );
}

function SpeakCard() {
  useSettings();
  useFlag('speech');
  const [i, setI] = useState(0);
  const [live, setLive] = useState(false);
  const [res, setRes] = useState<S.ListenResult | null>(null);
  const t = TARGETS[i];
  const go = async () => {
    if (live) return S.stop();
    setRes(null);
    setLive(true);
    const r = await S.listen({ expected: t.text, level: t.level });
    setLive(false);
    setRes(r);
  };
  return (
    <Card n={2} title="Con nói theo" hint="Chọn câu, bấm micro rồi đọc to bằng tiếng Anh. Thử đọc đúng, đọc thiếu một từ, và đọc từ khác hẳn.">
      <div class="chips2">
        {TARGETS.map((x, k) => <button class={k === i ? 'on' : ''} onClick={() => { setI(k); setRes(null); }}>{x.text}</button>)}
      </div>
      <p class="label">Mức chấm: <b>{t.level === 'easy' ? 'Dễ (lớp 1–2, Mầm non), đúng 60% là đạt' : 'Thường (lớp 3–5), đúng 80% là đạt'}</b> · Nghĩa: {t.vi}</p>
      {S.canUse() ? (
        <button class={`btn pink mic ${live ? 'live' : ''}`} onClick={go} aria-label="Micro">{live ? '👂' : '🎤'}</button>
      ) : (
        <p class="msg">Nút micro đang ẩn (xem ô 1). Anh vẫn thử chấm điểm ở ô 3 được.</p>
      )}
      {live && <p style={{ textAlign: 'center' }}>Pu đang nghe… con nói đi!</p>}
      {res && <Result r={res} />}
    </Card>
  );
}

function Result({ r }: { r: S.ListenResult }) {
  if (r.reason) return <div class="result"><div class="big">🙉</div>{S.REASON_VI[r.reason]}</div>;
  return (
    <div class="result">
      <div class="big">{r.ok ? '🌟' : '💪'}</div>
      <b>{r.ok ? 'Giỏi quá!' : 'Gần đúng rồi, thử lại nhé!'}</b> ({Math.round(r.score * 100)}%)
      <p style={{ fontSize: '22px', margin: '8px 0' }}>
        {r.words.map((w) => <span style={{ color: w.ok ? 'var(--lime)' : 'var(--pink)', marginRight: '6px', textDecoration: w.ok ? 'none' : 'underline' }}>{w.word}</span>)}
      </p>
      <small class="muted">Máy nghe được: “{r.heard}”{r.alternatives.length > 1 ? ` (và ${r.alternatives.length - 1} cách nghe khác)` : ''}</small>
    </div>
  );
}

function TypeCard() {
  const [exp, setExp] = useState('I have a pet dog.');
  const [heard, setHeard] = useState('I have pet dog');
  const [level, setLevel] = useState<S.Level>('easy');
  const r = S.bestMatch([heard], exp, level);
  const inp = { width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--glass-line)', background: 'rgba(3,8,32,.6)', color: 'var(--text)', font: 'inherit', fontSize: '16px' };
  return (
    <Card n={3} title="Thử cách chấm (không cần micro)" hint="Gõ câu mẫu và câu giả như máy nghe được, xem cách chấm. Dùng để chuyên gia xem độ khó dễ có hợp lý không.">
      <p class="label">Câu mẫu</p>
      <input style={inp} value={exp} onInput={(e) => setExp((e.target as HTMLInputElement).value)} />
      <p class="label">Máy nghe được</p>
      <input style={inp} value={heard} onInput={(e) => setHeard((e.target as HTMLInputElement).value)} />
      <div class="seg" style={{ marginTop: '10px' }}>
        <button class={level === 'easy' ? 'on' : ''} onClick={() => setLevel('easy')}>Dễ</button>
        <button class={level === 'normal' ? 'on' : ''} onClick={() => setLevel('normal')}>Thường</button>
      </div>
      <Result r={{ ...r, alternatives: [heard] }} />
    </Card>
  );
}

render(
  <LabShell code="M3" title="Giọng nói" version={S.M03_VERSION} intro="Con đọc to, máy nghe và chấm. Không ghi âm, không lưu giọng của con.">
    {() => (<><ConsentCard /><SpeakCard /><TypeCard /></>)}
  </LabShell>,
  document.getElementById('app')!,
);
