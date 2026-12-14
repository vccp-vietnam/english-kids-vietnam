/** Sổ liên lạc (M13): khu phụ huynh, nền sáng, tiếng Việt. Theo dõi từng con, cài đặt, sao lưu, có gì mới. */
import { CopyrightNote } from '../../shell/copyright';
import { ConsentAsk, ConsentSwitch, FeedbackTab } from '../m16-insights';
import { GiftsParent } from '../m17-gifts/parent';
import { TUTOR_URL } from '../m18-tutor';
import { useEffect, useRef, useState } from 'preact/hooks';
import { updateSettings, setFlag, APP_VERSION, navigate } from '../../core';
import { FamilyCodeCard } from '../m19-sync/ui';
import { useSettings, useFlag } from '../../core/preact';
import { listProgress, type Progress } from '../m06-games';
import { ProfileEditor, useChildren } from '../m07-profiles';
import { GRADE_VI, type Child } from '../m07-profiles';
import { getRewards, BADGES, type Rewards } from '../m08-map';
import { listCards, stats as vstats } from '../m12-vocab';
import { STORIES } from '../m15-library/stories.gen';
import { changePin, changeQuestion, regenerateRecovery, SECURITY_QUESTIONS, isValidPin } from '../m05-setup';
import { weekReport, skills, weakLessons, tips, SKILL_VI, WHATS_NEW, ymd, type Week, type Skills } from './log';
import { downloadBackup, restoreFromText, daysSince } from './backup';
import { SendTransfer, ReceiveTransfer, WipeDevice } from './transfer-ui';
import './book.css';

const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
/** Tên bài dễ đọc từ mã bài. */
export function lessonName(id: string): string {
  let m;
  if ((m = id.match(/^g(\d)-review(\d)/))) return `Tiếng Anh lớp ${m[1]} · Review ${m[2]}`;
  if ((m = id.match(/^g(\d)-u(\d+)/))) return `Tiếng Anh lớp ${m[1]} · Unit ${m[2]}`;
  if ((m = id.match(/^m-(k|g\d)-(.+)/))) return `Toán ${m[1] === 'k' ? 'Mầm non' : 'lớp ' + m[1].slice(1)} · ${m[2]}`;
  if ((m = id.match(/^k-(.+)/))) return `Mầm non · ${m[1]}`;
  if ((m = id.match(/^lib-(.+)/))) { const sid = m[1]; return `Thư viện · ${STORIES.find((s) => s.id === sid)?.titleVi ?? sid}`; }
  return id;
}

function Bar({ v, label }: { v: number | null; label: string }) {
  return (
    <div class="bk-skill">
      <span>{label}</span>
      <i><b style={{ width: `${Math.round((v ?? 0) * 100)}%`, background: v == null ? '#ddd' : v < 0.6 ? '#f39c6b' : v < 0.85 ? '#f4c542' : '#5cc26b' }} /></i>
      <em>{v == null ? 'chưa có' : `${Math.round(v * 100)}%`}</em>
    </div>
  );
}

/** Báo cáo của một con: tuần này + quá trình. */
export function ChildReport(p: { child: Child; day?: string }) {
  const [d, setD] = useState<{ w: Week; sk: Skills; r: Rewards; prog: Progress[]; v: ReturnType<typeof vstats> } | null>(null);
  useEffect(() => {
    (async () => {
      const [w, prog, r, cards] = await Promise.all([weekReport(p.child.id, p.day), listProgress(p.child.id), getRewards(p.child.id), listCards(p.child.id)]);
      setD({ w, prog, r, sk: skills(prog), v: vstats(cards, p.day ?? ymd()) });
    })();
  }, [p.child.id, p.day]);
  if (!d) return <p class="bk-muted">Đang tải…</p>;
  const max = Math.max(15, ...d.w.days.map((x) => x.total));
  const weak = weakLessons(d.prog);
  return (
    <>
      <section class="bk-card">
        <h3>Tuần này</h3>
        <div class="bk-tiles">
          <div><b>{d.w.study}</b><span>phút học</span></div>
          <div><b>{d.w.listen}</b><span>phút nghe</span></div>
          <div><b>{d.w.lessons}</b><span>bài xong</span></div>
          <div><b>{d.w.stories}</b><span>truyện</span></div>
          <div><b>{d.w.activeDays}/7</b><span>ngày học</span></div>
        </div>
        <div class="bk-week">
          {d.w.days.map((x) => (
            <div class="col" title={`${x.date}: ${x.total} phút`}>
              <div class="stack" style={{ height: '90px' }}>
                {(['listen', 'C', 'B', 'A'] as const).map((k) => x[k] > 0 && <i class={`s-${k}`} style={{ height: `${(x[k] / max) * 90}px` }} />)}
              </div>
              <small>{DOW[new Date(x.date + 'T12:00:00').getDay()]}</small>
            </div>
          ))}
        </div>
        <p class="bk-legend"><i class="s-A" /> Mầm non <i class="s-B" /> Tiếng Anh <i class="s-C" /> Toán <i class="s-listen" /> Nghe</p>
      </section>
      <section class="bk-card">
        <h3>Thành tích</h3>
        <p>⭐ {d.r.stars} sao · 🔥 chuỗi {d.r.streak} ngày (dài nhất {d.r.bestStreak}) · 📒 {d.v.total} từ, đã thuộc {d.v.mastered} · 📚 {d.r.stories} truyện đã đọc</p>
        <div class="bk-badges">{d.r.badges.length ? d.r.badges.map((b) => <span title={BADGES[b.id].vi}>{BADGES[b.id].icon} {BADGES[b.id].vi}</span>) : <span class="bk-muted">Chưa có huy hiệu</span>}</div>
      </section>
      <section class="bk-card">
        <h3>Báo cáo quá trình</h3>
        {(Object.keys(SKILL_VI) as (keyof Skills)[]).map((k) => <Bar v={d.sk[k]} label={SKILL_VI[k]} />)}
        {weak.length > 0 && (
          <>
            <p style={{ marginTop: '10px' }}><b>Bài cần ôn:</b></p>
            <ul>{weak.map((x) => <li>{lessonName(x.lessonId)} — điểm {Math.round(x.bestScore * 100)}%</li>)}</ul>
          </>
        )}
        {d.prog.length === 0 && <p class="bk-muted">Con chưa học bài nào. Báo cáo sẽ có sau bài đầu tiên.</p>}
      </section>
      <section class="bk-card bk-tip">
        <h3>💡 Gợi ý cho bố mẹ</h3>
        <ul>{tips(d.w, d.sk, d.v.due).map((t) => <li>{t}</li>)}</ul>
      </section>
    </>
  );
}

function Switch(p: { on: boolean; label: string; sub?: string; onChange: (v: boolean) => void }) {
  return (
    <label class="bk-row">
      <span><b>{p.label}</b>{p.sub && <small>{p.sub}</small>}</span>
      <input type="checkbox" role="switch" checked={p.on} onChange={(e) => p.onChange((e.target as HTMLInputElement).checked)} />
    </label>
  );
}

function SecurityBox() {
  const [mode, setMode] = useState<'' | 'pin' | 'q' | 'code'>('');
  const [f, setF] = useState({ old: '', a: '', b: '', q: SECURITY_QUESTIONS[0], ans: '' });
  const [msg, setMsg] = useState('');
  const [code, setCode] = useState('');
  const set = (k: keyof typeof f) => (e: Event) => setF({ ...f, [k]: (e.target as HTMLInputElement).value });
  const pinIn = (k: 'old' | 'a' | 'b', ph: string) => <input type="password" inputMode="numeric" maxLength={6} placeholder={ph} value={f[k]} onInput={set(k)} />;
  const go = async () => {
    setMsg('');
    if (mode === 'pin') {
      if (!isValidPin(f.a)) return setMsg('PIN mới phải gồm 4–6 chữ số.');
      if (f.a !== f.b) return setMsg('Hai lần nhập PIN mới không khớp.');
      setMsg((await changePin(f.old, f.a)) ? '✅ Đã đổi PIN.' : 'PIN hiện tại không đúng.');
    } else if (mode === 'q') {
      if (f.ans.trim().length < 2) return setMsg('Câu trả lời quá ngắn.');
      setMsg((await changeQuestion(f.old, f.q, f.ans)) ? '✅ Đã đổi câu hỏi bảo mật.' : 'PIN hiện tại không đúng.');
    } else if (mode === 'code') {
      const c = await regenerateRecovery(f.old);
      if (c) { setCode(c); setMsg('✅ Mã khôi phục mới (mã cũ hết hiệu lực). Hãy chép ra giấy.'); } else setMsg('PIN hiện tại không đúng.');
    }
    setF({ ...f, old: '', a: '', b: '', ans: '' });
  };
  return (
    <section class="bk-card">
      <h3>🔒 Bảo mật</h3>
      <div class="bk-seg">
        <button class={mode === 'pin' ? 'on' : ''} onClick={() => setMode('pin')}>Đổi PIN</button>
        <button class={mode === 'q' ? 'on' : ''} onClick={() => setMode('q')}>Câu hỏi bảo mật</button>
        <button class={mode === 'code' ? 'on' : ''} onClick={() => setMode('code')}>Mã khôi phục mới</button>
      </div>
      {mode && (
        <div class="bk-form">
          {pinIn('old', 'PIN hiện tại')}
          {mode === 'pin' && <>{pinIn('a', 'PIN mới (4–6 số)')}{pinIn('b', 'Nhập lại PIN mới')}</>}
          {mode === 'q' && <>
            <select value={f.q} onChange={set('q')}>{SECURITY_QUESTIONS.map((q) => <option>{q}</option>)}</select>
            <input placeholder="Câu trả lời" value={f.ans} onInput={set('ans')} />
          </>}
          <button class="bk-btn" onClick={go}>Xác nhận</button>
        </div>
      )}
      {msg && <p class="bk-msg">{msg}</p>}
      {code && <p class="bk-code">{code}</p>}
    </section>
  );
}

function SettingsTab() {
  const s = useSettings();
  const bg = useFlag('backgroundAudio');
  const kids = useChildren();
  const [edit, setEdit] = useState<Child | 'new' | null>(null);
  if (edit) return <div class="bk-dark"><ProfileEditor child={edit === 'new' ? undefined : edit} onDone={() => setEdit(null)} onCancel={() => setEdit(null)} /></div>;
  return (
    <>
      <section class="bk-card">
        <h3>👧 Hồ sơ các con</h3>
        {kids?.map((c) => (
          <button class="bk-row bk-kid" onClick={() => setEdit(c)}><span><b>{c.avatar} {c.name}</b><small>{GRADE_VI[c.grade]} · đang học mức {GRADE_VI[c.level]}</small></span><span>Sửa ›</span></button>
        ))}
        {(kids?.length ?? 0) < 6 && <button class="bk-btn ghost" onClick={() => setEdit('new')}>＋ Thêm con</button>}
      </section>
      <section class="bk-card">
        <h3>⚙️ Học tập</h3>
        <Switch on={s.micConsent} label="Cho phép dùng micro" sub="Để con luyện nói; VietKids English không ghi âm, không lưu giọng con (NĐ 13/2023)" onChange={(v) => updateSettings({ micConsent: v })} />
        <Switch on={bg} label="Nghe khi tắt màn hình" sub="Bài nghe tiếp tục phát khi khóa máy" onChange={(v) => setFlag('backgroundAudio', v)} />
        <Switch on={s.leaderboard} label="Bảng vinh danh trong nhà" sub="Mặc định tắt; chỉ so các con trong nhà" onChange={(v) => updateSettings({ leaderboard: v })} />
        <p class="bk-muted">🎤 <b>Gia sư AI Thầy Mía</b> luôn có trong mọi bài học: nút tròn "Ask" ở góc màn bài. Bố mẹ ngồi cùng con, đăng nhập Claude một lần; thầy Mía chỉ nói về đúng bài đang học. <a class="bk-link" href={TUTOR_URL} target="_blank" rel="noopener">Mở thử trang Thầy Mía</a></p>
        <ConsentSwitch />
        <label class="bk-row">
          <span><b>Giới hạn thời gian mỗi ngày</b><small>Hết giờ, app nhắc con nghỉ</small></span>
          <select value={String(s.screenLimitMin ?? '')} onChange={(e) => { const v = (e.target as HTMLSelectElement).value; updateSettings({ screenLimitMin: v ? Number(v) : null }); }}>
            <option value="">Không giới hạn</option>{[15, 20, 30, 45, 60].map((m) => <option value={m}>{m} phút</option>)}
          </select>
        </label>
      </section>
      <SecurityBox />
      <section class="bk-card">
        <h3>📲 Lối tắt trên màn hình chính</h3>
        <p class="bk-muted">Thêm biểu tượng VietKids English ra màn hình điện thoại để con mở học nhanh, không cần gõ địa chỉ.</p>
        <a class="bk-btn ghost" style={{ display: 'inline-block', textDecoration: 'none' }} href="#/install">Hướng dẫn thêm ra màn hình chính</a>
      </section>
    </>
  );
}

function BackupTab() {
  const s = useSettings();
  const [msg, setMsg] = useState('');
  const [text, setText] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const ago = daysSince(s.lastBackupAt);
  return (
    <>
      <section class="bk-card">
        <h3>💾 Sao lưu</h3>
        <p>Dữ liệu cả nhà chỉ nằm trong máy này. Sao lưu ra file để chuyển máy hoặc phòng khi xóa trình duyệt.</p>
        <p class={ago == null || ago > 30 ? 'bk-warn' : 'bk-muted'}>{ago == null ? '⚠️ Chưa sao lưu lần nào.' : `Lần gần nhất: ${ago === 0 ? 'hôm nay' : ago + ' ngày trước'}.`}</p>
        <button class="bk-btn" onClick={async () => { try { setMsg(`✅ Đã tạo file ${await downloadBackup()}. Hãy cất vào Google Drive/Zalo của bố mẹ.`); } catch { setMsg('Đã hủy.'); } }}>Tải file sao lưu</button>
      </section>
      <section class="bk-card">
        <h3>♻️ Khôi phục từ file</h3>
        <p>Dữ liệu hiện có trong máy sẽ được <b>thay hoàn toàn</b> bằng dữ liệu trong file.</p>
        <input ref={file} type="file" accept=".json,application/json" onChange={async (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) setText(await f.text()); }} />
        {text && <button class="bk-btn danger" onClick={async () => { try { const r = await restoreFromText(text); setMsg(`✅ Đã khôi phục ${r.children} hồ sơ.`); setText(null); } catch (e: any) { setMsg('❌ ' + e.message); } }}>Thay toàn bộ dữ liệu bằng file này</button>}
      </section>
      {msg && <p class="bk-msg">{msg}</p>}
    </>
  );
}

/** Sau khi nhận/xóa dữ liệu: tải lại app từ màn chọn hồ sơ. */
export function restartApp(to = '#/who') { location.hash = to; location.reload(); }

function MoveTab() {
  const [recv, setRecv] = useState(false);
  return (
    <>
      <SendTransfer />
      {recv ? <ReceiveTransfer replaceWarning onDone={() => restartApp()} />
        : <section class="bk-card"><h3>📥 Nhận dữ liệu từ máy khác</h3><p>Máy này sẽ nhận dữ liệu của máy khác (thay dữ liệu hiện có).</p><button class="bk-btn ghost" onClick={() => setRecv(true)}>Nhận dữ liệu vào máy này</button></section>}
      <WipeDevice onDone={() => restartApp('#/')} />
      <p class="bk-muted" style={{ fontSize: '13px' }}>Muốn nhiều máy/trình duyệt tự đồng bộ thường xuyên: dùng tab <b>Mã gia đình</b>.</p>
    </>
  );
}

function NewsTab() {
  useEffect(() => { updateSettings({ whatsNewSeen: APP_VERSION }); }, []);
  return (
    <>
      {WHATS_NEW.map((n) => (
        <section class="bk-card">
          <h3>Bản {n.version} · {n.date}</h3>
          <ul>{n.items.map((i) => <li>{i}</li>)}</ul>
        </section>
      ))}
    </>
  );
}

export function hasNews(seen: string) { return seen !== APP_VERSION; }

/** Sổ liên lạc. Gọi sau khi đã qua cổng PIN (M5). */
export function ParentBook(p: { onExit: () => void; day?: string }) {
  const kids = useChildren();
  const s = useSettings();
  const [tab, setTab] = useState<'kids' | 'settings' | 'family' | 'move' | 'backup' | 'news' | 'feedback' | 'gifts'>('kids');
  const [kid, setKid] = useState<string | null>(null);
  const cur = kids?.find((c) => c.id === kid) ?? kids?.[0];
  return (
    <div class="book">
      <header>
        <button class="bk-x" aria-label="Đóng Sổ liên lạc" onClick={p.onExit}>✕</button>
        <h2>📒 Sổ liên lạc</h2>
      </header>
      <nav class="bk-tabs">
        <button class={tab === 'kids' ? 'on' : ''} onClick={() => setTab('kids')}>Các con</button>
        <button class={tab === 'gifts' ? 'on' : ''} onClick={() => setTab('gifts')}>Tủ quà</button>
        <button class={tab === 'settings' ? 'on' : ''} onClick={() => setTab('settings')}>Cài đặt</button>
        <button class={tab === 'family' ? 'on' : ''} onClick={() => setTab('family')}>Mã gia đình</button>
        <button class={tab === 'move' ? 'on' : ''} onClick={() => setTab('move')}>Chuyển máy</button>
        <button class={tab === 'backup' ? 'on' : ''} onClick={() => setTab('backup')}>Sao lưu{daysSince(s.lastBackupAt) == null && <i class="dot" />}</button>
        <button class={tab === 'news' ? 'on' : ''} onClick={() => setTab('news')}>Có gì mới{hasNews(s.whatsNewSeen) && <i class="dot" />}</button>
        <button class={tab === 'feedback' ? 'on' : ''} onClick={() => setTab('feedback')}>Góp ý</button>
      </nav>
      <main>
        {tab === 'kids' && (
          <>
            <ConsentAsk />
            {!kids?.length && <p class="bk-muted">Chưa có hồ sơ con. Thêm ở tab Cài đặt.</p>}
            {kids && kids.length > 1 && (
              <div class="bk-seg">{kids.map((c) => <button class={c.id === cur?.id ? 'on' : ''} onClick={() => setKid(c.id)}>{c.avatar} {c.name}</button>)}</div>
            )}
            {cur && <ChildReport key={cur.id} child={cur} day={p.day} />}
          </>
        )}
        {tab === 'gifts' && <GiftsParent />}
        {tab === 'settings' && <SettingsTab />}
        {tab === 'family' && <FamilyCodeCard onJoin={() => navigate('/join')} />}
        {tab === 'move' && <MoveTab />}
        {tab === 'backup' && <BackupTab />}
        {tab === 'news' && <NewsTab />}
        {tab === 'feedback' && <FeedbackTab />}
        <CopyrightNote light />
      </main>
    </div>
  );
}
