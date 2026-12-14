/** Vị trí 8 đảo trên nền bản đồ (viewBox 390×844, theo thiết kế Cổng 2). */
import type { Grade } from '../m07-profiles';

export type IslandId = Grade | 'math' | 'lib';
export interface IslandDef { id: IslandId; name: string; vi: string; x: number; y: number; w: number; route: string }
export const ISLANDS: IslandDef[] = [
  { id: 'k', name: 'Kinder Village', vi: 'Làng Mầm Non', x: 140, y: 693, w: 134, route: '/kinder' },
  { id: 'g1', name: 'Sunny Meadow', vi: 'Đồng cỏ nắng · Lớp 1', x: 100, y: 576, w: 124, route: '/english/g1' },
  { id: 'g2', name: 'Rainbow Forest', vi: 'Rừng cầu vồng · Lớp 2', x: 282, y: 496, w: 124, route: '/english/g2' },
  { id: 'g3', name: 'River Town', vi: 'Thị trấn bên sông · Lớp 3', x: 130, y: 417, w: 156, route: '/english/g3' },
  { id: 'g4', name: 'Windy Hills', vi: 'Đồi lộng gió · Lớp 4', x: 110, y: 267, w: 130, route: '/english/g4' },
  { id: 'g5', name: 'Sky Castle', vi: 'Lâu đài trên mây · Lớp 5', x: 200, y: 144, w: 150, route: '/english/g5' },
  { id: 'math', name: 'Math Island', vi: 'Đảo Toán', x: 292, y: 634, w: 140, route: '/math' },
  { id: 'lib', name: 'Story Tree', vi: 'Cây truyện · Thư viện', x: 305, y: 305, w: 118, route: '/library' },
];
export const PATH: IslandId[] = ['k', 'g1', 'g2', 'g3', 'g4', 'g5'];
const ORDER: Grade[] = ['k', 'g1', 'g2', 'g3', 'g4', 'g5'];

/**
 * Trạng thái đảo theo mức học của con: 'here' (đảo của con), 'open' (đã qua / luôn mở),
 * 'misty' (chưa tới: phủ sương nhưng vẫn vào được — chặng mở tự do + gợi ý), 'soon' (chưa làm).
 */
export function islandState(id: IslandId, level: Grade, libraryOn: boolean): 'here' | 'open' | 'misty' | 'soon' {
  if (id === 'lib') return libraryOn ? 'open' : 'soon';
  if (id === 'math') return 'open';
  if (level === 'k' && id === 'k') return 'here';
  // 13/12 anh Phúc: mọi lớp đều vào học được (ôn lớp dưới, học vượt lớp trên); lớp của con chỉ được đánh dấu "here".
  return ORDER.indexOf(id) === ORDER.indexOf(level) ? 'here' : 'open';
}
