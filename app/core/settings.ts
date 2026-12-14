/** Cài đặt gia đình (M1). Một dòng trong kho settings, có giá trị mặc định. */
import { get, put } from './db';
import { emit } from './events';

export interface Settings {
  /** Phụ huynh đã đồng ý dùng micro (NĐ 13). */
  micConsent: boolean;
  /** Bảng vinh danh: tắt sẵn. */
  leaderboard: boolean;
  /** Giới hạn thời gian màn hình mỗi ngày, phút; null = tắt. */
  screenLimitMin: number | null;
  /** Chủ đề yêu thích. */
  favoriteTopics: string[];
  /** Lần sao lưu cuối (ISO), null = chưa. */
  lastBackupAt: string | null;
  /** Phiên bản app đã xem "Có gì mới". */
  whatsNewSeen: string;
  /** Cờ tính năng phụ huynh/chủ app đã bật/tắt khác mặc định. */
  flags: Record<string, boolean>;
  /** Lần sửa cuối (ISO) — để Mã gia đình biết bản nào mới hơn khi đồng bộ. */
  updatedAt: string;
}

export const DEFAULT_SETTINGS: Settings = {
  micConsent: false,
  leaderboard: false,
  screenLimitMin: null,
  favoriteTopics: [],
  lastBackupAt: null,
  whatsNewSeen: '',
  flags: {},
  updatedAt: '',
};

let cache: Settings = structuredClone(DEFAULT_SETTINGS);

/** Đọc từ kho vào bộ nhớ (initCore gọi). Thiếu khóa nào thì lấy mặc định. */
export async function loadSettings(announce = false): Promise<Settings> {
  const saved = (await get<Partial<Settings>>('settings')) ?? {};
  cache = { ...structuredClone(DEFAULT_SETTINGS), ...saved };
  if (announce) emit('settings:changed', { keys: Object.keys(cache) });
  return getSettings();
}

/** Bản sao cài đặt hiện tại (đọc tức thì, không cần chờ). */
export function getSettings(): Settings {
  return structuredClone(cache);
}

export function getSetting<K extends keyof Settings>(key: K): Settings[K] {
  return structuredClone(cache[key]);
}

/** Đổi một số cài đặt, lưu ngay và báo 'settings:changed'. */
export async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
  const keys = (Object.keys(patch) as (keyof Settings)[]).filter(
    (k) => k in DEFAULT_SETTINGS && JSON.stringify(cache[k]) !== JSON.stringify(patch[k]),
  );
  if (!keys.length) return getSettings();
  const next = { ...cache };
  for (const k of keys) (next as any)[k] = structuredClone(patch[k]);
  next.updatedAt = new Date().toISOString();
  await put('settings', next);
  cache = next;
  emit('settings:changed', { keys });
  return getSettings();
}
