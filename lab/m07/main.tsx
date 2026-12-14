import '../../app/security/guard';
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card } from '../shared/ui';
import * as Pr from '../../app/modules/m07-profiles';
import { registerSfx } from '../../app/modules/m02-audio';

const base = import.meta.env.BASE_URL;
registerSfx(Object.fromEntries(['dung', 'sai', 'sao', 'cham'].map((k) => [k, `${base}media/test/sfx-${k}.mp3`])));

function Flow() {
  const [mode, setMode] = useState<{ m: 'pick' } | { m: 'add' } | { m: 'edit'; c: Pr.Child } | { m: 'place'; c: Pr.Child } | { m: 'in'; c: Pr.Child }>({ m: 'pick' });
  const list = Pr.useChildren();
  return (
    <Card n={1} title="Màn chọn hồ sơ" hint="Thêm 2–3 hồ sơ (khác lớp). Con mới tạo sẽ làm bài xếp trình độ 4 câu. Thử cố tình làm sai để thấy app gợi ý học mức thấp hơn.">
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        {mode.m === 'pick' && (
          <Pr.ProfilePicker onPick={(c) => setMode(c.placedAt ? { m: 'in', c } : { m: 'place', c })} onAdd={() => setMode({ m: 'add' })} />
        )}
        {mode.m === 'add' && <Pr.ProfileEditor onDone={(c) => setMode(c ? { m: 'place', c } : { m: 'pick' })} onCancel={() => setMode({ m: 'pick' })} />}
        {mode.m === 'edit' && <Pr.ProfileEditor child={mode.c} onDone={() => setMode({ m: 'pick' })} onCancel={() => setMode({ m: 'pick' })} />}
        {mode.m === 'place' && <Pr.Placement child={mode.c} onDone={() => setMode({ m: 'pick' })} />}
        {mode.m === 'in' && (
          <div class="panel glass">
            <div style={{ fontSize: '64px' }}>{mode.c.avatar}</div>
            <h2>Hi {mode.c.name}!</h2>
            <p>Bản đồ phiêu lưu làm ở M8. Mức học: {Pr.GRADE_VI[mode.c.level]}</p>
            <button class="btn wide" onClick={() => setMode({ m: 'pick' })}>← Đổi hồ sơ</button>
          </div>
        )}
      </div>
      {mode.m === 'pick' && list && list.length > 0 && (
        <>
          <p class="label">Phụ huynh sửa hồ sơ (sẽ nằm trong Sổ liên lạc):</p>
          <div class="row">{list.map((c) => <button class="btn ghost" onClick={() => setMode({ m: 'edit', c })}>{c.avatar} Sửa {c.name}</button>)}</div>
        </>
      )}
    </Card>
  );
}

function Data() {
  const list = Pr.useChildren();
  return (
    <Card n={2} title="Máy lưu gì về con" hint="Chỉ tên gọi, nhân vật, lớp và mức học. Không ảnh thật, không ngày sinh, không họ tên đầy đủ.">
      <ul class="log">
        {list?.length === 0 && <li class="muted">Chưa có hồ sơ.</li>}
        {list?.map((c) => <li><code>{JSON.stringify({ name: c.name, avatar: c.avatar, grade: c.grade, level: c.level, placedAt: c.placedAt?.slice(0, 16) })}</code></li>)}
      </ul>
    </Card>
  );
}

render(
  <LabShell code="M7" title="Hồ sơ con" version={Pr.M07_VERSION} intro="Mỗi con một hồ sơ, một hòn đảo riêng. Con mới làm bài chơi xếp trình độ ngắn.">
    {() => (<><Flow /><Data /></>)}
  </LabShell>,
  document.getElementById('app')!,
);
