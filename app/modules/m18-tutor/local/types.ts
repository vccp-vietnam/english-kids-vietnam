/** Dữ liệu một Unit của Thầy Mía 2.0 (content/tutor/<unit>/tutor.json). */
export interface Line { en: string; vi: string }
export interface Act {
  /** Không có id: hoạt động bé tự nói, ngoài danh sách soạn sẵn. */
  id?: string;
  say: string; vi: string; emoji: string; cat: string;
  kw?: string[];
  c?: string; cVi?: string; q?: string; qVi?: string; yes?: string; yesVi?: string; no?: string; noVi?: string; what?: string; whatVi?: string;
}
export interface StoryPage { img: string; lines: Line[]; q?: Line; opts?: (Line & { emoji: string; kw: string[]; to: string })[]; end?: Line }
export type Want = 'beat' | 'free' | 'often' | 'who' | 'q' | 'like' | 'why' | 'weekend' | 'never' | 'family' | 'askme' | 'tell' | 'still' | 'say' | 'offer' | 'riddle' | 'story' | 'sing' | 'end';
type Ask = 'free' | 'often' | 'who' | 'like' | 'why' | 'weekend' | 'never' | 'family' | 'askme' | 'tell';
export interface TutorData {
  id: string; lesson: string; title: string; titleVi: string; topic: string; topicVi: string;
  unitActs: string[];
  acts: Act[];
  cats: Record<string, { seeds: string[]; c: string; cVi: string }>;
  ask: Record<Ask, Line[]>;
  hint: Record<Ask, string>;
  freq: Record<'high' | 'mid' | 'low' | 'never', Line[]>;
  who: Record<'family' | 'friend' | 'alone' | 'pet', Line[]>;
  why: Record<'good' | 'bad' | 'any', Line[]>;
  never: Line[]; family: Line[]; tellOk: Line[];
  me: { free: string; weekend: string; like: string; freq: Record<string, string>; no: string };
  faq: { q: string[]; a: string }[];
  riddles: { a: string; clues: Line[] }[];
  song: { mp3: string; lines: Line[] };
  story: { title: string; titleVi: string; start: string; pages: Record<string, StoryPage> };
}

/** Một câu thầy hỏi trong Unit không thuộc kiểu "hoạt động hằng ngày". */
export interface Beat {
  id: string;
  q: Line[];
  hint?: string;
  /** Hỏi về một nhóm từ của Unit (Act.cat): bé nói từ nào thầy đáp theo từ đó; {a} = từ đó. */
  cat?: string; say?: string; you?: Line;
  /** Hoặc: các hướng trả lời soạn sẵn; next = câu hỏi riêng của hướng đó. */
  opts?: (Line & { emoji: string; kw: string[]; r: Line; next?: string })[];
  /** Đáp chung (trung tính) cho câu trả lời đúng ý nhưng ngoài danh sách; open = đầu câu được chấp nhận. */
  any: Line; open?: string[];
  /** Chỉ hỏi khi được next gọi tới. */
  sub?: boolean;
  /** Hỏi chuyện đã qua: nhắc bé dùng thì quá khứ. */
  past?: boolean;
}
/** Dữ liệu Unit chạy bằng Beat (mọi Unit trừ Unit 4 lớp 5). */
export interface UnitData extends Omit<TutorData, 'ask' | 'hint' | 'freq' | 'who' | 'why' | 'never' | 'family' | 'tellOk' | 'me'> {
  beats: Beat[];
  /** Câu gợi ý để bé hỏi thầy (đều có trong faq). */
  askme: string[];
  riddleText: { ask: Line; chip: string; hint: string };
  /** Luật sửa lỗi riêng: noFix = tắt luật chung, fix = thêm. */
  noFix?: string[]; fix?: { key: string; re: string; to: string; tip: string }[];
}
