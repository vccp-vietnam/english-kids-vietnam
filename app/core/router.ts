/**
 * Điều hướng màn hình dạng #/... (GitHub Pages không tự chuyển hướng đường dẫn).
 * Mỗi module tự khai báo đường dẫn của mình: addRoute('/math/:grade/:lesson', ...).
 */
import { emit } from './events';

export interface Match<T = unknown> {
  path: string;
  pattern: string;
  params: Record<string, string>;
  query: Record<string, string>;
  data: T;
}

interface Route<T> {
  pattern: string;
  re: RegExp;
  keys: string[];
  data: T;
  owner: string;
}

const routes: Route<any>[] = [];
const listeners = new Set<(m: Match | null) => void>();
let started = false;

function compile(pattern: string): { re: RegExp; keys: string[] } {
  const keys: string[] = [];
  const src = pattern
    .replace(/\/+$/, '')
    .split('/')
    .map((seg) => {
      if (seg === '*') { keys.push('rest'); return '(.*)'; }
      if (seg.startsWith(':')) { keys.push(seg.slice(1)); return '([^/]+)'; }
      return seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { re: new RegExp(`^${src || ''}/?$`), keys };
}

/**
 * Khai báo một màn hình. `owner` là mã module (m08, m11...) để biết ai khai báo.
 * Trùng đường dẫn đã có của module khác thì báo lỗi ngay, tránh ghép nhầm ở M14.
 */
export function addRoute<T>(pattern: string, data: T, owner = 'app'): () => void {
  const clash = routes.find((r) => r.pattern === pattern);
  if (clash) throw new Error(`Đường dẫn ${pattern} đã được ${clash.owner} khai báo`);
  const r: Route<T> = { pattern, data, owner, ...compile(pattern) };
  routes.push(r);
  // Đường dẫn cụ thể đứng trước đường dẫn có biến / *.
  routes.sort((a, b) => score(b.pattern) - score(a.pattern));
  if (started) notify();
  return () => {
    const i = routes.indexOf(r);
    if (i >= 0) routes.splice(i, 1);
  };
}

function score(p: string): number {
  return p.split('/').reduce((s, seg) => s + (seg === '*' ? 0 : seg.startsWith(':') ? 1 : 2), 0);
}

export function listRoutes(): { pattern: string; owner: string }[] {
  return routes.map(({ pattern, owner }) => ({ pattern, owner }));
}

/** Tìm màn hình cho một đường dẫn (không đổi trang). */
export function match<T = unknown>(full: string): Match<T> | null {
  const [rawPath, qs = ''] = full.split('?');
  const path = '/' + rawPath.replace(/^#?\/*/, '');
  const query = Object.fromEntries(new URLSearchParams(qs));
  for (const r of routes) {
    const m = r.re.exec(path);
    if (m) {
      const params: Record<string, string> = {};
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1] ?? '')));
      return { path, pattern: r.pattern, params, query, data: r.data };
    }
  }
  return null;
}

/** Đường dẫn hiện tại, ví dụ "/math/g1/l03". */
export function currentPath(): string {
  return '/' + (location.hash || '#/').replace(/^#\/*/, '');
}

export function current<T = unknown>(): Match<T> | null {
  return match<T>(currentPath());
}

/** Chuyển màn hình. replace = không thêm vào lịch sử (nút Back bỏ qua). */
export function navigate(path: string, replace = false): void {
  const hash = '#' + (path.startsWith('/') ? path : '/' + path);
  if (location.hash === hash) return;
  if (replace) {
    history.replaceState(history.state, '', hash);
    notify();
  } else location.hash = hash;
}

export function back(fallback = '/'): void {
  if (history.length > 1) history.back();
  else navigate(fallback, true);
}

/** Nghe khi đổi màn hình. Trả về hàm hủy. */
export function onRoute(fn: (m: Match | null) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  const m = current();
  emit('route:changed', { path: currentPath() });
  for (const fn of [...listeners]) fn(m);
}

/** Bắt đầu nghe thay đổi địa chỉ (initCore gọi). */
export function startRouter(): void {
  if (started) return;
  started = true;
  window.addEventListener('hashchange', notify);
  notify();
}

export function _resetRouter(): void {
  routes.length = 0;
  listeners.clear();
  if (started) window.removeEventListener('hashchange', notify);
  started = false;
}
