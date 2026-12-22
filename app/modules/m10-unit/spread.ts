export interface Box { x: number; y: number; w: number; h: number }

/** Đẩy các ô (tâm x, y; px) ra khỏi nhau tới khi cách ít nhất `gap`, vẫn nằm trong khung W×H. Ô `fixed` đứng yên. */
export function spread(boxes: Box[], W: number, H: number, fixed = 0, gap = 3): Box[] {
  const b = boxes.map((o) => ({ ...o }));
  for (let round = 0; round < 200; round++) {
    let moved = false;
    for (let i = 0; i < b.length; i++)
      for (let j = i + 1; j < b.length; j++) {
        const p = b[i], q = b[j];
        const ox = (p.w + q.w) / 2 + gap - Math.abs(p.x - q.x), oy = (p.h + q.h) / 2 + gap - Math.abs(p.y - q.y);
        if (ox <= 0.5 || oy <= 0.5) continue;
        moved = true;
        const k = ox < oy ? 'x' : 'y', d = Math.min(ox, oy) * (p[k] <= q[k] ? 1 : -1);
        if (i === fixed) q[k] += d; else { p[k] -= d / 2; q[k] += d / 2; }
      }
    b.forEach((o, i) => { if (i !== fixed) { o.x = Math.min(W - o.w / 2, Math.max(o.w / 2, o.x)); o.y = Math.min(H - o.h / 2, Math.max(o.h / 2, o.y)); } });
    if (!moved) break;
  }
  return b;
}
