import '../../app/security/guard';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card, Toggle } from '../shared/ui';
import { setFlag, updateSettings } from '../../app/core';
import { useFlag, useSettings } from '../../app/core/preact';
import * as Pr from '../../app/modules/m07-profiles';
import * as M10 from '../../app/modules/m10-unit';
import { registerSfx } from '../../app/modules/m02-audio';
import { listProgress } from '../../app/modules/m06-games';

const base = import.meta.env.BASE_URL;
registerSfx(Object.fromEntries(['dung', 'sai', 'sao', 'cham'].map((k) => [k, `${base}media/test/sfx-${k}.mp3`])));

function Lab() {
  const list = Pr.useChildren();
  const [child, setChild] = useState<Pr.Child | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [log, setLog] = useState('');
  const s = useSettings();
  const ai = useFlag('aiTutor');
  useEffect(() => {
    if (!list) return;
    if (!list.length) { Pr.addChild({ name: 'Su', avatar: '🦊', grade: 'g3' }); return; }
    setChild((c) => list.find((x) => x.id === c?.id) ?? list[0]);
  }, [list]);
  useEffect(() => { if (child) listProgress(child.id).then((l) => setLog(JSON.stringify(l.map(({ lessonId, stars, steps, missedWords }) => ({ lessonId, stars, steps, missedWords })), null, 1))); }, [child, open]);
  if (!child) return null;
  return (
    <>
      <Card n={1} title="Unit tiếng Anh (lớp 3, thêm ?g=g1 … g5 để xem lớp khác)" hint="Danh sách Unit của lớp; mọi Unit đã có bài. Bài 7 bước: Chant → Words → Talk (hội thoại, rồi con nhập vai Pu hoặc Lucky) → Sounds (đuôi s) → Speak (nói vào micro) → Game → Phiếu kết quả.">
        <div style={{ margin: '0 -16px', borderRadius: '18px', overflow: 'hidden', background: 'linear-gradient(#030820,#0B4A66)', minHeight: '600px' }}>
          {open ? <M10.LessonPlayer child={child} packId={open} onExit={() => setOpen(null)} /> : <M10.UnitList child={child} grade={((new URLSearchParams(location.search).get('g')) || 'g3') as Pr.Grade} onOpen={setOpen} onBack={() => setLog((x) => x)} />}
        </div>
        <p class="note">⏳ Giọng đọc do máy GitHub tạo sau mỗi lần đăng; chưa có tiếng thì đợi vài phút rồi tải lại.</p>
      </Card>
      <Card n={2} title="Phụ huynh bật/tắt" hint="Micro: tắt thì bước nói chuyển thành 'nghe mẫu và nhại theo'. Anh Mía (gia sư AI): bật thì phiếu kết quả có nút học cùng Anh Mía.">
        <Toggle on={s.micConsent} label="Cho phép dùng micro" sub="Bố mẹ đồng ý (NĐ 13)" onChange={(v) => updateSettings({ micConsent: v })} />
        <Toggle on={ai} label="Anh Mía (gia sư AI)" sub="Mặc định: tắt" onChange={(v) => setFlag('aiTutor', v)} />
      </Card>
      <Card n={3} title="Kết quả lưu vào máy" hint="Mỗi bước lưu điểm 0–1; từ nói chưa rõ vào missedWords để Sổ từ vựng (M12) gom.">
        <pre style={{ fontSize: '11px', maxHeight: '220px', overflow: 'auto', whiteSpace: 'pre-wrap' }}>{log || '(chưa có)'}</pre>
      </Card>
    </>
  );
}

render(
  <LabShell code="M10" title="Unit tiếng Anh" version={M10.M10_VERSION} intro="Mảng B bám Global Success: mẫu đầu Lớp 3 Unit 16 My pets, bài 7 bước. Trình chạy 7 bước dùng chung cho Toán (M11).">
    {() => <Lab />}
  </LabShell>,
  document.getElementById('app')!,
);
