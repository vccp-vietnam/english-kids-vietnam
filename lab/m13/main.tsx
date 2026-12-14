import '../../app/security/guard';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card } from '../shared/ui';
import * as Pr from '../../app/modules/m07-profiles';
import * as M13 from '../../app/modules/m13-parent';
import { startRewards, update as updRewards, bumpStreak } from '../../app/modules/m08-map';
import { startVocab, addWords } from '../../app/modules/m12-vocab';
import { saveStep, finishLesson } from '../../app/modules/m06-games';
import { isSetUp, setupParent } from '../../app/modules/m05-setup';

startRewards(); startVocab(); M13.startLog();

function Lab() {
  const list = Pr.useChildren();
  const [ver, setVer] = useState(0);
  const [msg, setMsg] = useState('');
  useEffect(() => { isSetUp().then((ok) => { if (!ok) setupParent({ pin: '1234', question: 'Tên con vật đầu tiên nhà mình nuôi?', answer: 'mi' }); }); }, []);
  useEffect(() => {
    if (list && !list.length) { Pr.addChild({ name: 'Su', avatar: '🦊', grade: 'g3' }); Pr.addChild({ name: 'Bon', avatar: '🐼', grade: 'k' }); }
  }, [list]);
  const sim = async () => {
    if (!list?.length) return;
    for (const c of list) {
      for (let i = 6; i >= 0; i--) {
        if (Math.random() < 0.3) continue;
        const day = M13.addDays(M13.ymd(), -i);
        await M13.logDay(c.id, (d) => { d.min.B += 5 + Math.round(Math.random() * 10); d.min.C += Math.round(Math.random() * 8); d.min.listen += Math.round(Math.random() * 20); d.lessons.push({ id: 'g3-u16', strand: 'B', score: 0.7 }); }, day);
        await updRewards(c.id, (r) => { r.lessonsDone++; r.stars += 2; bumpStreak(r, day); }, day);
      }
      const steps = { warmup: 1, vocab: 0.9, patterns: 0.7, phonics: 0.45, speak: 0.55, game: 0.8 };
      for (const [k, v] of Object.entries(steps)) await saveStep(c.id, 'g3-u16', 'B', k, v);
      await finishLesson({ childId: c.id, lessonId: 'g3-u16', strand: 'B', stars: 2, score: 0.68, minutes: 12, results: [] });
      for (const [k, v] of Object.entries({ warmup: 1, terms: 1, patterns: 0.9, practice: 0.85, problem: 1, speak: 0.8 })) await saveStep(c.id, 'm-g3-times3', 'C', k, v);
      await finishLesson({ childId: c.id, lessonId: 'm-g3-times3', strand: 'C', stars: 3, score: 0.92, minutes: 9, results: [] });
      await addWords(c.id, [{ word: 'cat' }, { word: 'times' }], { strand: 'B', day: M13.addDays(M13.ymd(), -3) });
    }
    setVer(ver + 1);
    setMsg('Đã giả lập một tuần học cho các con.');
  };
  return (
    <>
      <Card n={1} title="Giả lập dữ liệu" hint="Bấm để tạo một tuần học giả cho các con, rồi xem báo cáo ở ô 2. PIN thử của trang này: 1234.">
        <button class="btn star" onClick={sim}>Giả lập 1 tuần học</button>
        {msg && <p class="msg">{msg}</p>}
      </Card>
      <Card n={2} title="Sổ liên lạc" hint="Nền sáng, tiếng Việt. Tab Các con: báo cáo tuần + quá trình + gợi ý. Cài đặt: hồ sơ, micro, giới hạn giờ, đổi PIN. Sao lưu: tải file / khôi phục. Có gì mới.">
        <div style={{ margin: '0 -16px', borderRadius: '18px', overflow: 'hidden', minHeight: '640px' }}>
          <M13.ParentBook key={ver} onExit={() => setMsg('Đóng Sổ liên lạc → về màn chọn hồ sơ (M14).')} />
        </div>
      </Card>
    </>
  );
}

render(
  <LabShell code="M13" title="Sổ liên lạc" version={M13.M13_VERSION} intro="Khu phụ huynh (sau cổng PIN): theo dõi từng con, báo cáo tuần, báo cáo quá trình 4 kỹ năng, cài đặt, sao lưu, có gì mới.">
    {() => <Lab />}
  </LabShell>,
  document.getElementById('app')!,
);
