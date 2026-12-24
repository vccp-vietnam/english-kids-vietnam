/**
 * Cờ bật/tắt tính năng (M1). Mỗi cờ có mặc định; phụ huynh/chủ app có thể đổi,
 * giá trị đổi lưu trong settings.flags. Module chỉ hỏi isOn('tên').
 */
import { getSetting, updateSettings } from './settings';
import { emit } from './events';

export interface FlagDef {
  /** Mặc định ở bản chính. */
  on: boolean;
  /** Mặc định riêng ở bản thử /beta/ (nếu khác). */
  betaOn?: boolean;
  /** Giải thích tiếng Việt, hiện trong trang thử / Sổ liên lạc. */
  label: string;
}

export const FLAGS = {
  aiTutor: { on: false, label: 'Nút "Học cùng Thầy Mía" (gia sư AI, mở trang claude.ai)' },
  speech: { on: true, label: 'Luyện nói bằng micro (cần phụ huynh đồng ý)' },
  leaderboard: { on: false, label: 'Bảng vinh danh giữa các con' },
  backgroundAudio: { on: true, label: 'Phát nền khi tắt màn hình' },
  donate: { on: false, label: 'Ủng hộ & Cửa hàng (tạm hoãn)' },
  library: { on: true, label: 'Thư viện truyện' },
  step8: { on: true, label: 'Trò Tìm hình (Unit lớp 1–5, rương ôn tập, Sổ từ)' },
  mia2: { on: true, label: 'Thầy Mía 2.0 chạy trong máy (lớp 5 Unit 4)' },
  exam: { on: true, label: 'Bài kiểm tra 4 kỹ năng lớp 2–5' },
  soundWords: { on: false, betaOn: true, label: 'Âm trong từ của bài (mẫu "pan", lớp 1 In the shop)' },
  grammar: { on: true, label: 'Bước Ngữ pháp lớp 4–5' },
  enUI: { on: true, label: 'Màn học của bé dùng tiếng Anh' },
  writeAll: { on: true, label: 'Bước Viết đủ mọi từ đơn, chia lượt (lớp 1–5)' },
  unitStars: { on: false, betaOn: true, label: 'Sao của Unit tính theo điểm mọi bước' },
  autoSave: { on: false, betaOn: true, label: 'Mở bài thì tự tải về máy (bài đang học và Unit kế tiếp)' },
  anonCount: { on: false, betaOn: true, label: 'Đếm máy không kèm mã máy' },
  fairSpeak: { on: false, betaOn: true, label: 'Chấm nói: bắt sai phủ định, không micro thì không tính sao' },
  britSpell: { on: false, betaOn: true, label: 'Chữ trong bài viết theo sách (colour, favourite)' },
} satisfies Record<string, FlagDef>;

export type FlagName = keyof typeof FLAGS;

let beta = false;
/** initCore gọi để biết đang ở bản thử hay bản chính. */
export function setBetaMode(v: boolean) {
  beta = v;
}

export function flagDefault(name: FlagName): boolean {
  const d: FlagDef = FLAGS[name];
  return beta && d.betaOn !== undefined ? d.betaOn : d.on;
}

export function isOn(name: FlagName): boolean {
  const o = getSetting('flags')[name];
  return typeof o === 'boolean' ? o : flagDefault(name);
}

/** Bật/tắt một cờ. Đặt về đúng mặc định thì bỏ ghi đè. */
export async function setFlag(name: FlagName, on: boolean): Promise<void> {
  if (!(name in FLAGS)) throw new Error(`Không có cờ ${name}`);
  const was = isOn(name);
  const flags = getSetting('flags');
  if (on === flagDefault(name)) delete flags[name];
  else flags[name] = on;
  await updateSettings({ flags });
  if (was !== on) emit('flag:changed', { name, on });
}

export function listFlags(): { name: FlagName; on: boolean; isDefault: boolean; label: string }[] {
  return (Object.keys(FLAGS) as FlagName[]).map((name) => ({
    name,
    on: isOn(name),
    isDefault: isOn(name) === flagDefault(name),
    label: FLAGS[name].label,
  }));
}
