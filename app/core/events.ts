/**
 * Kênh báo sự kiện của Lõi (M1).
 * Module báo việc đã làm bằng emit(); module khác nghe bằng on().
 * Module sau có thể thêm loại sự kiện bằng cách mở rộng interface CoreEvents.
 */
export interface CoreEvents {
  /** Con xong một bài (Unit, bài Toán, chủ đề Mầm non). */
  'lesson:done': { childId: string; lessonId: string; stars: number; strand: 'A' | 'B' | 'C' };
  /** Con học thêm một từ / thuật ngữ. */
  'word:learned': { childId: string; wordId: string; source: string };
  /** Con nghe thêm một số phút. */
  'listen:minutes': { childId: string; minutes: number };
  /** Cài đặt vừa đổi (chỉ các khóa đã đổi). */
  'settings:changed': { keys: string[] };
  /** Cờ tính năng vừa bật/tắt. */
  'flag:changed': { name: string; on: boolean };
  /** Màn hình vừa chuyển. */
  'route:changed': { path: string };
  /** Dữ liệu vừa được thay toàn bộ (nhập mã sao lưu, xóa sạch). */
  'data:replaced': { reason: 'restore' | 'reset' | 'sync' };
}

export type EventName = keyof CoreEvents;
type Handler<K extends EventName> = (payload: CoreEvents[K]) => void;
type AnyHandler = (name: EventName, payload: unknown) => void;

const handlers = new Map<EventName, Set<Handler<any>>>();
const anyHandlers = new Set<AnyHandler>();

/** Nghe một loại sự kiện. Trả về hàm hủy nghe. */
export function on<K extends EventName>(name: K, fn: Handler<K>): () => void {
  let set = handlers.get(name);
  if (!set) handlers.set(name, (set = new Set()));
  set.add(fn);
  return () => set!.delete(fn);
}

/** Nghe đúng một lần. */
export function once<K extends EventName>(name: K, fn: Handler<K>): () => void {
  const off = on(name, (p) => {
    off();
    fn(p);
  });
  return off;
}

/** Nghe mọi sự kiện (dùng cho Sổ liên lạc ghi nhật ký, trang thử). */
export function onAny(fn: AnyHandler): () => void {
  anyHandlers.add(fn);
  return () => anyHandlers.delete(fn);
}

/**
 * Báo một sự kiện. Lỗi trong một người nghe không làm hỏng người nghe khác
 * và không làm hỏng module báo.
 */
export function emit<K extends EventName>(name: K, payload: CoreEvents[K]): void {
  for (const fn of [...(handlers.get(name) ?? [])]) {
    try {
      fn(payload);
    } catch (e) {
      console.error(`[VietKids English] Lỗi khi xử lý sự kiện ${name}`, e);
    }
  }
  for (const fn of [...anyHandlers]) {
    try {
      fn(name, payload);
    } catch (e) {
      console.error('[VietKids English] Lỗi ở người nghe mọi sự kiện', e);
    }
  }
}

/** Chỉ dùng cho thử tự động. */
export function _resetEvents(): void {
  handlers.clear();
  anyHandlers.clear();
}
