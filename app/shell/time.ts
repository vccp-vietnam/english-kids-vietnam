/** Giới hạn thời gian mỗi ngày (M14): đếm phút con dùng app (chỉ khi màn hình đang mở), theo từng con. */
const key = (beta: boolean, childId: string, day: string) => `vk${beta ? '-beta' : ''}-used-${childId}-${day}`;
export const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function usedToday(childId: string, beta = false, day = ymd()): number {
  return Number(localStorage.getItem(key(beta, childId, day)) ?? 0);
}
export function addUsed(childId: string, min: number, beta = false, day = ymd()): number {
  const n = usedToday(childId, beta, day) + min;
  localStorage.setItem(key(beta, childId, day), String(n));
  return n;
}
/** Bố mẹ cho thêm giờ hôm nay (trừ bớt số phút đã dùng). */
export function grantExtra(childId: string, min: number, beta = false, day = ymd()): void {
  localStorage.setItem(key(beta, childId, day), String(Math.max(0, usedToday(childId, beta, day) - min)));
}
export const overLimit = (used: number, limit: number | null) => limit != null && used >= limit;
