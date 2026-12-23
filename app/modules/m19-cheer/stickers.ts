/** Bộ sưu tập sticker của từng bé (mục 15): mở hộp quà ngẫu nhiên, sưu tầm đủ bộ. Lưu trong kho `rewards` (có trong sao lưu). */
import { db } from '../../core';

export interface StickerSet { id: string; name: string; vi: string; items: string[] }
export const SETS: StickerSet[] = [
  { id: 'animals', name: 'Animal friends', vi: 'Bạn thú', items: ['🐶', '🐱', '🐰', '🦊', '🐼', '🐯', '🦁', '🐸'] },
  { id: 'sea', name: 'Under the sea', vi: 'Dưới biển', items: ['🐳', '🐙', '🐠', '🦀', '🐢', '🐬', '🦈', '⭐'] },
  { id: 'space', name: 'Space trip', vi: 'Du hành', items: ['🚀', '🌙', '☀️', '🪐', '👽', '🛸', '☄️', '🌈'] },
  { id: 'treats', name: 'Yummy treats', vi: 'Món ngon', items: ['🍓', '🍌', '🍉', '🍦', '🍪', '🎂', '🍭', '🍕'] },
];
export const ALL_STICKERS = SETS.flatMap((s) => s.items);
interface Doc { childId: string; ids: string[] }
const key = (c: string) => 'sticker:' + c;

export async function getStickers(childId: string): Promise<string[]> {
  return (await db.get<Doc>('rewards', key(childId)))?.ids ?? [];
}
/** Mở hộp: trả về sticker mới (chưa có); đủ bộ thì trả null. */
export async function openBox(childId: string, rnd = Math.random): Promise<{ sticker: string | null; owned: number }> {
  const have = await getStickers(childId);
  const left = ALL_STICKERS.filter((s) => !have.includes(s));
  if (!left.length) return { sticker: null, owned: have.length };
  const sticker = left[Math.floor(rnd() * left.length)];
  await db.put('rewards', { childId: key(childId), ids: [...have, sticker] } as Doc);
  return { sticker, owned: have.length + 1 };
}
