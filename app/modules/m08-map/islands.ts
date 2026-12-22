/** Vị trí 8 vùng trên bản đồ đồng quê (khung 360×1120, khớp tools/art/ui/map.py). ly: mép trên nhãn tên; me: chỗ đứng của bé. */
import type { Grade } from '../m07-profiles';

export type IslandId = Grade | 'math' | 'lib';
export interface IslandDef { id: IslandId; name: string; vi: string; x: number; y: number; w: number; h: number; ly: number; me?: [number, number]; route: string }
export const ISLANDS: IslandDef[] = [
  { id: 'k', name: 'Kinder Village', vi: 'Làng Mầm Non', x: 104, y: 985, w: 170, h: 90, ly: 1015, me: [186, 992], route: '/kinder' },
  { id: 'g1', name: 'Sunny Meadow', vi: 'Đồng cỏ nắng · Lớp 1', x: 76, y: 760, w: 150, h: 120, ly: 804, me: [164, 800], route: '/english/g1' },
  { id: 'g2', name: 'Rainbow Forest', vi: 'Rừng cầu vồng · Lớp 2', x: 284, y: 652, w: 140, h: 90, ly: 697, me: [232, 700], route: '/english/g2' },
  { id: 'g3', name: 'River Town', vi: 'Thị trấn bên sông · Lớp 3', x: 80, y: 568, w: 130, h: 80, ly: 605, me: [172, 668], route: '/english/g3' },
  { id: 'g4', name: 'Windy Hills', vi: 'Đồi lộng gió · Lớp 4', x: 86, y: 305, w: 150, h: 90, ly: 339, me: [152, 422], route: '/english/g4' },
  { id: 'g5', name: 'Sky Castle', vi: 'Lâu đài trên mây · Lớp 5', x: 182, y: 135, w: 150, h: 110, ly: 184, me: [112, 184], route: '/english/g5' },
  { id: 'math', name: 'Math Island', vi: 'Đảo Toán', x: 288, y: 895, w: 140, h: 90, ly: 936, route: '/math' },
  { id: 'lib', name: 'Story Tree', vi: 'Cây truyện · Thư viện', x: 290, y: 448, w: 140, h: 110, ly: 510, route: '/library' },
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
