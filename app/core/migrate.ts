/**
 * Các bước chuyển đổi dữ liệu khi nâng cấp (M1).
 * Quy tắc: số phiên bản dữ liệu = số bước trong MIGRATIONS.
 * Muốn đổi cách lưu: THÊM một bước mới ở cuối, không sửa bước cũ, không xóa dữ liệu.
 */
import type { IDBPDatabase, IDBPTransaction } from 'idb';

export type Tx = IDBPTransaction<unknown, string[], 'versionchange'>;
export interface Migration {
  /** Mô tả ngắn bằng tiếng Việt, hiện ở trang thử và nhật ký. */
  title: string;
  run: (db: IDBPDatabase<unknown>, tx: Tx) => void | Promise<void>;
}

/** Kho một dòng: lưu với khóa cố định ROW. */
export const ROW = 'main';

export const STORES = {
  meta: { single: true },
  parent: { single: true },
  settings: { single: true },
  children: { keyPath: 'id' },
  progress: { keyPath: ['childId', 'lessonId'], byChild: true },
  vocab: { keyPath: ['childId', 'wordId'], byChild: true },
  rewards: { keyPath: 'childId' },
  dailyLog: { keyPath: ['childId', 'date'], byChild: true },
} as const;
export type StoreName = keyof typeof STORES;

export const MIGRATIONS: Migration[] = [
  {
    title: 'v1: tạo 8 kho dữ liệu gia đình',
    run(db) {
      for (const [name, def] of Object.entries(STORES)) {
        if (db.objectStoreNames.contains(name)) continue;
        if ('single' in def) db.createObjectStore(name);
        else db.createObjectStore(name, { keyPath: def.keyPath as string | string[] });
      }
    },
  },
];
