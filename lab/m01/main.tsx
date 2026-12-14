/** Trang thử M1 · Lõi — anh bấm thử trên điện thoại theo "Cách thử" trong MODULE.md. */
import '../../app/security/guard';
import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import './lab.css';
import {
  initCore, db, emit, onAny, addRoute, navigate, back, listRoutes, setFlag, listFlags,
  updateSettings, APP_VERSION, CORE_VERSION, type CoreInfo, type EventName,
} from '../../app/core';
import { useRoute, useSettings } from '../../app/core/preact';
import { MIGRATIONS, type Migration } from '../../app/core/migrate';

const base = import.meta.env.BASE_URL;

// Màn hình giả để thử điều hướng (module thật sẽ tự khai báo như thế này).
addRoute('/', { title: 'Màn hình chính', icon: '🏠' }, 'lab');
addRoute('/map', { title: 'Bản đồ phiêu lưu', icon: '🗺️' }, 'm08');
addRoute('/math/:grade/:lesson', { title: 'Bài Toán', icon: '🔢' }, 'm11');
addRoute('/parent', { title: 'Sổ liên lạc', icon: '📒' }, 'm13');

type RouteData = { title: string; icon: string };

function Card(props: { n: number; title: string; hint: string; children: any }) {
  return (
    <section class="glass card">
      <div class="card-head">
        <span class="num">{props.n}</span>
        <div>
          <h2>{props.title}</h2>
          <p class="hint">{props.hint}</p>
        </div>
      </div>
      {props.children}
    </section>
  );
}

function Toggle(props: { on: boolean; label: string; sub?: string; onChange: (v: boolean) => void }) {
  return (
    <button class={`toggle ${props.on ? 'on' : ''}`} onClick={() => props.onChange(!props.on)} aria-pressed={props.on}>
      <span class="toggle-text">
        <b>{props.label}</b>
        {props.sub && <small>{props.sub}</small>}
      </span>
      <span class="knob"><i /></span>
    </button>
  );
}

function RouterCard() {
  const m = useRoute<RouteData>();
  return (
    <Card n={1} title="Điều hướng" hint="Bấm từng nút, xem ô bên dưới đổi theo. Nút Back của điện thoại phải quay lại màn trước.">
      <div class="screen">
        {m ? (
          <>
            <div class="big">{m.data.icon}</div>
            <b>{m.data.title}</b>
            <code>#{m.path}</code>
            {Object.keys(m.params).length > 0 && <small>Biến: {JSON.stringify(m.params)}</small>}
            <small>Khai báo bởi: {listRoutes().find((r) => r.pattern === m.pattern)?.owner}</small>
          </>
        ) : (
          <>
            <div class="big">❓</div>
            <b>Không có màn hình này</b>
            <small>App thật sẽ đưa con về bản đồ</small>
          </>
        )}
      </div>
      <div class="row">
        <button class="btn" onClick={() => navigate('/')}>Chính</button>
        <button class="btn" onClick={() => navigate('/map')}>Bản đồ</button>
        <button class="btn lime" onClick={() => navigate('/math/g1/l03')}>Toán lớp 1 bài 3</button>
        <button class="btn pink" onClick={() => navigate('/parent')}>Sổ liên lạc</button>
        <button class="btn ghost" onClick={() => navigate('/khong-co')}>Đường sai</button>
        <button class="btn ghost" onClick={() => back()}>← Quay lại</button>
      </div>
    </Card>
  );
}

function SettingsCard() {
  const s = useSettings();
  return (
    <Card n={2} title="Cài đặt" hint="Đổi vài mục, rồi bấm Tải lại trang: các mục phải giữ nguyên như anh vừa đặt.">
      <Toggle on={s.micConsent} label="Đồng ý dùng micro" sub="Mặc định: tắt" onChange={(v) => updateSettings({ micConsent: v })} />
      <Toggle on={s.leaderboard} label="Bảng vinh danh" sub="Mặc định: tắt" onChange={(v) => updateSettings({ leaderboard: v })} />
      <Toggle
        on={s.screenLimitMin !== null}
        label="Giới hạn màn hình 30 phút/ngày"
        sub="Mặc định: tắt"
        onChange={(v) => updateSettings({ screenLimitMin: v ? 30 : null })}
      />
      <div class="row">
        <button class="btn star" onClick={() => location.reload()}>⟳ Tải lại trang</button>
      </div>
    </Card>
  );
}

function FlagsCard() {
  const [, tick] = useState(0);
  useSettings();
  return (
    <Card n={3} title="Cờ bật/tắt tính năng" hint="Mỗi tính năng có công tắc riêng. Dấu ★ là đang khác mặc định.">
      {listFlags().map((f) => (
        <Toggle
          key={f.name}
          on={f.on}
          label={`${f.isDefault ? '' : '★ '}${f.label}`}
          sub={f.name}
          onChange={async (v) => { await setFlag(f.name, v); tick((x) => x + 1); }}
        />
      ))}
    </Card>
  );
}

const EV_VI: Record<string, string> = {
  'lesson:done': '⭐ Xong một bài',
  'word:learned': '📗 Học thêm một từ',
  'listen:minutes': '🎧 Nghe thêm phút',
  'settings:changed': '⚙️ Đổi cài đặt',
  'flag:changed': '🚩 Đổi cờ',
  'route:changed': '🧭 Đổi màn hình',
  'data:replaced': '💾 Thay dữ liệu',
};

function EventsCard() {
  const [log, setLog] = useState<{ t: string; name: EventName; p: unknown }[]>([]);
  useEffect(
    () => onAny((name, p) => setLog((l) => [{ t: new Date().toLocaleTimeString('vi-VN'), name, p }, ...l].slice(0, 30))),
    [],
  );
  return (
    <Card n={4} title="Kênh báo sự kiện" hint="Module báo việc đã làm, module khác (sao, sổ từ, báo cáo) nghe. Bấm nút, dòng mới hiện ở trên cùng.">
      <div class="row">
        <button class="btn star" onClick={() => emit('lesson:done', { childId: 'demo', lessonId: 'g3u16', stars: 3, strand: 'B' })}>Xong bài</button>
        <button class="btn lime" onClick={() => emit('word:learned', { childId: 'demo', wordId: 'cat', source: 'g3u16' })}>Học từ "cat"</button>
        <button class="btn pink" onClick={() => emit('listen:minutes', { childId: 'demo', minutes: 5 })}>Nghe 5 phút</button>
      </div>
      <ul class="log">
        {log.length === 0 && <li class="muted">Chưa có sự kiện nào</li>}
        {log.map((e, i) => (
          <li key={log.length - i}>
            <span class="muted">{e.t}</span> {EV_VI[e.name] ?? e.name}
            <code>{JSON.stringify(e.p)}</code>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const NAMES = ['Bống', 'Bin', 'Na', 'Tôm', 'Su'];

function DataCard() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    const d = await db.dumpAll();
    setCounts(Object.fromEntries(Object.entries(d.stores).map(([k, v]) => [k, v.length])));
  };
  useEffect(() => { refresh(); }, []);

  const addChild = async () => {
    const id = 'c' + Date.now().toString(36);
    const name = NAMES[Math.floor(Math.random() * NAMES.length)];
    await db.put('children', { id, name, avatar: Math.random() < 0.5 ? 'pu' : 'sam', level: 'g3' });
    await db.put('progress', { childId: id, lessonId: 'g3u16', stars: 3, tries: 1 });
    await db.put('vocab', { childId: id, wordId: 'cat', box: 1, due: new Date().toISOString().slice(0, 10) });
    setMsg(`Đã thêm hồ sơ thử "${name}"`);
    refresh();
  };

  const exportFile = async () => {
    const d = await db.dumpAll();
    const blob = new Blob([JSON.stringify(d)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vietkids-thu-${new Date().toISOString().slice(0, 10)}.vietkids`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg('Đã tải file sao lưu xuống máy');
  };

  const importFile = async (f: File) => {
    try {
      await db.restoreAll(JSON.parse(await f.text()));
      setMsg('✅ Đã khôi phục từ file');
    } catch (e: any) {
      setMsg('❌ ' + (e?.message ?? 'File không đọc được') + '. Dữ liệu cũ vẫn còn nguyên.');
    }
    refresh();
  };

  const clear = async () => {
    if (!confirmClear) { setConfirmClear(true); setTimeout(() => setConfirmClear(false), 4000); return; }
    setConfirmClear(false);
    await db.clearAll();
    setMsg('Đã xóa sạch dữ liệu thử');
    refresh();
  };

  return (
    <Card n={5} title="Lưu dữ liệu trên máy" hint="Thêm vài hồ sơ, tải lại trang vẫn còn. Sao lưu ra file, xóa sạch, rồi khôi phục từ file: hồ sơ phải quay lại.">
      <div class="stores">
        {Object.entries(counts).map(([k, v]) => (
          <div key={k} class={v ? 'has' : ''}><b>{v}</b><small>{k}</small></div>
        ))}
      </div>
      <div class="row">
        <button class="btn lime" onClick={addChild}>+ Thêm hồ sơ thử</button>
        <button class="btn" onClick={exportFile}>Sao lưu ra file</button>
        <button class="btn star" onClick={() => file.current?.click()}>Khôi phục từ file</button>
        <button class={`btn ${confirmClear ? 'pink' : 'ghost'}`} onClick={clear}>{confirmClear ? 'Bấm lần nữa để xóa' : 'Xóa sạch'}</button>
      </div>
      <input ref={file} type="file" accept=".vietkids,application/json" hidden onChange={(e) => {
        const f = (e.target as HTMLInputElement).files?.[0];
        if (f) importFile(f);
        (e.target as HTMLInputElement).value = '';
      }} />
      {msg && <p class="msg">{msg}</p>}
    </Card>
  );
}

function MigrateCard(props: { mainDb: string }) {
  const [steps, setSteps] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    const name = props.mainDb + '-lab-nang-cap';
    const out: string[] = [];
    try {
      indexedDB.deleteDatabase(name);
      await db.openDb(name, MIGRATIONS);
      await db.put('children', { id: 'c1', name: 'Bống', grade: 3 });
      out.push('1. Bản cũ (dữ liệu v1): lưu hồ sơ { name: "Bống", grade: 3 }');
      const v2: Migration = {
        title: 'v2: đổi "grade: 3" thành "level: g3"',
        async run(_d, tx) {
          const s = tx.objectStore('children');
          for (const c of await s.getAll()) { c.level = `g${c.grade}`; delete c.grade; await s.put(c); }
        },
      };
      const r = await db.openDb(name, [...MIGRATIONS, v2]);
      out.push(`2. Cập nhật app: dữ liệu v${r.from} → v${r.version}, chạy bước "${r.ran.join(', ')}"`);
      const c = await db.get('children', 'c1');
      out.push(`3. Sau nâng cấp: ${JSON.stringify(c)}`);
      out.push(c?.name === 'Bống' && c?.level === 'g3' ? '✅ Dữ liệu được chuyển, không mất' : '❌ Sai, báo Claude');
      await db.closeDb();
      indexedDB.deleteDatabase(name);
    } catch (e: any) {
      out.push('❌ Lỗi: ' + e?.message);
    } finally {
      await db.openDb(props.mainDb); // mở lại kho chính
      setSteps(out);
      setBusy(false);
    }
  };

  return (
    <Card n={6} title="Nâng cấp dữ liệu" hint="Giả lập con đang học bản cũ, app cập nhật đổi cách lưu. Chạy trên kho riêng, không đụng dữ liệu thật.">
      <button class="btn pink" disabled={busy} onClick={run}>{busy ? 'Đang chạy…' : '▶ Chạy thử nâng cấp v1 → v2'}</button>
      {steps.length > 0 && <ol class="steps">{steps.map((s) => <li>{s}</li>)}</ol>}
    </Card>
  );
}

function Lab() {
  const [info, setInfo] = useState<CoreInfo | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { initCore().then(setInfo, (e) => setErr(String(e?.message ?? e))); }, []);

  return (
    <main class="wrap">
      <header class="hero">
        <img src={`${base}img/pu.svg`} alt="Pu" class="m pu" />
        <div>
          <p class="kicker">Trang thử module</p>
          <h1>M1 · Lõi</h1>
          <p class="hint">Phần móng chạy ngầm: con không thấy, nhưng mọi module sau đều đứng trên nó.</p>
        </div>
        <img src={`${base}img/sam.svg`} alt="Lucky" class="m sam" />
      </header>

      {err && <div class="glass card msg">❌ Không mở được kho dữ liệu: {err}. Nếu anh đang ở chế độ ẩn danh của Safari, hãy mở tab thường.</div>}
      {info && (
        <div class="glass chips">
          <span>App <b>v{APP_VERSION}</b></span>
          <span>Lõi <b>{CORE_VERSION}</b></span>
          <span>{info.beta ? 'Bản thử' : 'Bản chính'} · kho <b>{info.name}</b></span>
          <span>Dữ liệu <b>v{info.version}</b></span>
          <span>{info.persisted ? '🔒 Máy giữ dữ liệu lâu dài' : 'ℹ️ Chưa xin được giữ lâu dài (bình thường khi chưa cài app)'}</span>
        </div>
      )}

      {info && (
        <>
          <RouterCard />
          <SettingsCard />
          <FlagsCard />
          <EventsCard />
          <DataCard />
          <MigrateCard mainDb={info.name} />
        </>
      )}
      <p class="foot">VietKids English · trang thử chỉ dùng dữ liệu giả, lưu trong kho riêng của trang này trên máy anh.</p>
    </main>
  );
}

render(<Lab />, document.getElementById('app')!);
