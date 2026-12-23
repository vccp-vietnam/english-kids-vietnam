import { describe, it, expect } from 'vitest';
import { chantImages, sayAlong } from '../app/modules/m10-unit/lively';

describe('bài sinh động (bước 4)', () => {
  it('chant: mỗi dòng có một ảnh, ưu tiên ảnh khai tay, rồi ảnh từ vựng, rồi 🎵', () => {
    const chant = { audio: 'a.mp3', lines: ['I love my cat!', 'Hello there!', 'Dogs run fast'], imgs: [undefined, '🌟'] } as any;
    const words = [{ word: 'cat', vi: 'mèo', img: '🐱' }, { word: 'dog', vi: 'chó', img: '🐶' }];
    expect(chantImages(chant, words)).toEqual(['🐱', '🌟', '🐶']);
    expect(chantImages({ audio: 'a', lines: ['La la la'] }, words)).toEqual(['🎵']);
  });
  it('bé nói thêm: bỏ dấu cuối câu, tối đa 4 lượt, id không trùng', () => {
    const a = sayAlong(['A one!', 'B two?', 'C', 'D', 'E'], 'c');
    expect(a).toHaveLength(4);
    expect(a[0].say).toBe('A one');
    expect(new Set(a.map((x) => x.id)).size).toBe(4);
  });
});
