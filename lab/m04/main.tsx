import '../../app/security/guard';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../../app/ui/theme.css';
import '../shared/lab.css';
import { LabShell, Card } from '../shared/ui';
import { on } from '../../app/core';
import * as P from '../../app/modules/m04-packs';
import { playClip } from '../../app/modules/m02-audio';

const ICON: Record<string, string> = { A: '🧸', B: '📘', C: '🔢' };
const STATUS: Record<P.PackStatus, string> = { none: 'Chưa tải về máy', ready: '✅ Đã tải, học được khi không có mạng', update: '🔄 Có bản mới, bấm tải để cập nhật' };

function PacksCard(props: { onOpen: (p: P.PackInfo) => void }) {
  const [packs, setPacks] = useState<P.PackInfo[] | null>(null);
  const [st, setSt] = useState<Record<string, P.PackStatus>>({});
  const [prog, setProg] = useState<Record<string, number>>({});
  const [err, setErr] = useState('');
  const refresh = async () => {
    try {
      const list = await P.listPacks(true);
      setPacks(list);
      setSt(Object.fromEntries(await Promise.all(list.map(async (p) => [p.id, await P.status(p)] as const))));
    } catch (e: any) { setErr(e?.message ?? String(e)); }
  };
  useEffect(() => { refresh(); }, []);
  const dl = async (p: P.PackInfo) => {
    setErr('');
    try {
      await P.download(p, (d, t) => setProg((x) => ({ ...x, [p.id]: t ? d / t : 1 })));
    } catch (e: any) { setErr(`Tải "${p.title}" lỗi: ${e?.message}. Gói chưa được đánh dấu đã tải, anh bấm tải lại là được.`); }
    setProg((x) => { const y = { ...x }; delete y[p.id]; return y; });
    refresh();
  };
  const rm = async (p: P.PackInfo) => { await P.remove(p); refresh(); };
  return (
    <Card n={1} title="Các gói nội dung" hint="Mỗi chủ đề / Unit / bài Toán là một gói. Bấm 'Tải trước' để lưu cả gói vào máy, thanh tiến độ chạy tới hết.">
      {!packs && !err && <p class="muted">Đang tải danh sách gói…</p>}
      {packs?.map((p) => (
        <div class="pack">
          <div class="ico">{ICON[p.strand] ?? '📦'}</div>
          <div class="grow">
            <b>{p.titleVi ?? p.title}</b>
            <small>{p.title} · {p.files} file · {P.fmtBytes(p.bytes)} · v{p.version}</small>
            <small>{STATUS[st[p.id] ?? 'none']}</small>
            {prog[p.id] != null && <div class="progress"><i style={{ width: `${Math.round(prog[p.id] * 100)}%` }} /></div>}
            <div class="row" style={{ marginTop: '8px' }}>
              {st[p.id] !== 'ready' && <button class="btn lime" disabled={prog[p.id] != null} onClick={() => dl(p)}>{prog[p.id] != null ? `${Math.round(prog[p.id] * 100)}%` : '⬇ Tải trước'}</button>}
              {st[p.id] && st[p.id] !== 'none' && <button class="btn ghost" onClick={() => rm(p)}>Xóa khỏi máy</button>}
              <button class="btn" onClick={() => props.onOpen(p)}>Mở gói</button>
            </div>
          </div>
        </div>
      ))}
      {err && <p class="msg">⚠️ {err}</p>}
    </Card>
  );
}

interface Word { id: string; en: string; vi: string; img?: string; audio?: string }

function OpenCard({ pack }: { pack: P.PackInfo | null }) {
  const [items, setItems] = useState<Word[] | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!pack) return;
    setItems(null); setErr('');
    P.loadManifest(pack)
      .then((m) => {
        const f = m.files.find((x) => x.path === 'words.json') ?? m.files.find((x) => x.path === 'terms.json');
        return f ? P.readJson<Word[]>(pack, f.path) : [];
      })
      .then(setItems, (e) => setErr(`Không mở được gói: ${e?.message}. Nếu đang không có mạng, gói này chưa được tải trước.`));
  }, [pack?.id]);
  return (
    <Card n={2} title="Học không mạng" hint="Tải trước gói Con vật → bật CHẾ ĐỘ MÁY BAY → tải lại trang → bấm 'Mở gói': hình vẫn hiện, chạm thẻ vẫn kêu. Gói chưa tải thì phải báo lỗi nhẹ nhàng.">
      {!pack && <p class="muted">Bấm "Mở gói" ở ô 1.</p>}
      {pack && <p><b>{pack.titleVi}</b> <span class="muted">({pack.title})</span></p>}
      {err && <p class="msg">⚠️ {err}</p>}
      <div class="words">
        {items?.map((w) => (
          <button class="word" onClick={() => w.audio && playClip(P.fileUrl(pack!, w.audio))}>
            {w.img ? <img src={P.fileUrl(pack!, w.img)} alt={w.en} /> : <div style={{ fontSize: '40px' }}>🔤</div>}
            <b>{w.en}</b>
            <small>{w.vi}</small>
          </button>
        ))}
      </div>
    </Card>
  );
}

function StorageCard() {
  const [s, setS] = useState<{ used: number; quota: number } | null>(null);
  const [sw, setSw] = useState<boolean | null>(null);
  const [online, setOnline] = useState(navigator.onLine);
  const [log, setLog] = useState<string[]>([]);
  const upd = () => P.storage().then(setS);
  useEffect(() => {
    upd();
    P.registerOffline().then(setSw);
    const a = () => setOnline(true), b = () => setOnline(false);
    addEventListener('online', a); addEventListener('offline', b);
    const o1 = on('pack:installed', (p) => { setLog((l) => [`⬇ Đã tải ${p.id} v${p.version}`, ...l]); upd(); });
    const o2 = on('pack:removed', (p) => { setLog((l) => [`🗑 Đã xóa ${p.id}`, ...l]); upd(); });
    return () => { removeEventListener('online', a); removeEventListener('offline', b); o1(); o2(); };
  }, []);
  return (
    <Card n={3} title="Máy và bộ nhớ" hint="Xem máy đang có mạng không, đã bật chế độ học không mạng chưa, và gói chiếm bao nhiêu chỗ.">
      <div class="glass chips" style={{ marginBottom: 0 }}>
        <span>Mạng: <b>{online ? '📶 Có' : '✈️ Không có'}</b></span>
        <span>Học không mạng: <b>{sw == null ? '…' : sw ? 'Đã bật' : 'Máy không hỗ trợ'}</b></span>
        {s && <span>Đang dùng <b>{P.fmtBytes(s.used)}</b> / còn khoảng <b>{P.fmtBytes(Math.max(0, s.quota - s.used))}</b></span>}
      </div>
      {log.length > 0 && <ul class="log">{log.map((l) => <li>{l}</li>)}</ul>}
      <p class="hint" style={{ marginTop: '10px' }}>Mỗi lần build, công cụ kiểm tra tự động soát nguồn và giấy phép của từng gói (sources.csv). Gói thiếu nguồn hoặc có giấy phép NC thì không được đóng gói.</p>
    </Card>
  );
}

function App() {
  const [open, setOpen] = useState<P.PackInfo | null>(null);
  return (<><PacksCard onOpen={setOpen} /><OpenCard pack={open} /><StorageCard /></>);
}

render(
  <LabShell code="M4" title="Gói nội dung" version={P.M04_VERSION} intro="Bài học được chia thành từng gói. Tải trước gói về máy để con học cả khi không có mạng.">
    {() => <App />}
  </LabShell>,
  document.getElementById('app')!,
);
