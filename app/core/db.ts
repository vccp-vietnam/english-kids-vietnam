/**
 * Lưu dữ liệu gia đình trên máy (IndexedDB) — nơi DUY NHẤT chạm vào IndexedDB.
 * Bản chính dùng kho "vietkids", bản thử /beta/ dùng "vietkids-beta" để không lẫn.
 */
import { openDB, type IDBPDatabase } from 'idb';
import { MIGRATIONS, ROW, STORES, type Migration, type StoreName } from './migrate';
import { emit } from './events';

export { ROW, STORES, type StoreName };

let db: IDBPDatabase<unknown> | null = null;
let dbName = '';

/** Tên kho theo bản đang chạy. */
export function defaultDbName(base: string = import.meta.env?.BASE_URL ?? '/'): string {
  return /\/beta\/?$/.test(base) ? 'vietkids-beta' : 'vietkids';
}

export interface OpenResult {
  name: string;
  version: number;
  /** Phiên bản dữ liệu trước khi mở (0 = máy mới). */
  from: number;
  /** Các bước chuyển đổi vừa chạy. */
  ran: string[];
}

/** Mở kho dữ liệu và chạy các bước chuyển đổi còn thiếu. */
export async function openDb(name = defaultDbName(), migrations: Migration[] = MIGRATIONS): Promise<OpenResult> {
  if (db) db.close();
  const ran: string[] = [];
  let from = -1;
  db = await openDB(name, migrations.length, {
    async upgrade(d, oldVersion, newVersion, tx) {
      from = oldVersion;
      for (let v = oldVersion; v < (newVersion ?? migrations.length); v++) {
        await migrations[v].run(d, tx as any);
        ran.push(migrations[v].title);
      }
    },
    blocking() {
      // Tab khác cần nâng cấp: đóng để không chặn.
      db?.close();
      db = null;
    },
  });
  dbName = name;
  if (from < 0) from = db.version;
  return { name, version: db.version, from, ran };
}

function need(): IDBPDatabase<unknown> {
  if (!db) throw new Error('Chưa mở kho dữ liệu: gọi initCore() trước');
  return db;
}

export const currentDbName = () => dbName;
export const dataVersion = () => need().version;

/** Đọc một dòng. Kho một dòng (meta, parent, settings) không cần khóa. */
export async function get<T = any>(store: StoreName, key: IDBValidKey = ROW): Promise<T | undefined> {
  return need().get(store, key);
}

/** Ghi một dòng. Kho một dòng tự dùng khóa cố định. */
export async function put<T = any>(store: StoreName, value: T): Promise<void> {
  const def = STORES[store];
  if ('single' in def) await need().put(store, value, ROW);
  else await need().put(store, value);
}

export async function del(store: StoreName, key: IDBValidKey = ROW): Promise<void> {
  await need().delete(store, key);
}

export async function all<T = any>(store: StoreName): Promise<T[]> {
  return need().getAll(store);
}

/** Mọi dòng của một con trong kho progress / vocab / dailyLog. */
export async function byChild<T = any>(store: 'progress' | 'vocab' | 'dailyLog', childId: string): Promise<T[]> {
  return need().getAll(store, IDBKeyRange.bound([childId], [childId, []]));
}

/** Xóa mọi dữ liệu của một con (khi phụ huynh xóa hồ sơ). */
export async function deleteChild(childId: string): Promise<void> {
  const d = need();
  const tx = d.transaction(['children', 'rewards', 'progress', 'vocab', 'dailyLog'], 'readwrite');
  await Promise.all([
    tx.objectStore('children').delete(childId),
    tx.objectStore('rewards').delete(childId),
    ...(['progress', 'vocab', 'dailyLog'] as const).map((s) =>
      tx.objectStore(s).delete(IDBKeyRange.bound([childId], [childId, []])),
    ),
  ]);
  await tx.done;
}

export interface Dump {
  app: 'vietkids';
  dataVersion: number;
  exportedAt: string;
  stores: Record<string, unknown[]>;
}

/** Lấy toàn bộ dữ liệu (để M13 làm mã sao lưu). */
export async function dumpAll(): Promise<Dump> {
  const d = need();
  const names = Object.keys(STORES) as StoreName[];
  const tx = d.transaction(names, 'readonly');
  const stores: Record<string, unknown[]> = {};
  for (const n of names) {
    const s = tx.objectStore(n);
    if ('single' in STORES[n]) {
      const v = await s.get(ROW);
      stores[n] = v === undefined ? [] : [v];
    } else stores[n] = await s.getAll();
  }
  await tx.done;
  return { app: 'vietkids', dataVersion: d.version, exportedAt: new Date().toISOString(), stores };
}

/** Thay toàn bộ dữ liệu bằng bản sao lưu, trong MỘT giao dịch: lỗi thì không mất gì. */
export async function restoreAll(dump: Dump, reason: 'restore' | 'sync' = 'restore'): Promise<void> {
  if (dump?.app !== 'vietkids' || typeof dump.stores !== 'object') throw new Error('Mã sao lưu không hợp lệ');
  const d = need();
  if (dump.dataVersion > d.version) throw new Error('Mã sao lưu từ bản app mới hơn, hãy cập nhật app trước');
  const names = Object.keys(STORES) as StoreName[];
  const tx = d.transaction(names, 'readwrite');
  const done = tx.done;
  done.catch(() => {}); // lỗi được ném lại ở dưới
  try {
    for (const n of names) {
      const s = tx.objectStore(n);
      await s.clear();
      for (const v of dump.stores[n] ?? []) {
        if ('single' in STORES[n]) await s.put(v, ROW);
        else await s.put(v);
      }
    }
    await done;
  } catch (e) {
    try { tx.abort(); } catch {}
    throw e;
  }
  emit('data:replaced', { reason });
}

/** Xóa sạch dữ liệu gia đình (giữ cấu trúc kho). */
export async function clearAll(): Promise<void> {
  const d = need();
  const names = Object.keys(STORES) as StoreName[];
  const tx = d.transaction(names, 'readwrite');
  await Promise.all(names.map((n) => tx.objectStore(n).clear()));
  await tx.done;
  emit('data:replaced', { reason: 'reset' });
}

/** Xin trình duyệt giữ dữ liệu lâu dài (Safari hay tự xóa nếu không xin). */
export async function requestPersist(timeoutMs = 1500): Promise<boolean> {
  // Firefox có thể hỏi người dùng và chờ rất lâu: không để app đứng chờ.
  const ask = (async () => {
    try {
      if (await navigator.storage?.persisted?.()) return true;
      return (await navigator.storage?.persist?.()) ?? false;
    } catch {
      return false;
    }
  })();
  return Promise.race([ask, new Promise<boolean>((r) => setTimeout(() => r(false), timeoutMs))]);
}

export async function closeDb(): Promise<void> {
  db?.close();
  db = null;
}
