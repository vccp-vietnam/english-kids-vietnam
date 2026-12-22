/** Dữ liệu Mầm non (M9): danh sách chủ đề Thông tư 50 và kiểu dữ liệu gói chủ đề. */
import type { Activity } from '../m06-games';
import { TOPIC_DATA } from './topics.gen';

export interface Tpr { id: string; emoji: string; text: string; audio?: string; move: 'jump' | 'fly' | 'swim' | 'waddle' | 'clap' | 'spin' }
export type KStep =
  | { kind: 'listen' | 'repeat' | 'play' | 'phonics'; title: string; vi: string; activities: Activity[] }
  | { kind: 'move'; title: string; vi: string; tpr: Tpr[] };
export interface KLesson { id: string; strand: 'A'; level: 'k'; title: string; titleVi: string; emoji: string; steps: KStep[]; parentTip: string }
export interface Track { id: string; title: string; titleVi?: string; audio: string; level?: number }

/** Chủ đề Mầm non theo Thông tư 50/2020 (sinh từ tools/gen/preschool/topics.txt); `pack` có giá trị khi đã làm nội dung. */
export const TOPICS: { id: string; en: string; vi: string; emoji: string; pack?: string }[] = TOPIC_DATA;

export const STEP_ICON: Record<KStep['kind'], string> = { listen: '👂', repeat: '🗣️', move: '🤸', play: '🎲', phonics: '🔤' };
