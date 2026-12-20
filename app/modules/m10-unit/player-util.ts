/** Dòng đang đọc: chia thời lượng clip theo độ dài từng dòng (mỗi dòng còn có quãng nghỉ cố định). */
export function chantLineAt(lines: string[], t: number, d: number): number {
  if (!d) return -1;
  const w = lines.map((l) => l.length + 12);
  const total = w.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < w.length; i++) { acc += w[i]; if (t / d <= acc / total) return i; }
  return lines.length - 1;
}
