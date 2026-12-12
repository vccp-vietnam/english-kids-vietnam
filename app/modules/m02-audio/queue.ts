/** Logic danh sách phát (thuần, dễ thử tự động). */
export type Repeat = 'off' | 'all' | 'one';

export interface QueueState {
  length: number;
  index: number;
  repeat: Repeat;
  /** Thứ tự phát khi trộn bài; null = phát theo thứ tự. */
  order: number[] | null;
}

/** Trộn bài nhưng giữ bài đang phát ở đầu. */
export function shuffleOrder(length: number, keep: number, rnd: () => number = Math.random): number[] {
  const rest = [...Array(length).keys()].filter((i) => i !== keep);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return keep >= 0 && keep < length ? [keep, ...rest] : rest;
}

/** Bài kế tiếp. auto = hết bài tự chuyển (repeat 'one' thì lặp lại); trả về -1 nếu dừng. */
export function nextIndex(q: QueueState, auto: boolean): number {
  if (!q.length) return -1;
  if (auto && q.repeat === 'one') return q.index;
  const order = q.order ?? [...Array(q.length).keys()];
  const pos = order.indexOf(q.index);
  if (pos < order.length - 1) return order[pos + 1];
  return q.repeat === 'off' && auto ? -1 : order[0];
}

export function prevIndex(q: QueueState): number {
  if (!q.length) return -1;
  const order = q.order ?? [...Array(q.length).keys()];
  const pos = order.indexOf(q.index);
  return pos > 0 ? order[pos - 1] : q.repeat === 'off' ? order[0] : order[order.length - 1];
}
