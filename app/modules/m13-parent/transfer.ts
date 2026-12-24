/**
 * Chuyển dữ liệu gia đình sang máy khác không qua máy chủ (M13):
 * toàn bộ dữ liệu → nén → mã hóa AES-GCM bằng "mã ghép" 6 số → chia thành nhiều khung QR chạy lần lượt.
 * Máy mới quét đủ các khung (thứ tự nào cũng được), nhập mã ghép, rồi thay dữ liệu.
 * Cùng gói đó cũng xuất được thành "mã sao lưu dạng chữ" để gửi qua Zalo/email khi máy mới không có camera.
 */
import { db } from '../../core';

const enc = new TextEncoder();
const dec = new TextDecoder();
export const PREFIX = 'VK1';
export const CHUNK = 600;

export function b64url(b: Uint8Array): string {
  let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unb64url(s: string): Uint8Array {
  const t = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(t, (c) => c.charCodeAt(0));
}

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([data as BlobPart]).stream().pipeThrough(stream as any));
  return new Uint8Array(await out.arrayBuffer());
}
const canZip = () => typeof CompressionStream !== 'undefined';

async function keyFrom(code: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: 100_000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export const makePairCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');

/** Gói dữ liệu: [phiên bản 1][cờ nén][muối 16][iv 12][dữ liệu mã hóa] → chuỗi base64url. */
export async function seal(obj: unknown, code: string): Promise<string> {
  let raw: Uint8Array = enc.encode(JSON.stringify(obj));
  const zip = canZip();
  if (zip) raw = await pipe(raw, new CompressionStream('deflate-raw'));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(code, salt), raw as BufferSource));
  const out = new Uint8Array(2 + 16 + 12 + ct.length);
  out.set([1, zip ? 1 : 0]); out.set(salt, 2); out.set(iv, 18); out.set(ct, 30);
  return b64url(out);
}
export async function open<T = unknown>(packed: string, code: string): Promise<T> {
  let b: Uint8Array;
  // Bố mẹ hay dán cả tin nhắn: bỏ dòng tiêu đề "Mã sao lưu … :" đứng trước mã.
  try { b = unb64url(packed.replace(/^[^]*:/, '').replace(/\s+/g, '')); } catch { throw new Error('Mã sao lưu không đúng định dạng.'); }
  if (b[0] !== 1 || b.length < 31) throw new Error('Mã sao lưu không đúng định dạng.');
  let raw: Uint8Array;
  try { raw = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(18, 30) as BufferSource }, await keyFrom(code, b.subarray(2, 18)), b.subarray(30) as BufferSource)); }
  catch { throw new Error('Mã ghép không đúng. Kiểm tra lại 6 số trên máy cũ.'); }
  if (b[1] === 1) {
    if (!canZip()) throw new Error('Trình duyệt này quá cũ, hãy cập nhật hoặc dùng Chrome/Safari mới.');
    raw = await pipe(raw, new DecompressionStream('deflate-raw'));
  }
  return JSON.parse(dec.decode(raw));
}

/** Chia gói thành các khung QR: "VK1:<mã phiên>:<số thứ tự>/<tổng>:<dữ liệu>". */
export function toFrames(packed: string, size = CHUNK): string[] {
  const id = Math.random().toString(36).slice(2, 6);
  const n = Math.max(1, Math.ceil(packed.length / size));
  return Array.from({ length: n }, (_, i) => `${PREFIX}:${id}:${i + 1}/${n}:${packed.slice(i * size, (i + 1) * size)}`);
}

/** Gom khung QR bên máy nhận. */
export class Collector {
  id = ''; total = 0; parts = new Map<number, string>();
  /** Trả về true nếu là khung mới. Đổi phiên (máy cũ tạo mã mới) thì làm lại từ đầu. */
  add(text: string): boolean {
    const m = /^VK1:([a-z0-9]+):(\d+)\/(\d+):(.*)$/s.exec(text.trim());
    if (!m) return false;
    const [, id, i, n, data] = m;
    if (id !== this.id) { this.id = id; this.total = Number(n); this.parts.clear(); }
    if (this.parts.has(Number(i))) return false;
    this.parts.set(Number(i), data);
    return true;
  }
  get count() { return this.parts.size; }
  get done() { return this.total > 0 && this.parts.size === this.total; }
  /** Các khung còn thiếu (để hiện cho bố mẹ). */
  missing() { return Array.from({ length: this.total }, (_, i) => i + 1).filter((i) => !this.parts.has(i)); }
  join() { return Array.from({ length: this.total }, (_, i) => this.parts.get(i + 1) ?? '').join(''); }
}

/** Máy cũ: đóng gói toàn bộ dữ liệu gia đình. */
export async function exportFamily(code: string): Promise<{ packed: string; frames: string[]; bytes: number }> {
  const packed = await seal(await db.dumpAll(), code);
  return { packed, frames: toFrames(packed), bytes: packed.length };
}
/** Máy mới: mở gói và thay toàn bộ dữ liệu. Trả số hồ sơ con nhận được. */
export async function importFamily(packed: string, code: string): Promise<number> {
  const dump = await open<db.Dump>(packed, code);
  await db.restoreAll(dump);
  return (dump.stores?.children ?? []).length;
}
