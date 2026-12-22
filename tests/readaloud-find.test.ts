import { describe, expect, it } from 'vitest';
import { pageStars, tokenMarks } from '../app/modules/m15-library/readaloud';
import { bestMatch } from '../app/modules/m03-speech';

describe('Bé đọc lại (mục 16)', () => {
  it('tô đúng chữ khi câu có rút gọn', () => {
    const line = "He can't get out.";
    const m = tokenMarks(line, bestMatch(["he can't get"], line, 'easy').words);
    expect(m.map((w) => [w.text, w.ok])).toEqual([['He', true], ["can't", true], ['get', true], ['out.', false]]);
  });
  it('số sao theo tỉ lệ từ đúng', () => {
    expect([pageStars([1, 1]), pageStars([1, 0.5]), pageStars([0.5, 0.4]), pageStars([0, 0])]).toEqual([3, 2, 1, 0]);
  });
});
