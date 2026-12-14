import { describe, expect, it } from 'vitest';
import { reviewAfter, reviewUnits, pickReview, absolutize } from '../app/modules/m10-unit/review';

describe('Bài Review sau cụm Unit', () => {
  it('đúng vị trí theo sách Global Success', () => {
    expect(reviewAfter('g1')).toEqual([4, 8, 12, 16]);
    expect(reviewAfter('g3')).toEqual([5, 10, 15, 20]);
    expect(reviewUnits('g2', 2)).toEqual([5, 6, 7, 8]);
    expect(reviewUnits('g5', 4)).toEqual([16, 17, 18, 19, 20]);
  });
  it('lấy đều các Unit, bỏ nói và thẻ lật, id không trùng', () => {
    const a = (id: string, type: string) => ({ id, type } as any);
    const u = (n: number) => ({ unit: n, steps: [
      { kind: 'vocab', activities: [a('f', 'flashcard')] }, { kind: 'speak', activities: [a('s', 'speak')] },
      { kind: 'game', activities: [a('g1', 'choice'), a('g2', 'match')] }, { kind: 'phonics', activities: [a('p1', 'listen')] },
    ] });
    const r = pickReview([u(1), u(2), u(3)], 6);
    expect(r).toHaveLength(6);
    expect(new Set(r.map((x) => x.id)).size).toBe(6);
    expect(r.every((x) => x.type !== 'speak' && x.type !== 'flashcard')).toBe(true);
    for (const n of [1, 2, 3]) expect(r.filter((x) => x.id.startsWith(`u${n}-`))).toHaveLength(2);
  });
  it('đổi đường dẫn tệp sang gói gốc, giữ chữ và emoji', () => {
    const x = absolutize({ audio: 'audio/w-cat.mp3', img: '🐱', word: 'cat', choices: [{ img: 'img/a.png' }] }, (m) => '/p/' + m);
    expect(x).toEqual({ audio: '/p/audio/w-cat.mp3', img: '🐱', word: 'cat', choices: [{ img: '/p/img/a.png' }] });
  });
});
