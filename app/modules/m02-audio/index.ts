/**
 * M2 · Âm thanh — phát MP3, danh sách phát, phát nền khi tắt màn hình,
 * nút trên màn hình khóa (Media Session), tiếng động, đếm phút nghe.
 * Chỉ dùng Lõi qua 'app/core'.
 */
import { emit, isOn, on } from '../../core';
import { nextIndex, prevIndex, shuffleOrder, type Repeat } from './queue';

export type { Repeat };
export const M02_VERSION = 'm02-v0.1';

export interface Track {
  id: string;
  title: string;
  src: string;
  /** Dòng phụ trên màn hình khóa, ví dụ "Pu đọc · Animals". */
  artist?: string;
  artwork?: string;
}

export interface PlayerState {
  queue: Track[];
  index: number;
  track: Track | null;
  playing: boolean;
  loading: boolean;
  position: number;
  duration: number;
  repeat: Repeat;
  shuffle: boolean;
  volume: number;
  rate: number;
  error: string | null;
}

const listeners = new Set<(s: PlayerState) => void>();
let el: HTMLAudioElement | null = null;
let clipEl: HTMLAudioElement | null = null;
let queue: Track[] = [];
let index = -1;
let order: number[] | null = null;
let repeat: Repeat = 'off';
let volume = 1;
let rate = 1;
let loading = false;
let error: string | null = null;
let childId: string | null = null;
let heardSec = 0;
let lastT = -1;

function audio(): HTMLAudioElement {
  if (el) return el;
  el = new Audio();
  el.preload = 'auto';
  el.addEventListener('play', () => { lastT = el!.currentTime; push(); });
  el.addEventListener('pause', () => { lastT = -1; push(); });
  el.addEventListener('waiting', () => { loading = true; push(); });
  el.addEventListener('playing', () => { loading = false; error = null; push(); });
  el.addEventListener('loadedmetadata', push);
  el.addEventListener('timeupdate', onTime);
  el.addEventListener('ended', () => {
    const n = nextIndex({ length: queue.length, index, repeat, order }, true);
    if (n < 0) { el!.currentTime = 0; push(); return; }
    load(n, true);
  });
  el.addEventListener('error', () => {
    loading = false;
    error = `Không phát được "${queue[index]?.title ?? ''}"`;
    push();
    // Bài lỗi thì bỏ qua sau 1,5 giây để danh sách vẫn chạy tiếp.
    const failed = index;
    setTimeout(() => { if (index === failed && queue.length > 1) next(); }, 1500);
  });
  // Tắt "phát nền" thì dừng khi tắt màn hình / chuyển app.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !isOn('backgroundAudio')) el?.pause();
  });
  return el;
}

function onTime() {
  const t = el!.currentTime;
  if (lastT >= 0 && !el!.paused) {
    const d = (t - lastT) / (el!.playbackRate || 1);
    if (d > 0 && d < 2) {
      heardSec += d;
      while (heardSec >= 60) {
        heardSec -= 60;
        if (childId) emit('listen:minutes', { childId, minutes: 1 });
      }
    }
  }
  lastT = t;
  updatePosition();
  push();
}

export function getState(): PlayerState {
  const a = el;
  return {
    queue: [...queue],
    index,
    track: queue[index] ?? null,
    playing: !!a && !a.paused,
    loading,
    position: a?.currentTime ?? 0,
    duration: a && isFinite(a.duration) ? a.duration : 0,
    repeat,
    shuffle: !!order,
    volume,
    rate,
    error,
  };
}

function push() {
  const s = getState();
  for (const fn of [...listeners]) fn(s);
}

/** Nghe trạng thái trình phát. Trả về hàm hủy. */
export function onState(fn: (s: PlayerState) => void): () => void {
  listeners.add(fn);
  fn(getState());
  return () => listeners.delete(fn);
}

/** Con đang nghe (để đếm phút nghe cho đúng con). */
export function setListener(id: string | null) {
  childId = id;
}

function load(i: number, autoplay: boolean) {
  const a = audio();
  index = i;
  error = null;
  const t = queue[i];
  if (!t) return;
  a.src = t.src;
  a.playbackRate = rate;
  a.volume = volume;
  lastT = -1;
  setMetadata(t);
  push();
  if (autoplay) void playEl();
}

async function playEl() {
  try {
    loading = true;
    push();
    await audio().play();
  } catch (e: any) {
    loading = false;
    // iPhone chặn phát khi chưa chạm: báo để giao diện hiện nút "Chạm để nghe".
    error = e?.name === 'NotAllowedError' ? 'Chạm nút phát để nghe' : `Không phát được: ${e?.message ?? e}`;
    push();
  }
}

/** Đặt danh sách phát và (mặc định) phát luôn. Gọi từ một lần chạm của người dùng. */
export function setQueue(tracks: Track[], start = 0, autoplay = true) {
  queue = [...tracks];
  order = order ? shuffleOrder(queue.length, start) : null;
  load(start, autoplay);
}

export function play() {
  if (index < 0 && queue.length) return load(0, true);
  void playEl();
}
export function pause() { el?.pause(); }
export function toggle() { el && !el.paused ? pause() : play(); }
export function stop() { if (el) { el.pause(); el.currentTime = 0; } push(); }

export function next() {
  const n = nextIndex({ length: queue.length, index, repeat, order }, false);
  if (n >= 0) load(n, true);
}
export function prev() {
  // Đang giữa bài thì quay về đầu bài trước, như mọi trình nghe nhạc.
  if (el && el.currentTime > 3) { el.currentTime = 0; return; }
  const p = prevIndex({ length: queue.length, index, repeat, order });
  if (p >= 0) load(p, true);
}
export function playAt(i: number) { if (queue[i]) load(i, true); }
export function seek(sec: number) { if (el) el.currentTime = Math.max(0, sec); }
export function setRepeat(r: Repeat) { repeat = r; push(); }
export function setShuffle(v: boolean) { order = v ? shuffleOrder(queue.length, index) : null; push(); }
export function setVolume(v: number) { volume = Math.min(1, Math.max(0, v)); if (el) el.volume = volume; push(); }
/** Tốc độ đọc 0,75–1,25 (nghe chậm cho bé nhỏ). */
export function setRate(r: number) { rate = Math.min(1.25, Math.max(0.75, r)); if (el) el.playbackRate = rate; push(); }

/**
 * Phát một đoạn ngắn (đọc một từ, lời đề bài) mà không mất danh sách phát:
 * nhạc đang phát được vặn nhỏ rồi trả lại khi đọc xong.
 */
/** Tiến độ clip đang phát (giây) — dùng để tô sáng từng dòng chant. */
export function clipProgress(): { t: number; d: number } {
  const c = clipEl;
  return c && isFinite(c.duration) ? { t: c.currentTime, d: c.duration } : { t: 0, d: 0 };
}

export function playClip(src: string, rate = 1): Promise<void> {
  clipEl ??= new Audio();
  const c = clipEl;
  c.pause();
  c.src = src;
  c.playbackRate = rate;
  const ducked = el && !el.paused;
  if (ducked) el!.volume = volume * 0.25;
  clipDone?.();
  return new Promise<void>((resolve) => {
    const done = () => {
      if (clipDone === done) clipDone = null;
      c.removeEventListener('ended', done);
      c.removeEventListener('error', done);
      if (ducked && el) el.volume = volume;
      resolve();
    };
    clipDone = done;
    c.addEventListener('ended', done);
    c.addEventListener('error', done);
    c.play().catch(done);
  });
}

let clipDone: (() => void) | null = null;
/** Ngắt đoạn đọc ngắn đang phát (rời màn hình, thoát bước). */
export function stopClip() {
  if (clipEl && !clipEl.paused) clipEl.pause();
  clipDone?.();
}
/** Ngắt mọi tiếng: đoạn đọc ngắn + danh sách nghe. Gọi khi chuyển màn hình trong app. */
export function stopAll() {
  stopClip();
  if (el && !el.paused) el.pause();
  push();
}

// --- Tiếng động (đúng, sai, sao, chạm) ---
const sfxSrc: Record<string, string> = {};
const sfxPool: Record<string, HTMLAudioElement[]> = {};
let sfxOn = true;

/** Khai báo tiếng động: registerSfx({ dung: '.../sfx-dung.mp3' }). */
export function registerSfx(map: Record<string, string>) {
  Object.assign(sfxSrc, map);
  for (const [k, src] of Object.entries(map)) {
    const a = new Audio(src);
    a.preload = 'auto';
    sfxPool[k] = [a];
  }
}
export function setSfxEnabled(v: boolean) { sfxOn = v; }
export const sfxEnabled = () => sfxOn;
/** Phát tiếng động; chạm nhanh nhiều lần vẫn kêu đủ. */
export function sfx(name: string) {
  if (!sfxOn || !sfxSrc[name]) return;
  const pool = (sfxPool[name] ??= []);
  let a = pool.find((x) => x.paused || x.ended);
  if (!a && pool.length < 4) pool.push((a = new Audio(sfxSrc[name])));
  if (!a) return;
  a.currentTime = 0;
  a.volume = volume;
  a.play().catch(() => {});
}

// --- Màn hình khóa ---
function setMetadata(t: Track) {
  const ms = (navigator as any).mediaSession as MediaSession | undefined;
  if (!ms || typeof MediaMetadata === 'undefined') return;
  ms.metadata = new MediaMetadata({
    title: t.title,
    artist: t.artist ?? 'VietKids English',
    album: 'VietKids English',
    artwork: t.artwork ? [{ src: t.artwork, sizes: '512x512' }] : [],
  });
  const h: [MediaSessionAction, MediaSessionActionHandler][] = [
    ['play', () => play()],
    ['pause', () => pause()],
    ['previoustrack', () => prev()],
    ['nexttrack', () => next()],
    ['seekto', (d) => d.seekTime != null && seek(d.seekTime)],
    ['seekbackward', () => seek((el?.currentTime ?? 0) - 10)],
    ['seekforward', () => seek((el?.currentTime ?? 0) + 10)],
  ];
  for (const [a, fn] of h) {
    try { ms.setActionHandler(a, fn); } catch { /* máy không hỗ trợ nút này */ }
  }
}

function updatePosition() {
  const ms = (navigator as any).mediaSession as MediaSession | undefined;
  if (!ms?.setPositionState || !el || !isFinite(el.duration) || !el.duration) return;
  try {
    ms.setPositionState({ duration: el.duration, position: Math.min(el.currentTime, el.duration), playbackRate: el.playbackRate });
  } catch {}
}

// Dữ liệu bị thay toàn bộ (khôi phục / xóa sạch) thì dừng phát.
on('data:replaced', () => stop());
