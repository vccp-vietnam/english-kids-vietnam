import '../../app/security/guard';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card, Toggle } from '../shared/ui';
import { emit, setFlag, updateSettings } from '../../app/core';
import { useFlag, useSettings } from '../../app/core/preact';
import * as Pr from '../../app/modules/m07-profiles';
import * as M8 from '../../app/modules/m08-map';
import { registerSfx } from '../../app/modules/m02-audio';

const base = import.meta.env.BASE_URL;
registerSfx(Object.fromEntries(['dung', 'sai', 'sao', 'cham'].map((k) => [k, `${base}media/test/sfx-${k}.mp3`])));
M8.startRewards();

function Lab() {
  const list = Pr.useChildren();
  const [child, setChild] = useState<Pr.Child | null>(null);
  const [msg, setMsg] = useState('');
  const s = useSettings();
  const lib = useFlag('library');
  useEffect(() => {
    if (!list) return;
    if (!list.length) { Pr.addChild({ name: 'Su', avatar: '🦊', grade: 'g3' }); Pr.addChild({ name: 'Bon', avatar: '🐼', grade: 'k' }); return; }
    setChild((c) => list.find((x) => x.id === c?.id) ?? list[0]);
  }, [list]);
  if (!child) return null;
  const sim7 = async () => {
    const d = new Date();
    for (let i = 6; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); await M8.update(child.id, (r) => { r.lessonsDone++; M8.bumpStreak(r, M8.today(x)); }, M8.today(x)); }
  };
  return (
    <>
      <Card n={1} title="Bản đồ phiêu lưu" hint="Đảo của con có vòng vàng + 'Start here!'. Đảo cao hơn phủ sương nhưng vẫn ghé được (Peek inside). Chạm ⭐ 🔥 🏅 để xem kho báu.">
        <div class="seg" style={{ marginBottom: '10px' }}>
          {list?.map((c) => <button class={c.id === child.id ? 'on' : ''} onClick={() => setChild(c)}>{c.avatar} {c.name}</button>)}
        </div>
        <div class="seg" style={{ marginBottom: '10px' }}>
          {Pr.GRADES.map((g) => <button class={child.level === g ? 'on' : ''} onClick={() => Pr.updateChild(child.id, { level: g })}>{Pr.GRADE_VI[g]}</button>)}
        </div>
        <div style={{ margin: '0 -16px', borderRadius: '18px', overflow: 'hidden' }}>
          <M8.WorldMap child={child} onIsland={(d) => setMsg(`Con vào ${d.name} → màn ${d.route} (làm ở M9/M10/M11)`)} />
        </div>
        {msg && <p class="msg">{msg}</p>}
      </Card>
      <Card n={2} title="Giả lập con học" hint="Mỗi nút giả như một module báo sự kiện. Sao, chuỗi ngày, huy hiệu phải tự cập nhật; có huy hiệu mới thì hiện màn chúc mừng.">
        <div class="row">
          <button class="btn star" onClick={() => emit('lesson:done', { childId: child.id, lessonId: 'g3u16', stars: 3, strand: 'B' })}>Xong 1 Unit (3⭐)</button>
          <button class="btn lime" onClick={() => emit('lesson:done', { childId: child.id, lessonId: 'm-g1-01', stars: 2, strand: 'C' })}>Xong 1 bài Toán (2⭐)</button>
          <button class="btn pink" onClick={() => { for (let i = 0; i < 30; i++) emit('listen:minutes', { childId: child.id, minutes: 1 }); }}>Nghe 30 phút</button>
          <button class="btn ghost" onClick={sim7}>Học 7 ngày liền</button>
        </div>
      </Card>
      <Card n={3} title="Phụ huynh bật/tắt" hint="Bảng vinh danh mặc định tắt. Bật lên thì trong kho báu có bảng xếp hạng các con trong nhà.">
        <Toggle on={s.leaderboard} label="Bảng vinh danh" sub="Mặc định: tắt" onChange={(v) => updateSettings({ leaderboard: v })} />
        <Toggle on={lib} label="Thư viện truyện (Story Tree)" sub="Đợt sau; tắt thì đảo hiện 'Coming soon'" onChange={(v) => setFlag('library', v)} />
      </Card>
    </>
  );
}

render(
  <LabShell code="M8" title="Bản đồ + thưởng" version={M8.M08_VERSION} intro="8 đảo bay, sao, huy hiệu, chuỗi ngày. Học xong bài thì có thưởng, không bao giờ bị khóa đảo.">
    {() => <Lab />}
  </LabShell>,
  document.getElementById('app')!,
);
