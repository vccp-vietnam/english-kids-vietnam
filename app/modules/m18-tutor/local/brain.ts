/**
 * Tủ nghĩa từ của Thầy Mía: 20.000 từ, mỗi từ một vectơ int8 128 số (content/tutor/brain).
 * Chỉ nhân cộng số nguyên nên chạy tốt trên máy rẻ, không cần mạng, không cần AI lớn.
 */
export interface Brain {
  has(w: string): boolean;
  /** Độ gần nghĩa hai nhóm từ, -1..1 (từ thường gặp như "the" được tính nhẹ hơn). */
  sim(a: string[], b: string[]): number;
}

export const DIM = 128;

export function makeBrain(words: string[], vec: Int8Array): Brain {
  const ix = new Map(words.map((w, i) => [w, i]));
  const memo = new Map<string, Float32Array | null>();
  const mean = (ws: string[]): Float32Array | null => {
    const key = ws.join(' ');
    if (memo.has(key)) return memo.get(key)!;
    const out = new Float32Array(DIM);
    let any = false;
    for (const w of ws) {
      const i = ix.get(w);
      if (i == null) continue;
      any = true;
      let n = 0;
      for (let k = 0; k < DIM; k++) n += vec[i * DIM + k] ** 2;
      const s = i / (i + 100) / Math.sqrt(n || 1); // danh sách xếp theo độ thông dụng: từ càng hay gặp càng nhẹ
      for (let k = 0; k < DIM; k++) out[k] += vec[i * DIM + k] * s;
    }
    let n = 0;
    for (const x of out) n += x * x;
    const v = any && n > 0 ? out.map((x) => x / Math.sqrt(n)) : null;
    if (memo.size > 500) memo.clear();
    memo.set(key, v);
    return v;
  };
  return {
    has: (w) => ix.has(w),
    sim(a, b) {
      const x = mean(a), y = mean(b);
      if (!x || !y) return 0;
      let s = 0;
      for (let k = 0; k < DIM; k++) s += x[k] * y[k];
      return s;
    },
  };
}
