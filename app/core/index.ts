/**
 * Lõi VietKids English (M1) — danh sách hàm cố định mà mọi module được dùng.
 * Xem app/core/MODULE.md. Module KHÔNG import thẳng các file khác trong core/.
 */
import { openDb, get, put, defaultDbName, requestPersist, type OpenResult } from './db';
import { loadSettings } from './settings';
import { setBetaMode } from './flags';
import { startRouter } from './router';
import { APP_VERSION, CORE_VERSION } from './version';

export * as db from './db';
export { on, once, onAny, emit, type CoreEvents, type EventName } from './events';
export { loadSettings, getSettings, getSetting, updateSettings, DEFAULT_SETTINGS, type Settings } from './settings';
export { isOn, setFlag, listFlags, FLAGS, type FlagName } from './flags';
export { addRoute, navigate, back, current, currentPath, match, onRoute, listRoutes, type Match } from './router';
export { APP_VERSION, CORE_VERSION };

export interface Meta {
  appVersion: string;
  dataVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface CoreInfo extends OpenResult {
  beta: boolean;
  meta: Meta;
  persisted: boolean;
}

let info: CoreInfo | null = null;

/**
 * Khởi động Lõi: mở kho, chạy chuyển đổi dữ liệu, nạp cài đặt, ghi meta, bật điều hướng.
 * Gọi một lần khi mở app (hoặc trang thử).
 */
export async function initCore(opts: { dbName?: string; router?: boolean; base?: string } = {}): Promise<CoreInfo> {
  const base = opts.base ?? import.meta.env?.BASE_URL ?? '/';
  const beta = /\/beta\/?$/.test(base);
  setBetaMode(beta);
  const opened = await openDb(opts.dbName ?? defaultDbName(base));
  await loadSettings();
  const now = new Date().toISOString();
  const old = await get<Meta>('meta');
  const meta: Meta = {
    appVersion: APP_VERSION,
    dataVersion: opened.version,
    createdAt: old?.createdAt ?? now,
    updatedAt: old && old.appVersion === APP_VERSION && old.dataVersion === opened.version ? old.updatedAt : now,
  };
  if (JSON.stringify(old) !== JSON.stringify(meta)) await put('meta', meta);
  const persisted = await requestPersist();
  if (opts.router !== false) startRouter();
  info = { ...opened, beta, meta, persisted };
  return info;
}

export function coreInfo(): CoreInfo | null {
  return info;
}
