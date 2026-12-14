import '../../app/security/guard';
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card } from '../shared/ui';
import * as G from '../../app/modules/m06-games';
import { fileUrl } from '../../app/modules/m04-packs';
import { registerSfx } from '../../app/modules/m02-audio';
import { SAMPLES, TYPE_VI } from './samples';

const base = import.meta.env.BASE_URL;
registerSfx(Object.fromEntries(['dung', 'sai', 'sao', 'cham'].map((k) => [k, `${base}media/test/sfx-${k}.mp3`])));
const resolve = (m: string) => fileUrl({ path: 'preschool/k-animals-demo' }, m);
const bad = SAMPLES.flatMap(G.validateActivity);

function Lab() {
  const [level, setLevel] = useState<G.PlayLevel>('easy');
  const [run, setRun] = useState<G.Activity[] | null>(null);
  const [last, setLast] = useState<string>('');
  if (run)
    return (
      <G.Runner key={run.map((a) => a.id).join()} activities={run} level={level} resolve={resolve} guide={level === 'normal' ? 'sam' : 'pu'} onExit={() => setRun(null)}
        onFinish={(r) => { setLast(`${r.stars} sao, điểm ${Math.round(r.score * 100)}%. ${r.results.map((x) => `${x.id}: ${x.firstTry ? 'đúng ngay' : `${x.tries} lần`}${x.missedWords?.length ? ` (chưa chuẩn: ${x.missedWords.join(', ')})` : ''}`).join(' · ')}`); setRun(null); }} />
    );
  return (
    <>
      <Card n={1} title="Chọn mức" hint="Mầm non: không chấm sai, nói theo chỉ khen. Lớp 1–2: chỉ đọc lời đề, không hiện chữ. Lớp 3–5: hiện chữ, nói được chấm bằng micro.">
        <div class="seg">
          {([['kinder', 'Mầm non'], ['easy', 'Lớp 1–2'], ['normal', 'Lớp 3–5']] as const).map(([k, v]) => <button class={level === k ? 'on' : ''} onClick={() => setLevel(k)}>{v}</button>)}
        </div>
      </Card>
      <Card n={2} title="10 dạng hoạt động" hint="Chạm từng dạng để chơi thử một câu. Thử cả chọn sai: lần 2–3 sai sẽ có gợi ý phát sáng.">
        <div class="row">
          {SAMPLES.map((a) => <button class="btn ghost" onClick={() => setRun([a])}>{TYPE_VI[a.type]}</button>)}
        </div>
        <button class="btn lime wide" style={{ marginTop: '14px' }} onClick={() => setRun(SAMPLES)}>▶ Chơi cả chuỗi 10 câu</button>
        {last && <p class="msg">Lần chơi trước: {last}</p>}
        {bad.length > 0 && <p class="msg">⚠️ Dữ liệu mẫu lỗi: {bad.join('; ')}</p>}
      </Card>
    </>
  );
}

render(
  <LabShell code="M6" title="Bộ trò chơi" version={G.M06_VERSION} intro="10 dạng hoạt động dùng chung cho Mầm non, tiếng Anh và Toán. Bài học chỉ là dữ liệu, M6 tự vẽ.">
    {() => <Lab />}
  </LabShell>,
  document.getElementById('app')!,
);
