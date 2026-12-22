/** Giao diện M7: chọn hồ sơ (của con, tiếng Anh), sửa hồ sơ (phụ huynh, tiếng Việt), bài xếp trình độ. */
import { useEffect, useState } from 'preact/hooks';
import { on } from '../../core';
import { Runner } from '../m06-games';
import * as Pr from './profiles';
import { PLACEMENT } from './placement';
import '../../ui/kit.css';

export function Island({ color, w = 180 }: { color: number; w?: number }) {
  const [c1, c2] = Pr.ISLAND_COLORS[color % Pr.ISLAND_COLORS.length];
  const id = `is${color}`;
  return (
    <svg viewBox="-10 -30 200 130" width={w} aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="40%" cy="35%" r="70%"><stop offset="0" stop-color={c1} /><stop offset="1" stop-color={c2} /></radialGradient>
        <linearGradient id={id + 'c'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c79a68" /><stop offset="1" stop-color="#8a5f3a" /></linearGradient>
        <radialGradient id={id + 'g'}><stop offset="0" stop-color={c1} stop-opacity=".55" /><stop offset="1" stop-color={c1} stop-opacity="0" /></radialGradient>
      </defs>
      <ellipse cx="90" cy="70" rx="80" ry="22" fill={`url(#${id}g)`} />
      <path d="M0 30 Q18 72 68 80 L90 100 L115 79 Q166 72 180 30 Z" fill={`url(#${id}c)`} />
      <ellipse cx="90" cy="30" rx="90" ry="27" fill={`url(#${id})`} />
      <ellipse cx="90" cy="29" rx="87" ry="25" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" />
    </svg>
  );
}

export function useChildren() {
  const [list, setList] = useState<Pr.Child[] | null>(null);
  useEffect(() => {
    const load = () => Pr.listChildren().then(setList);
    load();
    const a = on('child:changed', load), b = on('data:replaced', load);
    return () => { a(); b(); };
  }, []);
  return list;
}

/** "Who's playing today?" — mỗi con một đảo bay. */
export function ProfilePicker(props: { onPick: (c: Pr.Child) => void; onParent?: () => void; onAdd?: () => void }) {
  const list = useChildren();
  return (
    <div style={{ width: '100%', textAlign: 'center' }}>
      <h1 class="title-kid">Who's playing today?</h1>
      <p class="muted">🔊 Tap your island!</p>
      <div class="islands">
        {list?.map((c) => (
          <button class="isl" onClick={() => { Pr.selectChild(c.id); props.onPick(c); }}>
            <Island color={c.color} />
            <span class="av">{c.avatar}</span>
            <b>{c.name}</b>
            <small>{Pr.GRADE_LAND[c.level]} · {Pr.GRADE_EN[c.level]}</small>
          </button>
        ))}
        {props.onAdd && list && list.length < 6 && (
          <button class="isl add" onClick={props.onAdd}>
            <Island color={5} />
            <span class="av">➕</span>
            <b style={{ fontSize: '18px' }}>Thêm con</b>
          </button>
        )}
      </div>
      {props.onParent && <button class="btn ghost" onClick={props.onParent}>🔒 Sổ liên lạc (phụ huynh)</button>}
    </div>
  );
}

/** Thêm / sửa hồ sơ (phụ huynh). */
export function ProfileEditor(props: { child?: Pr.Child; onDone: (c: Pr.Child | null) => void; onCancel?: () => void }) {
  const c = props.child;
  const [name, setName] = useState(c?.name ?? '');
  const [avatar, setAvatar] = useState(c?.avatar ?? Pr.AVATARS[0]);
  const [grade, setGrade] = useState<Pr.Grade>(c?.grade ?? 'k');
  const [level, setLevel] = useState<Pr.Grade>(c?.level ?? 'k');
  const [err, setErr] = useState('');
  const [del, setDel] = useState(false);
  // Con mới: chọn sẵn hình chưa anh chị em nào dùng, để bé chưa biết chữ nhận ra hồ sơ của mình.
  useEffect(() => {
    if (c) return;
    Pr.listChildren().then((l) => { const used = new Set(l.map((x) => x.avatar)); const free = Pr.AVATARS.find((a) => !used.has(a)); if (free) setAvatar(free); });
  }, []);
  const save = async () => {
    try {
      const r = c ? await Pr.updateChild(c.id, { name, avatar, grade, level }) : await Pr.addChild({ name, avatar, grade });
      props.onDone(r);
    } catch (e: any) { setErr(e.message); }
  };
  return (
    <div class="panel glass">
      <h2>{c ? 'Sửa hồ sơ' : 'Thêm hồ sơ cho con'}</h2>
      <p>Chỉ cần tên gọi ở nhà. Không dùng ảnh thật của con.</p>
      <div class="lbl">Tên hiển thị</div>
      <input class="field" maxLength={20} value={name} placeholder="Ví dụ: Bống" onInput={(e) => setName((e.target as HTMLInputElement).value)} />
      <div class="lbl">Nhân vật của con</div>
      <div class="avatars">{Pr.AVATARS.map((a) => <button class={a === avatar ? 'on' : ''} onClick={() => setAvatar(a)}>{a}</button>)}</div>
      <div class="lbl">Con đang học</div>
      <div class="grades">{Pr.GRADES.map((g) => <button class={g === grade ? 'on' : ''} onClick={() => setGrade(g)}>{Pr.GRADE_VI[g]}</button>)}</div>
      {c && (
        <>
          <div class="lbl">Mức học trong app (sau bài xếp trình độ, bố mẹ đổi được)</div>
          <div class="grades">{Pr.GRADES.map((g) => <button class={g === level ? 'on' : ''} onClick={() => setLevel(g)}>{Pr.GRADE_VI[g]}</button>)}</div>
        </>
      )}
      <div class="err">{err}</div>
      <button class="btn wide" disabled={!Pr.cleanName(name)} onClick={save}>{c ? 'Lưu' : 'Tạo hồ sơ'}</button>
      {props.onCancel && <button class="link" onClick={props.onCancel}>Hủy</button>}
      {c && (
        <button class={`btn ${del ? 'pink' : 'ghost'} wide`} onClick={async () => { if (!del) { setDel(true); setTimeout(() => setDel(false), 4000); return; } await Pr.removeChild(c.id); props.onDone(null); }}>
          {del ? `Bấm lần nữa: xóa hồ sơ và toàn bộ tiến độ của ${c.name}` : 'Xóa hồ sơ'}
        </button>
      )}
    </div>
  );
}

/** Bài xếp trình độ ngắn: 2 câu ở lớp của con + 2 câu mức thấp hơn. */
export function Placement(props: { child: Pr.Child; onDone: (level: Pr.Grade) => void }) {
  const g = props.child.grade;
  const [stage, setStage] = useState<'intro' | 'play' | 'result'>('intro');
  const [level, setLevel] = useState<Pr.Grade>(g);
  const acts = g === 'k' ? PLACEMENT.k : [...PLACEMENT[Pr.below(g)], ...PLACEMENT[g]];
  if (stage === 'intro')
    return (
      <div class="panel glass">
        <img class="mascot" src={`${import.meta.env.BASE_URL}img/pu.svg`} alt="" />
        <h1 class="title-kid">Hi {props.child.name}!</h1>
        <p>Let's play a little game! 🎈</p>
        <button class="btn lime wide" onClick={() => setStage('play')}>Let's go! ➜</button>
      </div>
    );
  if (stage === 'play')
    return (
      <Runner activities={acts} level={g === 'k' ? 'kinder' : Pr.GRADES.indexOf(g) <= 2 ? 'easy' : 'normal'} guide="pu"
        onFinish={({ results }) => {
          const ok = (ids: string[]) => ids.map((id) => results.find((r) => r.id === id)?.firstTry ?? false);
          const lv = Pr.placeFrom(g, ok(PLACEMENT[g].map((a) => a.id)), g === 'k' ? [] : ok(PLACEMENT[Pr.below(g)].map((a) => a.id)));
          setLevel(lv);
          Pr.savePlacement(props.child.id, lv).then(() => setStage('result'));
        }} />
    );
  return (
    <div class="panel glass">
      <h1 class="title-kid">Well done! 🌟</h1>
      <p>Con sẽ bắt đầu ở <b style={{ color: 'var(--star-ink)' }}>{Pr.GRADE_VI[level]}</b> · {Pr.GRADE_LAND[level]}.</p>
      {level !== g && <p class="note">Con học lại mức {Pr.GRADE_VI[level]} cho chắc trước. Bố mẹ đổi được mức trong Sổ liên lạc bất cứ lúc nào.</p>}
      <button class="btn lime wide" onClick={() => props.onDone(level)}>Start! ➜</button>
    </div>
  );
}
