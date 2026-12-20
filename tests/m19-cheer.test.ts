import { describe, expect, it } from 'vitest';
import { PRAISE, pickPraise } from '../app/modules/m19-cheer/cheer';
import { partOfDay } from '../app/modules/m19-cheer/greeting';
import { pickReward } from '../app/modules/m19-cheer/fx';
import { ALL_STICKERS } from '../app/modules/m19-cheer/stickers';
import pack from '../content/ui/praise/pack.json';

describe('M19 khen, chào, thưởng', () => {
  it('có ≥10 câu khen, đúng liên tiếp 3 lần thì "You\'re a star!"', () => {
    expect(PRAISE.length).toBeGreaterThanOrEqual(10);
    expect(pickPraise(3)[1]).toBe("You're a star!");
    expect(pickPraise(6)[1]).toBe("You're a star!");
    expect(pickPraise(1)[1]).not.toBe("You're a star!");
  });
  it('mọi câu khen và lời chào đều có trong pack giọng đọc', () => {
    const files = new Set(pack.tts.map((t) => t.file));
    for (const [k] of PRAISE) expect(files.has(`audio/${k}.mp3`)).toBe(true);
    for (const k of ['p-star', 'p-try', 'g-morning', 'g-afternoon', 'g-evening', 'g-todayis', 'g-learning', 'g-welcome', 'd-monday', 'd-sunday', 'u-g3-1', 'u-k-animals']) expect(files.has(`audio/${k}.mp3`)).toBe(true);
  });
  it('lời chào dùng một giọng, tên Unit không có dấu chấm (tránh khoảng lặng dài)', () => {
    const g = pack.tts.filter((t) => /^audio\/(g-|d-)/.test(t.file) && t.file !== 'audio/g-big.mp3');
    expect(new Set(g.map((t) => t.voice)).size).toBe(1);
    for (const t of pack.tts.filter((t) => t.file.startsWith('audio/u-'))) expect(t.text).not.toMatch(/\./);
  });
  it('chào theo buổi', () => {
    expect([partOfDay(8), partOfDay(13), partOfDay(20)]).toEqual(['morning', 'afternoon', 'evening']);
  });
  it('thưởng không lặp liền nhau, bài lớn thì thưởng to', () => {
    for (let i = 0; i < 50; i++) expect(pickReward(2, false, 'box')).not.toBe('box');
    for (let i = 0; i < 50; i++) expect(['cup', 'laurel', 'box', 'fireworks']).toContain(pickReward(3, true));
    expect(new Set(ALL_STICKERS).size).toBe(ALL_STICKERS.length);
  });
});
