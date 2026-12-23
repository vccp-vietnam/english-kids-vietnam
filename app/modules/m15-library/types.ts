/** Dữ liệu Thư viện truyện (M15). Mỗi truyện là một gói nội dung `lib-<id>` có story.json + audio/ (mỗi câu một MP3). */
import type { Activity } from '../m06-games';
import type { Grade } from '../m07-profiles';

export type Voice = 'narrator' | 'pu' | 'sam';
export interface StoryLine { who: Voice; en: string; vi: string; audio: string }
export type Scene = 'field' | 'forest' | 'home' | 'river' | 'night' | 'snow' | 'sea' | 'island' | 'palace' | 'hill' | 'sky'
  | 'school' | 'town' | 'bath' | 'kitchen' | 'beach' | 'zoo' | 'space' | 'ocean' | 'ship' | 'desert' | 'cave' | 'farm';
/** art: hình cách nhau dấu cách; hậu tố + to, - nhỏ; tiền tố ^ bay trên trời, ~ bong bóng trên đầu hình trước. @pu, @lucky = tranh linh vật thật. */
export interface StoryPage { scene: Scene; art: string; lines: StoryLine[]; /** Tranh màu nước của trang (file trong gói); không có thì vẽ cảnh ghép từ art */ img?: string }
export interface StoryWord { word: string; vi: string; img: string; audio: string }
export interface Story {
  id: string;
  pack: string;
  title: string;
  titleVi: string;
  emoji: string;
  level: Grade;
  origin: string;
  originVi: string;
  titleAudio: string;
  moral: { en: string; vi: string; audio: string };
  words: StoryWord[];
  pages: StoryPage[];
  quiz: Activity[];
  series?: Series;
}
/** Dòng danh mục (sinh sẵn trong stories.gen.ts để hiện kệ sách mà không phải tải từng gói). */
export type Series = 'phonics' | 'reader' | 'values' | 'science' | 'social' | 'nature' | 'school' | 'animal' | 'fable' | 'fairy' | 'folk' | 'vn' | 'adventure' | 'places' | 'people' | 'why';
export const SERIES: Record<Series, string> = { phonics: '📘 Phonics readers', reader: '📗 First reader', values: '🌱 Good habits', science: '🔬 Science', social: '🌏 Social', nature: '🌿 Nature', school: '🏫 School life', animal: '🐾 Animal tales', adventure: '🧭 Adventure', places: '🗺️ World places', people: '⭐ Great people', why: '❓ Why & how', fable: '🦊 Fable', fairy: '🏰 Fairy tale', folk: '🌏 Folk tale', vn: '🇻🇳 Viet Nam' };
/** Tên nhóm trên kệ (tiếng Việt cho bố mẹ) — kệ xếp theo thứ tự này. */
export const SERIES_VI: Record<Series, string> = {
  phonics: 'Sách phonics — chỉ dùng âm đã học, đọc được ngay (Stage 1–5 khớp các chặng)', reader: 'Sách tập đọc — mỗi trang một câu, tranh to', values: 'Nề nếp & đạo đức — cùng các bạn nhỏ', science: 'Khoa học — cùng các bạn nhỏ khám phá thế giới', social: 'Xã hội — nghề nghiệp, cộng đồng, đất nước và thế giới', nature: 'Thiên nhiên — muôn loài, rừng, biển và cách bảo vệ', school: 'Truyện học đường — bạn bè, thầy cô, lớn lên', animal: 'Truyện động vật — những chuyến đi của các con vật', adventure: 'Phiêu lưu, thám hiểm — tiểu thuyết kinh điển kể lại và truyện VietKids English tự sáng tác', fable: 'Ngụ ngôn', fairy: 'Cổ tích thế giới', folk: 'Truyện dân gian', vn: 'Truyện Việt Nam', places: 'Địa danh thế giới — kỳ quan thiên nhiên và công trình nổi tiếng', people: 'Người nổi tiếng — những con người làm thay đổi thế giới', why: 'Vì sao? Thế nào? — hỏi đáp khoa học cho bé hay tò mò',
};
export interface StoryMeta { id: string; series: Series; pack: string; title: string; titleVi: string; emoji: string; level: Grade; originVi: string; pages: number; lines: number; step?: number }

/** Một mục trong hàng phát: 0 = tên truyện, 1..n = các câu, n+1 = bài học. */
export interface Item { page: number; line: number; kind: 'title' | 'line' | 'moral'; audio: string; text: string }

/** Trải phẳng truyện thành hàng phát. Trang -1 = bìa, trang pages.length = trang kết. */
export function flatten(s: Story): Item[] {
  const out: Item[] = [{ page: -1, line: -1, kind: 'title', audio: s.titleAudio, text: s.title }];
  s.pages.forEach((p, pi) => p.lines.forEach((l, li) => out.push({ page: pi, line: li, kind: 'line', audio: l.audio, text: l.en })));
  out.push({ page: s.pages.length, line: -1, kind: 'moral', audio: s.moral.audio, text: s.moral.en });
  return out;
}

/** Từ đang đọc trong câu, ước theo độ dài chữ (MP3 có 0,2 giây lặng ở hai đầu). */
export function wordAt(text: string, pos: number, dur: number, pad = 0.2): number {
  const words = text.split(/\s+/).filter(Boolean);
  if (!dur || pos <= pad) return -1;
  const p = Math.min(1, Math.max(0, (pos - pad) / Math.max(0.1, dur - 2 * pad)));
  const w = words.map((x) => x.replace(/[^\p{L}\p{N}]/gu, '').length + 2);
  const total = w.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < w.length; i++) { acc += w[i]; if (p * total < acc) return i; }
  return words.length - 1;
}

export const LEVEL_EN: Record<Grade, string> = { k: 'Kinder', g1: 'Grade 1', g2: 'Grade 2', g3: 'Grade 3', g4: 'Grade 4', g5: 'Grade 5' };

/** Kiểm tra một truyện (dùng trong thử tự động). */
export function validateStory(s: Story): string[] {
  const e: string[] = [];
  if (!s.pages.length) e.push(`${s.id}: không có trang`);
  for (const p of s.pages) {
    if (!p.art) e.push(`${s.id}: trang thiếu hình`);
    if (!p.lines.length) e.push(`${s.id}: trang trống`);
    for (const l of p.lines) if (!l.en || !l.vi || !l.audio) e.push(`${s.id}: câu thiếu chữ/nghĩa/tiếng: ${l.en}`);
  }
  if (s.quiz.length < 3) e.push(`${s.id}: cần ít nhất 3 câu hỏi`);
  if (!s.moral?.en || !s.moral?.vi) e.push(`${s.id}: thiếu bài học`);
  return e;
}

/** Truyện hôm nay (kiểu "mỗi ngày một truyện"): ưu tiên truyện chưa đọc đúng cấp của con, đổi theo ngày. */
export function storyOfDay<T extends { id: string; level: Grade }>(all: T[], level: Grade, isRead: (s: T) => boolean, day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000)): T | undefined {
  const mine = all.filter((s) => s.level === level);
  const pool = mine.filter((s) => !isRead(s));
  const list = pool.length ? pool : mine.length ? mine : all;
  return list.length ? list[((day % list.length) + list.length) % list.length] : undefined;
}

/** Lớp 3–5 thích truyện dài, ít tranh: gộp trang (lớp 3: 2 trang, lớp 4–5: 3 trang) thành một màn chữ, chỉ giữ tranh nhỏ của trang đầu. */
export const isLong = (g: Grade) => g === 'g3' || g === 'g4' || g === 'g5';
export function compactForLevel(s: Story): Story {
  if (!isLong(s.level)) return s;
  const k = s.level === 'g3' ? 2 : 3;
  const pages: StoryPage[] = [];
  for (let i = 0; i < s.pages.length; i += k) {
    const grp = s.pages.slice(i, i + k);
    // Trang có hình đã chỉnh màu cho khớp chữ (hậu tố %) thì giữ hình đó, để gộp trang không làm tranh lệch chữ.
    const pick = grp.find((q) => /%(\d+|[kbnp])/.test(q.art)) ?? grp[0];
    pages.push({ scene: pick.scene, art: pick.art, lines: grp.flatMap((p) => p.lines), ...(pick.img ? { img: pick.img } : {}) });
  }
  return { ...s, pages };
}
