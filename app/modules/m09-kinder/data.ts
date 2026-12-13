/** Dữ liệu Mầm non (M9): danh sách chủ đề Thông tư 50 và kiểu dữ liệu gói chủ đề. */
import type { Activity } from '../m06-games';

export interface Tpr { id: string; emoji: string; text: string; audio?: string; move: 'jump' | 'fly' | 'swim' | 'waddle' | 'clap' | 'spin' }
export type KStep =
  | { kind: 'listen' | 'repeat' | 'play'; title: string; vi: string; activities: Activity[] }
  | { kind: 'move'; title: string; vi: string; tpr: Tpr[] };
export interface KLesson { id: string; strand: 'A'; level: 'k'; title: string; titleVi: string; emoji: string; steps: KStep[]; parentTip: string }
export interface Track { id: string; title: string; titleVi?: string; audio: string; level?: number }

/** Chủ đề Mầm non theo Thông tư 50/2020; `pack` có giá trị khi đã làm nội dung. */
export const TOPICS: { id: string; en: string; vi: string; emoji: string; pack?: string }[] = [
  { id: 'animals', en: 'Animals', vi: 'Con vật', emoji: '🐾', pack: 'k-animals' },
  { id: 'me', en: 'Me', vi: 'Bản thân', emoji: '🙂' },
  { id: 'family', en: 'Family', vi: 'Gia đình', emoji: '👨‍👩‍👧' },
  { id: 'colours', en: 'Colours', vi: 'Màu sắc', emoji: '🎨' },
  { id: 'numbers', en: 'Numbers', vi: 'Số đếm', emoji: '🔢' },
  { id: 'toys', en: 'Toys', vi: 'Đồ chơi', emoji: '🧸' },
  { id: 'food', en: 'Food', vi: 'Đồ ăn', emoji: '🍎' },
  { id: 'body', en: 'My body', vi: 'Cơ thể', emoji: '👃' },
  { id: 'weather', en: 'Weather', vi: 'Thời tiết', emoji: '🌦️' },
  { id: 'school', en: 'My school', vi: 'Trường mầm non', emoji: '🏫' },
  { id: 'festivals', en: 'Festivals', vi: 'Lễ hội', emoji: '🏮' },
  { id: 'ready', en: 'Ready for Grade 1', vi: 'Sẵn sàng vào lớp 1', emoji: '🎒' },
];

export const STEP_ICON: Record<KStep['kind'], string> = { listen: '👂', repeat: '🗣️', move: '🤸', play: '🎲' };
