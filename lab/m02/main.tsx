import '../../app/security/guard';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card, Toggle, base, fmt } from '../shared/ui';
import { on, setFlag } from '../../app/core';
import { useFlag } from '../../app/core/preact';
import * as A from '../../app/modules/m02-audio';

const m = (f: string) => `${base}media/test/${f}.mp3`;
const TRACKS: A.Track[] = [
  { id: 't1', title: 'Sao đêm', src: m('sao-dem'), artist: 'Nhạc thử VietKids English', artwork: `${base}img/pu.svg` },
  { id: 't2', title: 'Đom đóm', src: m('dom-dom'), artist: 'Nhạc thử VietKids English', artwork: `${base}img/sam.svg` },
  { id: 'bad', title: 'Bài lỗi (thử bỏ qua)', src: m('khong-co-file'), artist: 'Nhạc thử VietKids English' },
  { id: 't3', title: 'Mùa xuân', src: m('mua-xuan'), artist: 'Nhạc thử VietKids English', artwork: `${base}img/pu.svg` },
];
A.registerSfx({ dung: m('sfx-dung'), sai: m('sfx-sai'), sao: m('sfx-sao'), cham: m('sfx-cham') });
A.setListener('demo');

function usePlayer() {
  const [s, setS] = useState(A.getState());
  useEffect(() => A.onState(setS), []);
  return s;
}

function PlayerCard() {
  const s = usePlayer();
  const started = s.queue.length > 0;
  const repeatLabel = { off: 'Không lặp', all: 'Lặp cả danh sách', one: 'Lặp 1 bài' } as const;
  return (
    <Card n={1} title="Danh sách phát" hint="Bấm ▶, rồi TẮT MÀN HÌNH: nhạc phải phát tiếp. Trên màn hình khóa phải có tên bài và nút phát/dừng/chuyển bài.">
      <div class="player">
        <div class={`art ${s.playing ? 'spin' : ''}`}><img src={s.track?.artwork ?? `${base}img/pu.svg`} alt="" /></div>
        <b>{s.track?.title ?? 'Chưa chọn bài'}</b>
        <input class="bar" type="range" min={0} max={s.duration || 1} step={0.1} value={s.position} onInput={(e) => A.seek(+(e.target as HTMLInputElement).value)} />
        <div class="time"><span>{fmt(s.position)}</span><span>{s.loading ? 'đang tải…' : ''}</span><span>{fmt(s.duration)}</span></div>
        <div class="ctrls">
          <button class="btn ghost round" onClick={() => A.prev()} aria-label="Bài trước">⏮</button>
          <button class="btn round big" onClick={() => (started ? A.toggle() : A.setQueue(TRACKS, 0))} aria-label="Phát/Dừng">{s.playing ? '⏸' : '▶'}</button>
          <button class="btn ghost round" onClick={() => A.next()} aria-label="Bài sau">⏭</button>
        </div>
        {s.error && <p class="msg">⚠️ {s.error}</p>}
      </div>
      <ul class="tracks">
        {TRACKS.map((t, i) => (
          <li class={s.index === i ? 'on' : ''}>
            <button onClick={() => (started ? A.playAt(i) : A.setQueue(TRACKS, i))}>{s.index === i && s.playing ? '🔊 ' : '🎵 '}{t.title}</button>
          </li>
        ))}
      </ul>
      <p class="label">Lặp lại</p>
      <div class="seg">
        {(['off', 'all', 'one'] as const).map((r) => (
          <button class={s.repeat === r ? 'on' : ''} onClick={() => A.setRepeat(r)}>{repeatLabel[r]}</button>
        ))}
        <button class={s.shuffle ? 'on' : ''} onClick={() => A.setShuffle(!s.shuffle)}>🔀 Trộn bài</button>
      </div>
      <p class="label">Tốc độ (nghe chậm cho bé nhỏ)</p>
      <div class="seg">
        {[0.75, 1, 1.25].map((r) => (
          <button class={s.rate === r ? 'on' : ''} onClick={() => A.setRate(r)}>{r === 1 ? 'Bình thường' : `${r}×`}</button>
        ))}
      </div>
      <p class="label">Âm lượng trong app</p>
      <input class="bar" type="range" min={0} max={1} step={0.05} value={s.volume} onInput={(e) => A.setVolume(+(e.target as HTMLInputElement).value)} />
    </Card>
  );
}

function SfxCard() {
  return (
    <Card n={2} title="Tiếng động và đọc chen" hint="Chạm nhanh nhiều lần vẫn kêu đủ. Khi nhạc đang phát, bấm 'Đọc chen': nhạc nhỏ lại, đọc xong thì to lại, danh sách không mất.">
      <div class="row">
        <button class="btn lime" onClick={() => A.sfx('dung')}>✔ Đúng</button>
        <button class="btn pink" onClick={() => A.sfx('sai')}>✖ Sai</button>
        <button class="btn star" onClick={() => A.sfx('sao')}>⭐ Được sao</button>
        <button class="btn ghost" onClick={() => A.sfx('cham')}>👆 Chạm</button>
        <button class="btn" onClick={() => A.playClip(m('sfx-sao'))}>🗣 Đọc chen</button>
      </div>
    </Card>
  );
}

function SettingCard() {
  const bg = useFlag('backgroundAudio');
  const [mins, setMins] = useState(0);
  useEffect(() => on('listen:minutes', (p) => setMins((x) => x + p.minutes)), []);
  return (
    <Card n={3} title="Phát nền và đếm phút nghe" hint="Tắt công tắc rồi tắt màn hình: nhạc phải dừng. Cứ nghe đủ 1 phút, ô đếm tăng 1 (để Sổ liên lạc ghi phút nghe).">
      <Toggle on={bg} label="Phát nền khi tắt màn hình" sub="Cờ backgroundAudio, mặc định bật" onChange={(v) => setFlag('backgroundAudio', v)} />
      <p class="label">Phút đã nghe trong lần mở trang này</p>
      <div class="stat">{mins}</div>
    </Card>
  );
}

render(
  <LabShell code="M2" title="Âm thanh" version={A.M02_VERSION} intro="Phát bài nghe, danh sách phát, phát nền khi tắt màn hình, tiếng động. Nên đeo tai nghe hoặc bật loa.">
    {() => (<><PlayerCard /><SfxCard /><SettingCard /></>)}
  </LabShell>,
  document.getElementById('app')!,
);
