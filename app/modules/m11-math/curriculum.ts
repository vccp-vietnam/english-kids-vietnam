/**
 * Khung Toán – Tiếng Anh (M11 v0.2): theo cấu trúc mạch chủ đề của bộ sách Toán – Tiếng Anh "I learn Maths" anh chọn
 * (Numbers · Calculations · Fractions · Shapes & patterns · Measures · Time · Position & movement · Graphs & data),
 * kiến thức từng lớp vẫn khớp bài Toán Kết nối tri thức trên lớp. Chỉ dùng khung chủ đề, không chép nội dung sách.
 */
import type { Grade } from '../m07-profiles';
import { MATH_PACKS } from './packs.gen';

export type StrandId = 'numbers' | 'calc' | 'fractions' | 'shapes' | 'measures' | 'time' | 'position' | 'data';
export const STRANDS: Record<StrandId, { en: string; vi: string; icon: string }> = {
  numbers: { en: 'Numbers', vi: 'Số', icon: '🔢' },
  calc: { en: 'Calculations', vi: 'Phép tính', icon: '➕' },
  fractions: { en: 'Fractions & decimals', vi: 'Phân số, số thập phân', icon: '🍕' },
  shapes: { en: 'Shapes & patterns', vi: 'Hình và quy luật', icon: '🔷' },
  measures: { en: 'Measures', vi: 'Đo lường', icon: '⚖️' },
  time: { en: 'Time', vi: 'Thời gian', icon: '🕰️' },
  position: { en: 'Position & movement', vi: 'Vị trí, dịch chuyển', icon: '🧭' },
  data: { en: 'Graphs & data', vi: 'Biểu đồ, dữ liệu', icon: '📊' },
};

export interface Topic { strand: StrandId; en: string; vi: string; /** Gói bài đã làm. */ pack?: string }
const T = (strand: StrandId, en: string, vi: string, pack?: string): Topic => ({ strand, en, vi, pack });

/** Chủ đề từng lớp, xếp theo mạch; thứ tự trong mạch theo thứ tự học trên lớp. */
export const CURRICULUM: Record<Grade, Topic[]> = {
  k: [
    T('numbers', 'Count to 5', 'Đếm đến 5', 'm-k-count5'), T('numbers', 'Count to 10', 'Đếm đến 10'),
    T('calc', 'One more, one less', 'Thêm một, bớt một'),
    T('shapes', 'Circles, squares, triangles', 'Hình tròn, vuông, tam giác'), T('shapes', 'Patterns', 'Xếp theo quy luật'),
    T('measures', 'Big and small, long and short', 'To – nhỏ, dài – ngắn'),
    T('time', 'Day and night', 'Ngày và đêm'),
    T('position', 'In, on, under', 'Trong, trên, dưới'),
    T('data', 'Sorting', 'Phân loại đồ vật'),
  ],
  g1: [
    T('numbers', 'Numbers 0 to 10', 'Các số 0–10'), T('numbers', 'Comparing numbers', 'So sánh số'), T('numbers', 'Tens and ones', 'Chục và đơn vị'), T('numbers', 'Numbers to 100', 'Các số đến 100'),
    T('calc', 'Adding within 10', 'Phép cộng trong phạm vi 10', 'm-g1-add10'), T('calc', 'Subtracting within 10', 'Phép trừ trong phạm vi 10'), T('calc', 'Adding and subtracting within 100', 'Cộng, trừ trong phạm vi 100'), T('calc', 'Word problems', 'Bài toán có lời văn'),
    T('shapes', 'Flat shapes and solid shapes', 'Hình phẳng, khối hình'), T('shapes', 'Shape patterns', 'Quy luật hình'),
    T('measures', 'Length: centimetres', 'Độ dài: xăng-ti-mét'),
    T('time', "O'clock and days of the week", 'Giờ đúng, các ngày trong tuần'),
    T('position', 'Left, right, above, below', 'Trái, phải, trên, dưới'),
    T('data', 'Pictograms', 'Biểu đồ tranh'),
  ],
  g2: [
    T('numbers', 'Numbers to 1000', 'Các số đến 1000'), T('numbers', 'Odd and even', 'Số chẵn, số lẻ'),
    T('calc', 'Adding and subtracting to 100 with regrouping', 'Cộng, trừ có nhớ trong phạm vi 100'), T('calc', 'Adding and subtracting within 1000', 'Cộng, trừ trong phạm vi 1000'), T('calc', 'Multiplication: 2 and 5', 'Phép nhân: bảng 2, bảng 5'), T('calc', 'Division: 2 and 5', 'Phép chia: bảng 2, bảng 5'),
    T('shapes', 'Lines, quadrilaterals', 'Đường thẳng, tứ giác'),
    T('measures', 'Kilograms and litres', 'Ki-lô-gam, lít'), T('measures', 'Metres and money', 'Mét, tiền Việt Nam'),
    T('time', 'Telling the time', 'Xem đồng hồ', 'm-g2-time'), T('time', 'Calendar', 'Lịch: ngày, tháng'),
    T('position', 'Paths and directions', 'Đường đi, hướng'),
    T('data', 'Tally charts', 'Kiểm đếm số liệu'),
  ],
  g3: [
    T('numbers', 'Numbers to 100 000', 'Các số đến 100 000'), T('numbers', 'Roman numerals', 'Chữ số La Mã'),
    T('calc', 'Times table of 3', 'Bảng nhân 3', 'm-g3-times3'), T('calc', 'Times tables 4 to 9', 'Bảng nhân, chia 4–9'), T('calc', 'Multiplying and dividing big numbers', 'Nhân, chia số có nhiều chữ số'),
    T('fractions', 'Halves, thirds, quarters', 'Một phần hai, ba, tư'),
    T('shapes', 'Angles, rectangles, squares, circles', 'Góc, hình chữ nhật, hình vuông, hình tròn'), T('shapes', 'Perimeter and area', 'Chu vi, diện tích'),
    T('measures', 'Grams, millilitres, temperature', 'Gam, mi-li-lít, nhiệt độ'),
    T('time', 'Minutes and months', 'Phút, tháng, năm'),
    T('position', 'Midpoints and grids', 'Trung điểm, lưới ô vuông'),
    T('data', 'Tables and chance', 'Bảng số liệu, khả năng xảy ra'),
  ],
  g4: [
    T('numbers', 'Big numbers to millions', 'Số có nhiều chữ số, lớp triệu'),
    T('calc', 'Four operations', 'Bốn phép tính'), T('calc', 'Average', 'Trung bình cộng'),
    T('fractions', 'Fractions', 'Phân số', 'm-g4-fractions'), T('fractions', 'Adding and subtracting fractions', 'Cộng, trừ phân số'), T('fractions', 'Multiplying and dividing fractions', 'Nhân, chia phân số'),
    T('shapes', 'Angles, parallel and perpendicular lines', 'Góc, đường song song, vuông góc'), T('shapes', 'Parallelograms and rhombuses', 'Hình bình hành, hình thoi'),
    T('measures', 'Tonnes, square metres', 'Tấn, mét vuông'),
    T('time', 'Seconds and centuries', 'Giây, thế kỷ'),
    T('position', 'Coordinates', 'Tọa độ trên lưới'),
    T('data', 'Bar charts', 'Biểu đồ cột'),
  ],
  g5: [
    T('numbers', 'Place value review', 'Ôn số tự nhiên'),
    T('fractions', 'Decimals: tenths', 'Số thập phân: phần mười', 'm-g5-decimals'), T('fractions', 'Decimal operations', 'Phép tính số thập phân'), T('fractions', 'Percentages', 'Tỉ số phần trăm'),
    T('calc', 'Ratio and word problems', 'Tỉ số, toán có lời văn'),
    T('shapes', 'Triangles, trapeziums, circles', 'Tam giác, hình thang, hình tròn'), T('shapes', 'Cubes and cuboids', 'Hình lập phương, hộp chữ nhật'),
    T('measures', 'Volume', 'Thể tích'),
    T('time', 'Speed, distance, time', 'Vận tốc, quãng đường, thời gian'),
    T('position', 'Nets and views', 'Hình khai triển, nhìn từ các phía'),
    T('data', 'Pie charts', 'Biểu đồ hình quạt tròn'),
  ],
};

/** Gắn gói bài sinh tự động (tools/gen/math.py) vào chủ đề chưa có gói. */
for (const [g, list] of Object.entries(CURRICULUM)) for (const t of list) t.pack ??= MATH_PACKS[g]?.[t.en];

export const byStrand = (g: Grade) => {
  const out: [StrandId, Topic[]][] = [];
  for (const t of CURRICULUM[g]) { const row = out.find((x) => x[0] === t.strand); row ? row[1].push(t) : out.push([t.strand, [t]]); }
  return out;
};
