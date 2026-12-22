import { describe, expect, it } from 'vitest';
import { pickReview } from '../app/modules/m10-unit/review';
import { makeFind } from '../app/modules/m12-vocab/find';
import { validateActivity, type Activity } from '../app/modules/m06-games';

const item = (word: string, img = word) => ({ word, img, x: 0, y: 0, size: 62, ask: { text: `Find the ${word}!` } });
const find = (words: string[]): Activity => ({ id: 'find-1', type: 'find', scene: 'room', rounds: 5, items: words.map((w) => item(w)) });
const words = ['cat', 'dog', 'pig', 'cow', 'hen', 'fox', 'bee', 'ant', 'owl', 'bat', 'rat', 'yak'];

describe('Tìm hình trong rương ôn tập và Sổ từ', () => {
  it('rương ôn có đúng một lượt Tìm hình, không quá số câu tối đa', () => {
    const unit = (n: number) => ({ unit: n, steps: [{ kind: 'game', activities: [find(words), ...Array.from({ length: 5 }, (_, i) => ({ id: `q${i}`, type: 'listen', audio: 'a', choices: [{ img: 'a' }, { img: 'b' }], answer: 0 }) as Activity)] }] });
    const out = pickReview([1, 2, 3, 4].map(unit), 12);
    expect(out.length).toBe(12);
    expect(out.filter((a) => a.type === 'find').length).toBe(1);
  });
  it('Sổ từ: chỉ dùng từ con đã học, từ yếu được ưu tiên, ít hơn 6 từ thì chưa chơi', () => {
    const cards = words.map((w, i) => ({ wordId: w, box: i < 2 ? 5 : 0 }));
    const a = makeFind(cards, [...words.map((w) => item(w)), item('car'), item('pup', 'dog')])!;
    expect(validateActivity(a)).toEqual([]);
    expect(a.items.map((i) => i.word).sort()).toEqual(words.slice(2).sort());
    expect(makeFind(cards.slice(0, 5), words.map((w) => item(w)))).toBeNull();
  });
  it('Sổ từ: không xếp hai từ dễ nhầm cùng kệ, ưu tiên hình con đã học', () => {
    const all = [...words.slice(0, 6), 'hat', 'cap', 'toy'];
    const cards = all.map((w) => ({ wordId: w, box: 0, img: w === 'cat' ? 'mine' : w }));
    const a = makeFind(cards, [...all.map((w) => item(w)), item('cat', 'mine')])!;
    const got = a.items.map((i) => i.word);
    expect(got.filter((w) => w === 'hat' || w === 'cap').length).toBe(1);
    expect(got).not.toContain('toy');
    expect(a.items.find((i) => i.word === 'cat')!.img).toBe('mine');
  });
});
