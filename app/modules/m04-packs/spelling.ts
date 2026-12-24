/**
 * Chính tả theo sách Global Success (kiểu Anh). Chỉ đổi chữ lúc hiện bài: file bài, hình, giọng đọc giữ nguyên.
 * Chấm chữ gõ, giọng nói và Sổ từ quy về một kiểu (toUS) nên gõ kiểu nào cũng đúng.
 */
const PAIRS: [string, string][] = [
  ['favorite', 'favourite'], ['color', 'colour'], ['neighbor', 'neighbour'], ['flavor', 'flavour'],
  ['center', 'centre'], ['theater', 'theatre'], ['meter', 'metre'], ['centimeter', 'centimetre'], ['kilometer', 'kilometre'], ['liter', 'litre'],
  ['gray', 'grey'], ['traveled', 'travelled'], ['traveling', 'travelling'], ['cozy', 'cosy'], ['pajamas', 'pyjamas'], ['practiced', 'practised'],
];
const ENDINGS = '(s|ed|ful|ing|hood)?';
function swapper(from: 0 | 1) {
  const map = new Map(PAIRS.map((p) => [p[from], p[1 - from]]));
  const re = new RegExp(`\\b(${[...map.keys()].join('|')})${ENDINGS}\\b`, 'gi');
  return (s: string) => s.replace(re, (_m, w: string, end = '') => {
    const to = map.get(w.toLowerCase())!;
    return (w[0] === w[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to) + end;
  });
}
export const toUK = swapper(0);
export const toUS = swapper(1);

/** Khóa không phải chữ cho bé đọc. */
const KEEP = new Set(['id', 'audio', 'img', 'cover', 'file', 'tags', 'type', 'kind', 'mode', 'pack']);
/** Đổi mọi chữ hiện cho bé trong dữ liệu bài. */
export function britishLesson<T>(x: T): T {
  if (typeof x === 'string') return (x.includes('/') && /\.\w{2,4}$/.test(x) ? x : toUK(x)) as T;
  if (Array.isArray(x)) return x.map(britishLesson) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, KEEP.has(k) ? v : britishLesson(v)])) as T;
  return x;
}
