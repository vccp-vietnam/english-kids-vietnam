/**
 * Logic PIN + khôi phục 3 lớp (M5). Không giao diện, thử tự động được.
 * Mọi bí mật đều băm PBKDF2-SHA256 có muối; không lưu PIN, câu trả lời hay mã khôi phục gốc.
 */
import { db, emit } from '../../core';

export const ITER = 150_000;
export const LOCK_STEPS_MS = [30_000, 120_000, 300_000];
export const FAILS_PER_LOCK = 5;
export const RESET_WAIT_MS = 15 * 60_000;
const RC_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // bỏ 0/O, 1/I/L

export interface Secret { salt: string; hash: string; iter: number }
export interface ParentRow {
  pin: Secret;
  pinLength: number;
  question: { text: string } & Secret;
  recovery: Secret;
  fails: number;
  lockLevel: number;
  lockUntil: number;
  resetStartedAt: number | null;
  createdAt: string;
  updatedAt: string;
}

/** Đồng hồ (đổi được khi thử tự động). */
export let now = () => Date.now();
export function _setClock(fn: () => number) { now = fn; }

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function hashSecret(secret: string, salt?: string, iter = ITER): Promise<Secret> {
  const s = salt ? unb64(salt) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: s, iterations: iter }, key, 256);
  return { salt: b64(s), hash: b64(new Uint8Array(bits)), iter };
}

export async function checkSecret(secret: string, s: Secret): Promise<boolean> {
  const h = await hashSecret(secret, s.salt, s.iter);
  // so sánh đủ độ dài để không lộ thời gian
  let diff = h.hash.length ^ s.hash.length;
  for (let i = 0; i < Math.max(h.hash.length, s.hash.length); i++) diff |= (h.hash.charCodeAt(i) || 0) ^ (s.hash.charCodeAt(i) || 0);
  return diff === 0;
}

export const isValidPin = (p: string) => /^\d{4,6}$/.test(p);

/** "Hà Nội " → "hanoi": bỏ dấu, chữ thường, bỏ khoảng trắng và dấu câu. */
export function normalizeAnswer(a: string): string {
  return a.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function makeRecoveryCode(): string {
  const r = crypto.getRandomValues(new Uint8Array(8));
  const c = [...r].map((x) => RC_ALPHABET[x % RC_ALPHABET.length]).join('');
  return `${c.slice(0, 4)}-${c.slice(4)}`;
}
export const normalizeCode = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/O/g, '0');

export const SECURITY_QUESTIONS = [
  'Tên trường tiểu học của bố/mẹ?',
  'Tên con vật nuôi đầu tiên của gia đình?',
  'Món ăn bố/mẹ thích nhất hồi nhỏ?',
  'Tên phố/làng nơi bố/mẹ lớn lên?',
  'Biệt danh hồi nhỏ của bố/mẹ?',
];

export async function getParent(): Promise<ParentRow | undefined> {
  return db.get<ParentRow>('parent');
}
export async function isSetUp(): Promise<boolean> {
  return !!(await getParent())?.pin;
}

async function save(row: ParentRow) {
  row.updatedAt = new Date(now()).toISOString();
  await db.put('parent', row);
}

/** Thiết lập lần đầu. Trả về mã khôi phục để hiện cho phụ huynh chép (chỉ hiện một lần). */
export async function setupParent(opts: { pin: string; question: string; answer: string }): Promise<string> {
  if (!isValidPin(opts.pin)) throw new Error('PIN phải có 4 đến 6 chữ số');
  if (!normalizeAnswer(opts.answer)) throw new Error('Câu trả lời không được để trống');
  const code = makeRecoveryCode();
  const t = new Date(now()).toISOString();
  await save({
    pin: await hashSecret(opts.pin),
    pinLength: opts.pin.length,
    question: { text: opts.question, ...(await hashSecret(normalizeAnswer(opts.answer))) },
    recovery: await hashSecret(normalizeCode(code)),
    fails: 0, lockLevel: 0, lockUntil: 0, resetStartedAt: null, createdAt: t, updatedAt: t,
  });
  emit('parent:changed', { what: 'setup' });
  return code;
}

export interface LockState { locked: boolean; until: number; remainingMs: number; fails: number }
export async function lockState(): Promise<LockState> {
  const p = await getParent();
  const until = p?.lockUntil ?? 0;
  const remainingMs = Math.max(0, until - now());
  return { locked: remainingMs > 0, until, remainingMs, fails: p?.fails ?? 0 };
}

export type VerifyResult = { ok: true } | { ok: false; locked: boolean; remainingMs: number; triesLeft: number };

/** Kiểm tra PIN. Sai 5 lần thì khóa tạm 30 giây → 2 phút → 5 phút (không bao giờ vĩnh viễn). */
export async function verifyPin(pin: string): Promise<VerifyResult> {
  const p = await getParent();
  if (!p) throw new Error('Chưa thiết lập PIN');
  if (p.lockUntil > now()) return { ok: false, locked: true, remainingMs: p.lockUntil - now(), triesLeft: 0 };
  if (await checkSecret(pin, p.pin)) {
    p.fails = 0; p.lockLevel = 0; p.lockUntil = 0; p.resetStartedAt = null;
    await save(p);
    return { ok: true };
  }
  p.fails++;
  if (p.fails >= FAILS_PER_LOCK) {
    p.lockUntil = now() + LOCK_STEPS_MS[Math.min(p.lockLevel, LOCK_STEPS_MS.length - 1)];
    p.lockLevel++;
    p.fails = 0;
    await save(p);
    return { ok: false, locked: true, remainingMs: p.lockUntil - now(), triesLeft: 0 };
  }
  await save(p);
  return { ok: false, locked: false, remainingMs: 0, triesLeft: FAILS_PER_LOCK - p.fails };
}

async function setNewPin(p: ParentRow, newPin: string, what: string) {
  if (!isValidPin(newPin)) throw new Error('PIN phải có 4 đến 6 chữ số');
  p.pin = await hashSecret(newPin);
  p.pinLength = newPin.length;
  p.fails = 0; p.lockLevel = 0; p.lockUntil = 0; p.resetStartedAt = null;
  await save(p);
  emit('parent:changed', { what });
}

export async function changePin(oldPin: string, newPin: string): Promise<boolean> {
  const p = await getParent();
  if (!p || !(await checkSecret(oldPin, p.pin))) return false;
  await setNewPin(p, newPin, 'pin');
  return true;
}

export async function changeQuestion(pin: string, question: string, answer: string): Promise<boolean> {
  const p = await getParent();
  if (!p || !(await checkSecret(pin, p.pin)) || !normalizeAnswer(answer)) return false;
  p.question = { text: question, ...(await hashSecret(normalizeAnswer(answer))) };
  await save(p);
  emit('parent:changed', { what: 'question' });
  return true;
}

/** Tạo mã khôi phục mới (mã cũ hết hiệu lực). */
export async function regenerateRecovery(pin: string): Promise<string | null> {
  const p = await getParent();
  if (!p || !(await checkSecret(pin, p.pin))) return null;
  const code = makeRecoveryCode();
  p.recovery = await hashSecret(normalizeCode(code));
  await save(p);
  emit('parent:changed', { what: 'recovery' });
  return code;
}

/** Lớp 1: trả lời câu hỏi bảo mật → đặt PIN mới. */
export async function recoverWithAnswer(answer: string, newPin: string): Promise<boolean> {
  const p = await getParent();
  if (!p || !(await checkSecret(normalizeAnswer(answer), p.question))) return false;
  await setNewPin(p, newPin, 'recover-answer');
  return true;
}

/** Lớp 2: mã khôi phục 8 ký tự → đặt PIN mới. */
export async function recoverWithCode(code: string, newPin: string): Promise<boolean> {
  const p = await getParent();
  if (!p || !(await checkSecret(normalizeCode(code), p.recovery))) return false;
  await setNewPin(p, newPin, 'recover-code');
  return true;
}

// --- Lớp 3: thử thách người lớn + chờ 15 phút ---
const ONES = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
/** 427 → "bốn trăm hai mươi bảy" (đúng cách đọc: mốt, lăm, tư, linh, mười). */
export function vietNumber(n: number): string {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10;
  const out: string[] = [];
  if (h) out.push(ONES[h], 'trăm');
  if (t === 0 && u && h) out.push('linh', ONES[u]);
  else if (t === 1) out.push('mười', ...(u ? [u === 5 ? 'lăm' : ONES[u]] : []));
  else if (t > 1) out.push(ONES[t], 'mươi', ...(u ? [u === 1 ? 'mốt' : u === 5 ? 'lăm' : u === 4 ? 'tư' : ONES[u]] : []));
  else if (!h) out.push(ONES[u]);
  return out.join(' ');
}
export function makeChallenge(rnd = Math.random): { n: number; words: string } {
  const n = 101 + Math.floor(rnd() * 898);
  return { n, words: vietNumber(n) };
}

/** Bắt đầu đếm ngược 15 phút (sau khi qua thử thách). Giờ bắt đầu lưu trong máy, đóng app vẫn tính. */
export async function startReset(): Promise<number> {
  const p = await getParent();
  if (!p) throw new Error('Chưa thiết lập');
  if (!p.resetStartedAt) { p.resetStartedAt = now(); await save(p); }
  return p.resetStartedAt + RESET_WAIT_MS;
}
export async function resetState(): Promise<{ started: boolean; readyAt: number; ready: boolean }> {
  const p = await getParent();
  const s = p?.resetStartedAt ?? null;
  return { started: s != null, readyAt: s ? s + RESET_WAIT_MS : 0, ready: s != null && now() >= s + RESET_WAIT_MS };
}
export async function cancelReset(): Promise<void> {
  const p = await getParent();
  if (p?.resetStartedAt) { p.resetStartedAt = null; await save(p); }
}
/** Hết 15 phút: đặt PIN mới. Tiến độ của con giữ nguyên. */
export async function completeReset(newPin: string): Promise<boolean> {
  const p = await getParent();
  if (!p?.resetStartedAt || now() < p.resetStartedAt + RESET_WAIT_MS) return false;
  await setNewPin(p, newPin, 'recover-wait');
  return true;
}

declare module '../../core/events' {
  interface CoreEvents {
    /** M5: PIN / câu hỏi / mã khôi phục vừa đổi. */
    'parent:changed': { what: string };
  }
}
