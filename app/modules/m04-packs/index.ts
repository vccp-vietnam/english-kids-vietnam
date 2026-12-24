/**
 * M4 · Gói nội dung — đọc danh sách gói và manifest, đọc file trong gói,
 * "Tải trước" cả gói vào bộ nhớ đệm để học không mạng, xóa gói, xem dung lượng.
 * Trạng thái gói đã tải nằm ngay trong Cache Storage (không cần kho IndexedDB mới).
 */
import { emit, isOn } from '../../core';
import { britishLesson } from './spelling';

export const M04_VERSION = 'm04-v0.1';

export interface PackFile { path: string; bytes: number; sha: string }
export interface PackInfo {
  id: string; path: string; strand: 'A' | 'B' | 'C'; level: string;
  title: string; titleVi?: string; version: string; bytes: number; files: number;
  /** Ảnh bìa (đường dẫn trong gói), do tools/pack.mjs tự chọn. */
  cover?: string;
}
export interface Manifest extends Omit<PackInfo, 'files'> { sources: string[]; files: PackFile[]; note?: string }
export interface Installed { id: string; version: string; bytes: number; at: string }

const base = (import.meta.env?.BASE_URL as string) ?? '/';
const beta = /\/beta\/?$/.test(base);
/** Tên bộ nhớ đệm gói, khác nhau giữa bản chính và bản thử. Service worker dùng cùng tên. */
export const PACK_CACHE = beta ? 'vk-beta-packs-v1' : 'vk-packs-v1';
const MARK = `${base}__installed__/`;

export const contentUrl = (p: string) => `${base}content/${p}`;
/** Đường dẫn một file trong gói (dùng cho thẻ img/audio; tự lấy từ bộ nhớ đệm khi không mạng). */
export const fileUrl = (pack: { path: string }, file: string) => contentUrl(`${pack.path}/${file}`);

async function getJson<T>(url: string): Promise<T> {
  // Có bản đã lưu thì đọc bản lưu (không mạng vẫn chạy), không thì tải.
  const cached = await caches?.open(PACK_CACHE).then((c) => c.match(url)).catch(() => undefined);
  const res = cached ?? (await fetch(url, { cache: 'no-cache' }));
  if (!res.ok) throw new Error(`Không tải được ${url} (${res.status})`);
  return res.json();
}

let indexCache: PackInfo[] | null = null;
/** Danh sách gói có trên máy chủ (cần mạng lần đầu). */
export async function listPacks(fresh = false): Promise<PackInfo[]> {
  if (indexCache && !fresh) return indexCache;
  let packs: PackInfo[];
  try {
    const res = await fetch(contentUrl('index.json'), { cache: 'no-cache' });
    if (!res.ok) throw new Error(String(res.status));
    packs = indexCache = (await res.json()).packs;
  } catch {
    // Không mạng: chỉ còn các gói đã tải. Không nhớ danh sách này, để có mạng lại thì tải được ngay.
    const inst = await listInstalled();
    const out: PackInfo[] = [];
    for (const i of inst) {
      const m = await loadManifestById(i.id).catch(() => null);
      // Ảnh bìa chọn như tools/pack.mjs.
      if (m) out.push({ ...m, files: m.files.length, cover: ['img/t.webp', 'img/p01.webp'].find((c) => m.files.some((f) => f.path === c)) });
    }
    return out;
  }
  return packs;
}

const manifests = new Map<string, Manifest>();
export async function loadManifest(pack: { id: string; path: string }): Promise<Manifest> {
  if (manifests.has(pack.id)) return manifests.get(pack.id)!;
  const m = await getJson<Manifest>(contentUrl(`${pack.path}/manifest.json`));
  manifests.set(pack.id, m);
  return m;
}
async function loadManifestById(id: string): Promise<Manifest | null> {
  const mark = await readMark(id);
  return mark ? loadManifest({ id, path: mark.path }) : null;
}

/** Đọc một file JSON trong gói, ví dụ readJson(pack, 'words.json'). */
export async function readJson<T = unknown>(pack: { path: string }, file: string): Promise<T> {
  const data = await getJson<T>(fileUrl(pack, file));
  // Truyện giữ nguyên chữ; bài học viết theo sách (cờ britSpell).
  return file !== 'story.json' && isOn('britSpell') ? britishLesson(data) : data;
}

async function readMark(id: string): Promise<(Installed & { path: string }) | null> {
  const c = await caches.open(PACK_CACHE);
  const r = await c.match(MARK + id);
  return r ? r.json() : null;
}

/** Các gói đã tải về máy. */
export async function listInstalled(): Promise<Installed[]> {
  if (typeof caches === 'undefined') return [];
  const c = await caches.open(PACK_CACHE);
  const keys = await c.keys();
  const out: Installed[] = [];
  for (const k of keys) if (new URL(k.url).pathname.startsWith(MARK)) out.push(await (await c.match(k))!.json());
  return out;
}

export type PackStatus = 'none' | 'ready' | 'update';
export async function status(pack: PackInfo): Promise<PackStatus> {
  const m = await readMark(pack.id).catch(() => null);
  if (!m) return 'none';
  return m.version === pack.version ? 'ready' : 'update';
}

/**
 * Tải cả gói về máy. File nào đã có đúng mã thì bỏ qua, nên đứt mạng giữa chừng lần sau tải tiếp,
 * gói đổi nội dung thì chỉ tải file đổi. Tải đủ hết mới đánh dấu "đã tải".
 */
export async function download(pack: PackInfo, onProgress?: (done: number, total: number) => void, signal?: AbortSignal): Promise<void> {
  if (typeof caches === 'undefined') throw new Error('Trình duyệt này không lưu được để học không mạng');
  const c = await caches.open(PACK_CACHE);
  // ?dl: service worker cho đi thẳng ra mạng, không trả bản đã lưu.
  const net = (url: string) => fetch(url + '?dl', { cache: 'no-cache', signal });
  const murl = contentUrl(`${pack.path}/manifest.json`);
  const mres = await net(murl);
  if (!mres.ok) throw new Error('Không tải được danh sách file của gói');
  const manifest: Manifest = await mres.clone().json();
  const total = manifest.bytes;
  let done = 0, changed = 0;
  onProgress?.(0, total);
  // File .json tải sau cùng, để bài không trỏ tới hình, tiếng chưa có.
  const isJson = (f: PackFile) => f.path.endsWith('.json');
  const sha = async (b: Blob) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer())).slice(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join('');
  const get = async (f: PackFile) => {
    const url = fileUrl(pack, f.path); // dùng đường dẫn trong danh mục gói (bản thử có thể trỏ sang gói dùng chung của bản chính)
    const old = await c.match(url);
    // Bản đã tải trước đây chưa ghi mã: nội dung còn đúng thì giữ, khỏi tải lại tốn 3G.
    const kept = old && (old.headers.get('x-sha') ?? (await sha(await old.blob())));
    if (!kept?.startsWith(f.sha)) {
      const r = await net(url);
      if (!r.ok) throw new Error(`Thiếu file ${f.path} (${r.status})`);
      const blob = await r.blob();
      // Sai mã (máy chủ còn trả file cũ) thì không lưu, lần sau tải lại.
      if (!(await sha(blob)).startsWith(f.sha)) throw new Error(`File ${f.path} chưa đúng bản`);
      await c.put(url, new Response(blob, { headers: { 'Content-Type': r.headers.get('Content-Type') ?? '', 'x-sha': f.sha } }));
      changed++;
    }
    done += f.bytes;
    onProgress?.(done, total);
  };
  // Tải 3 file cùng lúc cho nhanh mà không nghẽn mạng 3G.
  for (const queue of [manifest.files.filter((f) => !isJson(f)), manifest.files.filter(isJson)]) {
    const worker = async () => { for (let f = queue.shift(); f; f = queue.shift()) await get(f); };
    await Promise.all([worker(), worker(), worker()]);
  }
  if (!changed && (await status(pack)) === 'ready') return;
  await c.put(murl, mres);
  const mark: Installed & { path: string } = { id: pack.id, path: pack.path, version: manifest.version, bytes: total, at: new Date().toISOString() };
  await c.put(MARK + pack.id, new Response(JSON.stringify(mark), { headers: { 'Content-Type': 'application/json' } }));
  manifests.set(pack.id, manifest);
  emit('pack:installed', { id: pack.id, version: manifest.version });
}

let wanted: string[] = [];
let running = false;
/** Âm thầm tải lần lượt các gói (bài đang mở trước). Lỗi mạng thì chờ có mạng lại rồi tải tiếp. */
export async function prefetch(ids: string[]): Promise<void> {
  wanted = [...new Set([...ids, ...wanted])];
  if (running) return;
  running = true;
  const failed: string[] = [];
  // Gói nào lỗi thì để lại, tải tiếp các gói sau.
  while (wanted.length) {
    const id = wanted[0];
    try {
      const pack = (await listPacks()).find((p) => p.id === id);
      if (!pack) throw new Error('Chưa có gói ' + id);
      await download(pack);
    } catch {
      failed.push(id);
    }
    wanted = wanted.filter((x) => x !== id); // bài mới có thể vừa chen lên đầu hàng
  }
  running = false;
  if (failed.length) addEventListener('online', () => void prefetch(failed), { once: true });
}

/** Xóa gói khỏi máy (bài vẫn học được khi có mạng). */
export async function remove(pack: { id: string; path: string }): Promise<void> {
  const c = await caches.open(PACK_CACHE);
  const prefix = new URL(contentUrl(pack.path + '/'), location.href).pathname;
  for (const k of await c.keys()) if (new URL(k.url).pathname.startsWith(prefix)) await c.delete(k);
  await c.delete(MARK + pack.id);
  manifests.delete(pack.id);
  emit('pack:removed', { id: pack.id });
}

/** Dung lượng đang dùng / còn trống (ước tính của trình duyệt). */
export async function storage(): Promise<{ used: number; quota: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e ? { used: e.usage ?? 0, quota: e.quota ?? 0 } : null;
  } catch { return null; }
}

/**
 * Trusted Types (A3): trang chỉ cho nạp đúng một file mã từ địa chỉ do app tự tạo: sw.js của chính app.
 * Chính sách 'vk-sw' là chính sách duy nhất CSP cho phép; mọi địa chỉ khác bị từ chối.
 */
type TT = { createPolicy(n: string, r: { createScriptURL(u: string): string }): { createScriptURL(u: string): unknown } };
let swPolicy: { createScriptURL(u: string): unknown } | null | undefined;
function swUrl(u: string): unknown {
  const tt = (globalThis as unknown as { trustedTypes?: TT }).trustedTypes;
  if (!tt) return u;
  swPolicy ??= tt.createPolicy('vk-sw', {
    createScriptURL: (x) => {
      const url = new URL(x, location.href);
      if (url.origin !== location.origin || url.pathname !== `${base}sw.js`) throw new TypeError('VietKids English: chặn nạp mã từ ' + x);
      return url.href;
    },
  });
  return swPolicy.createScriptURL(u);
}

/** Bật service worker cho phần app này (bản thử chỉ quản /beta/). */
export async function registerOffline(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) return false;
  try {
    await navigator.serviceWorker.register(swUrl(`${base}sw.js`) as unknown as string, { scope: base });
    return true;
  } catch { return false; }
}

export const fmtBytes = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

declare module '../../core/events' {
  interface CoreEvents {
    /** M4: một gói vừa tải về máy xong. */
    'pack:installed': { id: string; version: string };
    /** M4: một gói vừa bị xóa khỏi máy. */
    'pack:removed': { id: string };
  }
}
