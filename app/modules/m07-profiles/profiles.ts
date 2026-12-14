/** Hồ sơ con (M7): thêm/sửa/xóa, chọn con đang học, kết quả xếp trình độ. */
import { db, emit } from '../../core';

export type Grade = 'k' | 'g1' | 'g2' | 'g3' | 'g4' | 'g5';
export const GRADES: Grade[] = ['k', 'g1', 'g2', 'g3', 'g4', 'g5'];
export const GRADE_VI: Record<Grade, string> = { k: 'Mầm non', g1: 'Lớp 1', g2: 'Lớp 2', g3: 'Lớp 3', g4: 'Lớp 4', g5: 'Lớp 5' };
export const GRADE_EN: Record<Grade, string> = { k: 'Kinder', g1: 'Grade 1', g2: 'Grade 2', g3: 'Grade 3', g4: 'Grade 4', g5: 'Grade 5' };
/** Vùng đất trên bản đồ của từng lớp (Cổng 2). */
export const GRADE_LAND: Record<Grade, string> = { k: 'Kinder Village', g1: 'Sunny Meadow', g2: 'Rainbow Forest', g3: 'River Town', g4: 'Windy Hills', g5: 'Sky Castle' };

/** Nhân vật đại diện (không dùng ảnh thật của trẻ). */
export const AVATARS = ['🦊', '🐼', '🐯', '🐰', '🐨', '🦄', '🐸', '🐙', '🐧', '🦁', '🐳', '🦋'];
export const ISLAND_COLORS: [string, string][] = [['#7DFFD8', '#15806E'], ['#FFB3F0', '#B0368F'], ['#FFE08A', '#B07A12'], ['#9FD8FF', '#2560B0'], ['#C9FF8F', '#4F8F1E'], ['#FFC2A1', '#B0502A']];

export interface Child {
  id: string;
  name: string;
  avatar: string;
  grade: Grade;
  /** Mức con học sau bài xếp trình độ (có thể thấp hơn lớp thật); phụ huynh đổi được. */
  level: Grade;
  placedAt: string | null;
  color: number;
  createdAt: string;
  /** Lần sửa cuối (đồng bộ Mã gia đình lấy bản sửa sau cùng). */
  updatedAt?: string;
}

export const cleanName = (n: string) => n.replace(/\s+/g, ' ').trim().slice(0, 20);

export async function listChildren(): Promise<Child[]> {
  return (await db.all<Child>('children')).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
export const getChild = (id: string) => db.get<Child>('children', id);

export async function addChild(c: { name: string; avatar: string; grade: Grade }): Promise<Child> {
  const name = cleanName(c.name);
  if (!name) throw new Error('Tên hiển thị không được để trống');
  const all = await listChildren();
  if (all.length >= 6) throw new Error('Tối đa 6 hồ sơ trên một máy');
  const child: Child = {
    id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name, avatar: c.avatar, grade: c.grade, level: c.grade, placedAt: null,
    color: all.length % ISLAND_COLORS.length, createdAt: new Date().toISOString(),
  };
  await db.put('children', child);
  emit('child:changed', { id: child.id, what: 'added' });
  return child;
}

export async function updateChild(id: string, patch: Partial<Pick<Child, 'name' | 'avatar' | 'grade' | 'level'>>): Promise<Child> {
  const c = await getChild(id);
  if (!c) throw new Error('Không thấy hồ sơ');
  const next = { ...c, ...patch, ...(patch.name != null ? { name: cleanName(patch.name) || c.name } : {}), updatedAt: new Date().toISOString() };
  // Đổi lớp lên thì mức học theo lên, trừ khi phụ huynh tự đặt mức
  if (patch.grade && !patch.level && GRADES.indexOf(next.level) > GRADES.indexOf(patch.grade)) next.level = patch.grade;
  await db.put('children', next);
  emit('child:changed', { id, what: 'updated' });
  return next;
}

/** Xóa hồ sơ và toàn bộ tiến độ của con đó. */
export async function removeChild(id: string): Promise<void> {
  await db.deleteChild(id);
  if (currentId === id) selectChild(null);
  emit('child:changed', { id, what: 'removed' });
}

// --- Con đang học (nhớ trên máy cho tiện, mất cũng không sao) ---
const KEY = (import.meta.env?.BASE_URL ?? '/').includes('/beta/') ? 'vk-beta-current-child' : 'vk-current-child';
let currentId: string | null = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
export const currentChildId = () => currentId;
export function selectChild(id: string | null) {
  currentId = id;
  try { id ? localStorage.setItem(KEY, id) : localStorage.removeItem(KEY); } catch {}
  emit('child:selected', { id });
}
export async function currentChild(): Promise<Child | null> {
  return currentId ? (await getChild(currentId)) ?? null : null;
}

// --- Xếp trình độ ---
/** Lớp liền dưới (Mầm non là thấp nhất). */
export const below = (g: Grade): Grade => GRADES[Math.max(0, GRADES.indexOf(g) - 1)];

/**
 * Kết luận bài xếp trình độ: làm đúng ≥ 1/2 câu ở mức lớp mình → học đúng lớp;
 * không thì học lại mức thấp hơn một bậc (tối đa một bậc; lớp 1 giữ nguyên). atBelow giữ lại để ghi nhận, chưa dùng.
 */
export function placeFrom(grade: Grade, atGrade: boolean[], atBelow: boolean[]): Grade {
  if (grade === 'k') return 'k';
  if (atGrade.filter(Boolean).length * 2 >= atGrade.length && atGrade.length) return grade;
  // Bài xếp chỉ có vài câu, dễ chạm nhầm: hạ tối đa một bậc. Lớp 1 không hạ xuống Mầm non
  // (bài lớp 1 vốn làm cho bé chưa biết đọc, nghe rồi chọn hình).
  if (grade === 'g1') return 'g1';
  return below(grade);
}

export async function savePlacement(id: string, level: Grade): Promise<void> {
  const c = await getChild(id);
  if (!c) return;
  await db.put('children', { ...c, level, placedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  emit('child:changed', { id, what: 'placed' });
}

declare module '../../core/events' {
  interface CoreEvents {
    'child:changed': { id: string; what: 'added' | 'updated' | 'removed' | 'placed' };
    'child:selected': { id: string | null };
  }
}
