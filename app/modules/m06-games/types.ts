/** Dữ liệu hoạt động (M6). Mọi bài học chỉ là danh sách hoạt động; M6 vẽ từ dữ liệu, không code riêng từng bài. */
export type Media = string; // đường dẫn trong gói ("img/cat.svg") hoặc emoji ("🐱")

export interface Base {
  id: string;
  /** Lời đề tiếng Anh (hiện chữ ở lớp 3–5, đọc bằng audio ở mọi lớp). */
  prompt?: string;
  /** Nghĩa tiếng Việt, chạm để xem. */
  promptVi?: string;
  /** Audio đọc lời đề. */
  audio?: Media;
  img?: Media;
  /** Số lần được bấm 🔊 nghe lại (bài kiểm tra); không khai = không giới hạn. */
  replays?: number;
}
export interface Flashcard extends Base { type: 'flashcard'; word: string; vi?: string }
/** `passage`: đoạn văn hiện kèm câu hỏi (đọc hiểu). */
export interface Choice extends Base { type: 'choice'; choices: { text?: string; img?: Media }[]; answer: number; passage?: string; again?: Media[] }
/** Nghe audio rồi chọn hình đúng. */
export interface Listen extends Base { type: 'listen'; audio: Media; choices: { img?: Media; text?: string }[]; answer: number }
/** `audio` của từng cặp: đọc từ khi chạm (cho bé chưa biết đọc). */
export interface Match extends Base { type: 'match'; pairs: { left: { img?: Media; text?: string }; right: string; audio?: Media }[] }
/** Xếp từ thành câu. */
export interface Order extends Base { type: 'order'; words: string[] }
/** Kéo/chạm đưa vật vào đúng nhóm. */
export interface Sort extends Base { type: 'sort'; bins: string[]; items: { img?: Media; text?: string; bin: number }[] }
/** Nói theo (Mầm non: chỉ nhại và khen; lớp 1–5: chấm bằng M3 nếu được phép). */
/** `silent`: không tự đọc mẫu trước (bé tự đọc to). */
export interface Speak extends Base { type: 'speak'; say: string; accept?: string[]; silent?: boolean;
  /** Trả lời tự do theo khung ("I ___."): `bank` là các ý gợi ý, `accept` là các câu được tính đúng. */
  frame?: string; bank?: string[] }
/** Đếm vật rồi chọn số. */
export interface Count extends Base { type: 'count'; thing: Media; n: number; choices?: number[] }
/** Nhập số bằng bàn phím. */
export interface NumberIn extends Base { type: 'number'; answer: number }
/** Điền từ vào chỗ trống: "I have a ___." */
export interface Fill extends Base { type: 'fill'; sentence: string; choices: string[]; answer: number }

/** Trò đi chợ: nghe đơn hàng, chạm đúng hàng trên quầy bỏ vào giỏ. */
export interface Shop extends Base { type: 'shop'; seller?: string; basket?: string; stall: { word: string; img: Media; audio?: Media }[]; orders: { say: string; audio?: Media; want: string[] }[] }

/** Đoạn đọc: nghe cả đoạn (tô sáng từng câu), chạm câu để nghe lại và xem nghĩa. Không chấm điểm. */
export interface Read extends Base { type: 'read'; title?: string; /** Nghe đoạn dài: giấu chữ, chỉ nghe. */ hidden?: boolean; sentences: { text: string; vi?: string; audio?: Media }[] }
/** Viết từ: `letters` ghép chữ cái, `type` tự gõ. `frame`: câu khung có ___ . */
export interface Write extends Base { type: 'write'; mode: 'letters' | 'type'; word: string; vi?: string; frame?: string;
  /** Viết câu theo khung: chấp nhận bất kỳ cụm nào trong `accept` (hiện làm gợi ý). */
  accept?: string[] }

/** Tìm hình: nghe "Find the monkey!" rồi chạm đúng vật trong cảnh ghép 360×430; mỗi lượt hỏi `rounds` vật. */
export interface Find extends Base { type: 'find'; scene: 'zoo' | 'room' | 'shop' | 'park' | 'lake' | 'street'; rounds: number; items: { word: string; img: Media; audio?: Media; x: number; y: number; size: number; ask: { text: string; audio?: Media } }[] }

export type Activity = Find | Read | Write | Flashcard | Choice | Listen | Match | Order | Sort | Speak | Count | NumberIn | Fill | Shop;
export type ActivityType = Activity['type'];

/** Mức: kinder = Mầm non (không chấm sai, chỉ khen); easy = lớp 1–2; normal = lớp 3–5. */
export type PlayLevel = 'kinder' | 'easy' | 'normal';

export interface ActivityResult {
  id: string;
  type: ActivityType;
  /** Đúng ngay lần đầu. */
  firstTry: boolean;
  tries: number;
  /** Từ phát âm chưa đúng (từ M3), để M12 gom. */
  missedWords?: string[];
  /** Bỏ qua vì micro không dùng được (bị chặn, lỗi): bài kiểm tra không tính điểm. */
  noMic?: boolean;
}

/** Điểm 0..1 và số sao (luôn ít nhất 1 sao để con không nản). */
/** Bước có chấm được không: toàn câu nói khi chưa bật micro thì chỉ là "đã luyện". */
export function graded(results: ActivityResult[]): boolean {
  return !results.some((r) => r.noMic) || results.some((r) => !r.noMic && r.type !== 'flashcard' && r.type !== 'read');
}

export function summarize(results: ActivityResult[]): { score: number; stars: 1 | 2 | 3 } {
  const scored = results.filter((r) => r.type !== 'flashcard' && r.type !== 'read');
  const score = scored.length ? scored.reduce((s, r) => s + (r.firstTry ? 1 : r.tries <= 2 ? 0.6 : 0.3), 0) / scored.length : 1;
  return { score, stars: score >= 0.9 ? 3 : score >= 0.6 ? 2 : 1 };
}

export function shuffle<T>(a: T[], rnd = Math.random): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** Xáo nhưng chắc chắn khác thứ tự gốc (cho bài xếp câu). */
export function shuffleDifferent<T>(a: T[], rnd = Math.random): T[] {
  if (a.length < 2) return [...a];
  for (let k = 0; k < 10; k++) { const b = shuffle(a, rnd); if (b.some((x, i) => x !== a[i])) return b; }
  return [...a].reverse();
}

/** Kiểm tra dữ liệu hoạt động (công cụ đóng gói và thử tự động dùng). */
export function validateActivity(a: Activity): string[] {
  const e: string[] = [];
  const need = (c: boolean, m: string) => !c && e.push(`${a.id}: ${m}`);
  switch (a.type) {
    case 'choice': case 'listen': need(a.choices?.length >= 2, 'cần ít nhất 2 lựa chọn'); need(a.answer >= 0 && a.answer < a.choices.length, 'đáp án ngoài danh sách'); break;
    case 'fill': need(a.sentence.includes('___'), 'câu phải có ___'); need(a.answer >= 0 && a.answer < a.choices.length, 'đáp án ngoài danh sách'); break;
    case 'match': need(a.pairs?.length >= 2, 'cần ít nhất 2 cặp'); break;
    case 'order': need(a.words?.length >= 2, 'cần ít nhất 2 từ'); break;
    case 'sort': need(a.bins?.length >= 2, 'cần ít nhất 2 nhóm'); need(a.items.every((i) => i.bin >= 0 && i.bin < a.bins.length), 'vật thuộc nhóm không có'); break;
    case 'count': need(a.n >= 1 && a.n <= 20, 'đếm từ 1 đến 20'); if (a.choices) need(a.choices.includes(a.n), 'lựa chọn phải có số đúng'); break;
    case 'speak': need(!!a.say, 'thiếu câu nói'); break;
    case 'flashcard': need(!!a.word, 'thiếu từ'); break;
    case 'read': need(a.sentences?.length >= 2, 'đoạn đọc cần ít nhất 2 câu'); break;
    case 'write': need(!!a.word, 'thiếu từ'); need(!a.frame || a.frame.includes('___'), 'câu khung phải có ___'); break;
    case 'find': need(a.rounds >= 1 && a.items?.length > a.rounds, 'số vật phải nhiều hơn số lượt hỏi'); need(new Set(a.items.map((i) => i.word)).size === a.items.length, 'trùng từ'); break;
    case 'shop': {
      const ws = new Set((a.stall ?? []).map((s) => s.word));
      need(ws.size >= 4, 'quầy cần ít nhất 4 hàng khác nhau'); need(a.orders?.length >= 1, 'cần ít nhất 1 đơn hàng');
      need((a.orders ?? []).every((o) => o.want.length >= 1 && o.want.every((w) => ws.has(w))), 'đơn hàng có món không có trên quầy'); break;
    }
  }
  return e;
}
