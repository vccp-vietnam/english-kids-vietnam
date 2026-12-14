import '../../app/security/guard';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card } from '../shared/ui';
import { emit, db } from '../../app/core';
import * as Pr from '../../app/modules/m07-profiles';
import * as M12 from '../../app/modules/m12-vocab';
import { registerSfx } from '../../app/modules/m02-audio';
import '../../app/modules/m06-games';

const base = import.meta.env.BASE_URL;
registerSfx(Object.fromEntries(['dung', 'sai', 'sao', 'cham'].map((k) => [k, `${base}media/test/sfx-${k}.mp3`])));
M12.startVocab();

function Lab() {
  const list = Pr.useChildren();
  const [child, setChild] = useState<Pr.Child | null>(null);
  const [shift, setShift] = useState(0);
  const [review, setReview] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!list) return;
    if (!list.length) { Pr.addChild({ name: 'Su', avatar: '🦊', grade: 'g3' }); return; }
    setChild((c) => list.find((x) => x.id === c?.id) ?? list[0]);
  }, [list]);
  if (!child) return null;
  const day = M12.addDays(M12.ymd(), shift);
  const done = (lessonId: string, strand: 'A' | 'B' | 'C', missed: string[] = []) => {
    emit('study:done', { childId: child.id, lessonId, strand, score: 0.8, minutes: 6, missedWords: missed });
    setMsg(`Đã giả lập học xong ${lessonId}${missed.length ? `, nói chưa rõ: ${missed.join(', ')}` : ''}. Từ mới vào sổ, ôn từ ngày mai (từ nói chưa rõ: ôn ngay).`);
  };
  return (
    <>
      <Card n={1} title="Giả lập học xong bài" hint="Học xong bài nào, từ của bài đó tự vào sổ. Từ con nói chưa rõ (micro) viền hồng, ôn ngay hôm nay.">
        <div class="row">
          <button class="btn" onClick={() => done('k-animals', 'A')}>🏡 Animals</button>
          <button class="btn pink" onClick={() => done('g3-u16', 'B', ['rabbit', 'parrot'])}>📘 Unit 16 (nói chưa rõ 2 từ)</button>
          <button class="btn lime" onClick={() => done('m-g4-fractions', 'C')}>🔢 Phân số</button>
        </div>
        {msg && <p class="msg">{msg}</p>}
      </Card>
      <Card n={2} title="Sổ từ vựng của con" hint="Chấm xanh dưới thẻ = số lần ôn đúng liên tiếp (ô 1→5: cách 1, 2, 4, 7, 14 ngày). Đủ 5 = đã thuộc (viền vàng). Sai thì về ô đầu. Chạm thẻ để nghe.">
        <div class="row" style={{ alignItems: 'center', marginBottom: '8px' }}>
          <span>Hôm nay giả lập: <b>{day}</b></span>
          <button class="btn ghost" onClick={() => setShift(shift + 1)}>⏩ +1 ngày</button>
          <button class="btn ghost" onClick={() => setShift(shift + 7)}>⏩ +7 ngày</button>
          {shift > 0 && <button class="btn ghost" onClick={() => setShift(0)}>↺ Hôm nay</button>}
        </div>
        <div style={{ margin: '0 -16px', borderRadius: '18px', overflow: 'hidden', background: 'linear-gradient(#030820,#0B4A66)', minHeight: '480px' }}>
          {review ? <M12.DailyReview key={day} child={child} day={day} onExit={() => setReview(false)} /> : <M12.VocabBook key={day} child={child} day={day} onReview={() => setReview(true)} />}
        </div>
      </Card>
      <Card n={3} title="Làm lại" hint="Xóa sổ từ của con này để thử lại từ đầu.">
        <button class="btn ghost" onClick={async () => { for (const c of await M12.listCards(child.id)) await db.del('vocab', [c.childId, c.wordId]); emit('vocab:changed', { childId: child.id }); setShift(0); }}>🗑 Xóa sổ từ</button>
      </Card>
    </>
  );
}

render(
  <LabShell code="M12" title="Sổ từ vựng" version={M12.M12_VERSION} intro="Mỗi từ một thẻ có hình + tiếng + nghĩa. Ôn ngắt quãng 1 → 2 → 4 → 7 → 14 ngày, mỗi ngày một lượt ôn 3–5 phút.">
    {() => <Lab />}
  </LabShell>,
  document.getElementById('app')!,
);
