/** M14 · Ghép: app hoàn chỉnh. Thiết lập → chọn hồ sơ → bản đồ → các mảng học; Sổ liên lạc sau cổng PIN. */
import { Hello } from '../modules/m19-cheer/greeting';
import '../security/guard';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '../ui/theme.css';
import '../ui/kit.css';
import '../ui/play.css';
import '../ui/map.css';
import './shell.css';
import { initCore, navigate, back, currentPath, addRoute, on, type CoreInfo } from '../core';
import { useRoute, useSettings } from '../core/preact';
import { registerSfx, setSfxEnabled, stopAll } from '../modules/m02-audio';
import { registerOffline } from '../modules/m04-packs';
import { isSetUp, SetupWizard, PinGate } from '../modules/m05-setup';
import { ProfilePicker, ProfileEditor, Placement, getChild, currentChildId, selectChild, type Child } from '../modules/m07-profiles';
import { WorldMap, startRewards } from '../modules/m08-map';
import { KinderVillage, KinderLesson, KinderListen } from '../modules/m09-kinder';
import { LessonPlayer, UnitList, ReviewPlayer, ExamPlayer } from '../modules/m10-unit';
import { MathIsland } from '../modules/m11-math';
import { Library, StoryReader } from '../modules/m15-library';
import { VocabBook, DailyReview, startVocab } from '../modules/m12-vocab';
import { ParentBook, startLog, ReceiveTransfer, restartApp } from '../modules/m13-parent';
import '../modules/m13-parent/book.css';
import { startInsights } from '../modules/m16-insights';
import { GiftRoom, startGifts } from '../modules/m17-gifts';
import { AskMia } from '../modules/m18-tutor';
import { PhonicsCorner, PhonicsLesson, PhonicsGate } from '../modules/m19-phonics';
import { HomeDock } from './home-dock';
import { About } from './about';
import { Home } from './home';
import { SharePage } from './share';
import { NotOriginalBanner } from './copyright';
import { InstallScreen, InstallNudge, AskInstall } from './install-ui';
import { KEY as INSTALL_KEY, platform, isEmbedded } from './install';
import { OpenInBrowser, InAppBanner, IconTip } from './open-browser';
import { usedToday, addUsed, grantExtra, overLimit } from './time';

const base = import.meta.env.BASE_URL;
const ROUTES = ['/', '/setup', '/who', '/add', '/place/:id', '/map', '/kinder', '/kinder/:pack/:mode', '/phonics', '/phonics/:pack/:what', '/english/:grade', '/lesson/:pack', '/review/:grade/:k', '/exam/:grade/:k', '/math', '/math-test/:grade', '/library', '/library/:id', '/words', '/words/review', '/gifts', '/parent', '/about', '/install', '/receive', '/share'];
ROUTES.forEach((r) => addRoute(r, null, 'm14'));

/** Cổng PIN mở 5 phút cho mỗi lần vào Sổ liên lạc. */
let parentUntil = 0;
/** Đã qua lần điều hướng đầu tiên khi mở app. */
let launched = false;
/** Trang vừa mở bằng link, không phải tải lại hay trình duyệt khôi phục tab cũ. */
const openedByLink = () => (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'navigate' && !(document as any).wasDiscarded;

function useChild(): [Child | null | undefined, (c: Child | null) => void] {
  const [c, setC] = useState<Child | null | undefined>(undefined);
  useEffect(() => { const id = currentChildId(); id ? getChild(id).then((x) => setC(x ?? null)) : setC(null); }, []);
  return [c, setC];
}

function Rest(p: { child: Child; onMore: () => void }) {
  const [gate, setGate] = useState(false);
  useEffect(() => { stopAll(); }, []); // hết giờ: tắt mọi tiếng (kể cả bài nghe)
  if (gate) return <div class="scr"><PinGate onUnlock={p.onMore} onCancel={() => setGate(false)} /></div>;
  return (
    <div class="scr rest">
      <div class="panel glass" style={{ textAlign: 'center' }}>
        <img class="mascot" src={`${base}img/pu.svg`} alt="" />
        <h1 class="title-kid">Time to rest, {p.child.name}! 🌙</h1>
        <p>Hôm nay con học đủ rồi. Ra chơi, uống nước và nghỉ mắt nhé!</p>
        <button class="btn ghost" onClick={() => setGate(true)}>🔒 Bố mẹ cho thêm 15 phút</button>
      </div>
    </div>
  );
}

function App(p: { info: CoreInfo }) {
  const m = useRoute();
  const path = m?.pattern ?? '/';
  const prm = m?.params ?? {};
  const [child, setChild] = useChild();
  const [setUp, setSetUp] = useState<boolean | null>(null);
  const [, force] = useState(0);
  const s = useSettings();
  const [used, setUsed] = useState(0);
  const [ask, setAsk] = useState(false);
  useEffect(() => { isSetUp().then(setSetUp); }, []);

  // Đếm phút dùng app (chỉ khi đang mở và đang ở khu của con).
  useEffect(() => {
    if (!child) return;
    setUsed(usedToday(child.id, p.info.beta));
    const t = setInterval(() => { if (document.visibilityState === 'visible' && !path.startsWith('/parent')) setUsed(addUsed(child.id, 1, p.info.beta)); }, 60_000);
    return () => clearInterval(t);
  }, [child?.id, path]);

  // Điều hướng mặc định.
  useEffect(() => {
    if (setUp === null || child === undefined) return;
    if (!setUp && !['/', '/setup', '/about', '/receive', '/share'].includes(path)) return navigate('/', true);
    if (setUp && path === '/receive') return navigate('/parent', true);
    if (setUp && path === '/setup') return navigate(child ? '/map' : '/who', true);
    // Mở lại app (biểu tượng, tab cũ): luôn bắt đầu từ trang chủ, không nhảy thẳng vào bài đang dở.
    // Riêng bấm link tới một bài thì vào đúng bài đó (bản đồ nằm sau, để nút ← quay về).
    if (setUp && !launched && !['/', '/about', '/install', '/parent', '/share'].includes(path)) {
      const to = child && path === '/lesson/:pack' && openedByLink() ? currentPath() : '';
      launched = true;
      if (to) { navigate('/map', true); navigate(to); } else navigate('/', true);
    }
    launched = true;
  }, [setUp, child, path]);
  if (setUp === null || child === undefined) return <div class="scr"><p class="muted">Loading…</p></div>;

  // Máy/trình duyệt chưa có dữ liệu mà đang ở trình duyệt nhúng: không cho tạo dữ liệu ở đây.
  if (!setUp && isEmbedded()) return <div class="scr"><OpenInBrowser /></div>;
  const go = (to: string) => navigate(to);
  const pick = (c: Child) => { selectChild(c.id); setChild(c); go('/map'); };
  const needChild = (el: (c: Child) => any) => (child ? el(child) : (navigate('/who', true), null));
  const kidArea = !['/', '/receive', '/install', '/about', '/share', '/setup', '/who', '/add', '/parent', '/place/:id'].includes(path);
  if (child && kidArea && overLimit(used, s.screenLimitMin)) return <Rest child={child} onMore={() => { grantExtra(child.id, 15, p.info.beta); setUsed(usedToday(child.id, p.info.beta)); }} />;

  switch (path) {
    case '/':
      return <Home onStart={() => go(!setUp ? '/setup' : child ? '/map' : '/who')} onAbout={() => go('/about')} />;
    case '/setup':
      return <div class="scr"><SetupWizard onDone={() => { setSetUp(true); navigate('/add', true); }} /></div>;
    case '/about':
      return setUp ? <About onBack={() => back('/who')} onShare={() => go('/share')} /> : <About onBack={() => back('/')} onStart={() => go('/setup')} onReceive={() => go('/receive')} onShare={() => go('/share')} />;
    case '/share':
      return <SharePage onBack={() => back(setUp ? '/who' : '/about')} />;
    case '/receive':
      return (
        <div class="book">
          <header><button class="bk-x" aria-label="Quay lại" onClick={() => back('/about')}>←</button><h2>Chuyển dữ liệu sang máy này</h2></header>
          <main><ReceiveTransfer onDone={() => restartApp()} /></main>
        </div>
      );
    case '/install':
      return <div class="scr"><InstallScreen onDone={() => navigate(child ? '/map' : '/who', true)} /></div>;
    case '/who':
      return (
        <div class="scr" style={{ flexDirection: 'column' }}>
          <InstallNudge onGuide={() => go('/install')} />
          <IconTip />
          <ProfilePicker onPick={pick} onParent={() => go('/parent')} onAdd={() => { parentUntil = 0; go('/add'); }} />
          <button class="about-link" onClick={() => go('/about')}>Giới thiệu</button>
        </div>
      );
    case '/add':
      return (
        <div class="scr">
          {Date.now() < parentUntil || !child ? (
            <ProfileEditor onDone={(c) => (c ? (selectChild(c.id), setChild(c), navigate(`/place/${c.id}`, true)) : back('/who'))} onCancel={() => back('/who')} />
          ) : (
            <PinGate onUnlock={() => { parentUntil = Date.now() + 5 * 60_000; force((x) => x + 1); }} onCancel={() => back('/who')} />
          )}
        </div>
      );
    case '/place/:id':
      return needChild((c) => <div class="scr">{ask ? <AskInstall onDone={() => { setAsk(false); navigate('/map', true); }} onGuide={() => { setAsk(false); navigate('/install', true); }} /> : <Placement child={c} onDone={async () => {
        setChild((await getChild(c.id)) ?? c);
        if (platform() === 'installed' || localStorage.getItem(INSTALL_KEY) === 'installed') navigate('/map', true); else setAsk(true);
      }} />}</div>);
    case '/map':
      return needChild((c) => (
        <div class="map-scr">
          <WorldMap child={c} onIsland={(d) => go(d.route)} onSwitch={() => go('/who')} />
          <HomeDock child={c} onGo={go} />
          <InstallNudge floating onGuide={() => go('/install')} />
          <Hello child={c} onGo={go} />
        </div>
      ));
    case '/phonics':
      return needChild((c) => <PhonicsCorner child={c} onBack={() => go('/map')} onOpen={(pack, what) => go(`/phonics/${pack}/${what}`)} />);
    case '/phonics/:pack/:what':
      return needChild((c) => <PhonicsLesson child={c} packId={prm.pack} what={prm.what} onExit={() => back('/phonics')} />);
    case '/kinder':
      return needChild((c) => <KinderVillage child={c} onBack={() => go('/map')} onOpen={(pack, mode) => go(`/kinder/${pack}/${mode}`)} />);
    case '/kinder/:pack/:mode':
      return needChild((c) => (prm.mode === 'listen' ? <KinderListen child={c} packId={prm.pack} onExit={() => back('/kinder')} /> : <PhonicsGate child={c} onBack={() => back('/kinder')}><KinderLesson child={c} packId={prm.pack} onExit={() => back('/kinder')} /><AskMia pack={prm.pack} /></PhonicsGate>));
    case '/english/:grade':
      return needChild((c) => <UnitList child={c} grade={prm.grade as any} onBack={() => go('/map')} onOpen={(pack) => go(`/lesson/${pack}`)} />);
    case '/lesson/:pack':
      return needChild((c) => (/^g[12]-/.test(prm.pack) ? <PhonicsGate child={c} onBack={() => back('/map')}><LessonPlayer child={c} packId={prm.pack} onExit={() => back('/map')} /><AskMia pack={prm.pack} /></PhonicsGate> : <><LessonPlayer child={c} packId={prm.pack} onExit={() => back('/map')} /><AskMia pack={prm.pack} /></>));
    case '/exam/:grade/:k':
      return needChild((c) => <ExamPlayer child={c} grade={prm.grade as any} k={+prm.k} onExit={() => back(`/english/${prm.grade}`)} />);
    case '/review/:grade/:k':
      return needChild((c) => <ReviewPlayer child={c} grade={prm.grade as any} k={+prm.k} onExit={() => back(`/english/${prm.grade}`)} />);
    case '/math':
      return needChild((c) => <MathIsland child={c} onBack={() => go('/map')} onOpen={(pack) => go(`/lesson/${pack}`)} onTest={(g) => go(`/math-test/${g}`)} />);
    case '/math-test/:grade':
      return needChild((c) => <ExamPlayer child={c} grade={prm.grade as any} k={1} packId={`m-${prm.grade}-test1`} onExit={() => back('/math')} />);
    case '/library':
      return needChild((c) => <Library child={c} onBack={() => go('/map')} onOpen={(id) => go(`/library/${id}`)} />);
    case '/library/:id':
      return needChild((c) => <><StoryReader child={c} storyId={prm.id} onExit={() => back('/library')} onMore={() => back('/library')} /><AskMia pack={'lib-' + prm.id} /></>);
    case '/words':
      return needChild((c) => <VocabBook child={c} onBack={() => go('/map')} onReview={() => go('/words/review')} />);
    case '/gifts':
      return needChild((c) => <GiftRoom child={c} onBack={() => go('/map')} />);
    case '/words/review':
      return needChild((c) => <DailyReview child={c} onExit={() => go('/words')} />);
    case '/parent':
      return Date.now() < parentUntil
        ? <ParentBook onExit={() => { parentUntil = 0; go(child ? '/map' : '/who'); }} />
        : <div class="scr"><PinGate onUnlock={() => { parentUntil = Date.now() + 30 * 60_000; force((x) => x + 1); }} onCancel={() => back('/who')} /></div>;
    default:
      return <div class="scr"><p>Không tìm thấy trang.</p><button class="btn" onClick={() => go('/')}>Về trang đầu</button></div>;
  }
}

/** Dải nhắc "mở bằng Chrome/Safari" chỉ khi trình duyệt nhúng đã có dữ liệu (chưa có thì App hiện màn OpenInBrowser). */
function InAppBannerWhenSetUp() {
  const [on, setOn] = useState(false);
  useEffect(() => { isSetUp().then(setOn); }, []);
  return on ? <InAppBanner /> : null;
}

(async () => {
  const info = await initCore();
  registerSfx(Object.fromEntries(['dung', 'sai', 'sao', 'cham'].map((k) => [k, `${base}media/test/sfx-${k}.mp3`])));
  setSfxEnabled(true);
  startRewards(); startVocab(); startLog(); startInsights(); startGifts();
  // Chuyển sang màn hình khác (kể cả bấm ← hay nút Back của máy): ngắt mọi tiếng đang phát, trước khi màn mới kịp đọc.
  // Tắt màn hình không đổi màn hình nên bài nghe nền vẫn phát tiếp.
  on('route:changed', () => stopAll());
  if (import.meta.env.PROD) registerOffline();
  if (/Android/.test(navigator.userAgent)) document.documentElement.classList.add('android'); // máy cũ thiếu emoji mới: dùng phông kèm app (ui/emoji.css)
  render(<><NotOriginalBanner />{isEmbedded() && <InAppBannerWhenSetUp />}<App info={info} /></>, document.getElementById('app')!);
})();
