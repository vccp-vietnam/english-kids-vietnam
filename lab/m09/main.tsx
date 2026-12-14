import '../../app/security/guard';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card } from '../shared/ui';
import * as Pr from '../../app/modules/m07-profiles';
import * as M9 from '../../app/modules/m09-kinder';
import { registerSfx } from '../../app/modules/m02-audio';
import { listProgress } from '../../app/modules/m06-games';

const base = import.meta.env.BASE_URL;
registerSfx(Object.fromEntries(['dung', 'sai', 'sao', 'cham'].map((k) => [k, `${base}media/test/sfx-${k}.mp3`])));

type View = { v: 'village' } | { v: 'play' | 'listen'; pack: string };

function Lab() {
  const list = Pr.useChildren();
  const [child, setChild] = useState<Pr.Child | null>(null);
  const [view, setView] = useState<View>({ v: 'village' });
  const [log, setLog] = useState('');
  useEffect(() => {
    if (!list) return;
    if (!list.length) { Pr.addChild({ name: 'Bon', avatar: '🐼', grade: 'k' }); return; }
    setChild((c) => list.find((x) => x.id === c?.id) ?? list[0]);
  }, [list]);
  const refresh = async () => { if (child) setLog(JSON.stringify(await listProgress(child.id), null, 1)); };
  useEffect(() => { refresh(); }, [child, view]);
  if (!child) return null;
  const back = () => setView({ v: 'village' });
  return (
    <>
      <Card n={1} title="Làng Mầm Non" hint="Chạm chủ đề Animals → Play (bài 4 bước: nghe, nhại, vận động, chơi) hoặc Listen (nghe liên tục, tắt màn hình vẫn phát). Chủ đề khác hiện 'Coming soon'.">
        <div style={{ margin: '0 -16px', borderRadius: '18px', overflow: 'hidden', background: 'linear-gradient(#030820,#0B4A66)', minHeight: '560px' }}>
          {view.v === 'village' && <M9.KinderVillage child={child} onBack={() => setLog('← về bản đồ (M8)')} onOpen={(pack, mode) => setView({ v: mode, pack })} />}
          {view.v === 'play' && <M9.KinderLesson child={child} packId={view.pack} onExit={back} />}
          {view.v === 'listen' && <M9.KinderListen child={child} packId={view.pack} onExit={back} />}
        </div>
        <p class="note">⏳ Giọng Kokoro đọc từ/bài hát được máy GitHub tạo sau mỗi lần đăng; nếu chưa nghe thấy tiếng, đợi vài phút rồi tải lại trang.</p>
      </Card>
      <Card n={2} title="Kết quả lưu vào máy" hint="Mỗi bước xong được lưu ngay (thoát giữa chừng vẫn giữ). Xong cả 4 bước thì có sao và gợi ý 'Bố mẹ chơi cùng con'.">
        <pre style={{ fontSize: '11px', maxHeight: '200px', overflow: 'auto', whiteSpace: 'pre-wrap' }}>{log || '(chưa có)'}</pre>
      </Card>
    </>
  );
}

render(
  <LabShell code="M9" title="Mầm non" version={M9.M09_VERSION} intro="Mảng A theo Thông tư 50: 12 chủ đề, mẫu đầu làm chủ đề Animals (8 con vật).">
    {() => <Lab />}
  </LabShell>,
  document.getElementById('app')!,
);
