import '../../app/security/guard';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card, Toggle } from '../shared/ui';
import { updateSettings } from '../../app/core';
import { useSettings } from '../../app/core/preact';
import * as Pr from '../../app/modules/m07-profiles';
import * as M11 from '../../app/modules/m11-math';
import { LessonPlayer } from '../../app/modules/m10-unit';
import { registerSfx } from '../../app/modules/m02-audio';

const base = import.meta.env.BASE_URL;
registerSfx(Object.fromEntries(['dung', 'sai', 'sao', 'cham'].map((k) => [k, `${base}media/test/sfx-${k}.mp3`])));

function Lab() {
  const list = Pr.useChildren();
  const [child, setChild] = useState<Pr.Child | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const s = useSettings();
  useEffect(() => {
    if (!list) return;
    if (!list.length) { Pr.addChild({ name: 'Su', avatar: '🦊', grade: 'g3' }); return; }
    setChild((c) => list.find((x) => x.id === c?.id) ?? list[0]);
  }, [list]);
  if (!child) return null;
  return (
    <>
      <Card n={1} title="Đảo Toán" hint="6 vùng từ Mầm non đến lớp 5, mỗi vùng một bài mẫu 7 bước: Chant → Math words → Talk → Play → Story (toán có lời văn) → Say it → Phiếu kết quả. Đổi lớp để thấy 'Start here!' chuyển vùng; mọi vùng đều vào được.">
        <div class="seg" style={{ marginBottom: '10px' }}>
          {Pr.GRADES.map((g) => <button class={child.level === g ? 'on' : ''} onClick={() => Pr.updateChild(child.id, { level: g, grade: g })}>{Pr.GRADE_VI[g]}</button>)}
        </div>
        <div style={{ margin: '0 -16px', borderRadius: '18px', overflow: 'hidden', background: 'linear-gradient(#030820,#0B4A66)', minHeight: '620px' }}>
          {open ? <LessonPlayer child={child} packId={open} onExit={() => setOpen(null)} /> : <M11.MathIsland child={child} onOpen={setOpen} onBack={() => {}} />}
        </div>
        <p class="note">⏳ Giọng đọc do máy GitHub tạo sau mỗi lần đăng; chưa có tiếng thì đợi vài phút rồi tải lại.</p>
      </Card>
      <Card n={2} title="Micro" hint="Bước 'Say it' dùng micro khi bố mẹ cho phép; không thì nghe mẫu và nhại theo.">
        <Toggle on={s.micConsent} label="Cho phép dùng micro" onChange={(v) => updateSettings({ micConsent: v })} />
      </Card>
    </>
  );
}

render(
  <LabShell code="M11" title="Toán tiếng Anh" version={M11.M11_VERSION} intro="Mảng C: Đảo Toán 6 vùng, bám mạch bài Toán Kết nối tri thức. Mỗi cấp một bài mẫu.">
    {() => <Lab />}
  </LabShell>,
  document.getElementById('app')!,
);
