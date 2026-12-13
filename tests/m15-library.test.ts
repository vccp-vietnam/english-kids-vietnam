import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { flatten, wordAt, validateStory, type Story } from '../app/modules/m15-library/types';
import { STORIES } from '../app/modules/m15-library/stories.gen';

const load = (id: string): Story => JSON.parse(readFileSync(`content/library/${id}/story.json`, 'utf8'));

describe('M15 Thư viện truyện', () => {
  it('danh mục khớp gói nội dung, đủ mọi cấp độ', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(18);
    for (const g of ['k', 'g1', 'g2', 'g3', 'g4', 'g5']) expect(STORIES.some((s) => s.level === g)).toBe(true);
    for (const m of STORIES) {
      expect(existsSync(`content/library/${m.id}/pack.json`)).toBe(true);
      const s = load(m.id);
      expect(s.pack).toBe(m.pack);
      expect(s.pages.length).toBe(m.pages);
    }
  });

  it('mọi truyện hợp lệ: câu có nghĩa + tiếng, có bài học, 3 câu hỏi đáp án đúng chỗ', () => {
    for (const m of STORIES) {
      const s = load(m.id);
      expect(validateStory(s)).toEqual([]);
      for (const q of s.quiz) {
        if (q.type !== 'choice') throw new Error('chỉ dùng dạng choice');
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.choices.length);
        expect(q.audio && q.prompt && q.promptVi).toBeTruthy();
      }
    }
  });

  it('mọi file tiếng được khai trong tts của gói (để máy sinh giọng)', () => {
    for (const m of STORIES) {
      const s = load(m.id);
      const pack = JSON.parse(readFileSync(`content/library/${m.id}/pack.json`, 'utf8'));
      const files = new Set(pack.tts.map((t: any) => t.file));
      const used = [s.titleAudio, s.moral.audio, ...s.words.map((w) => w.audio), ...s.pages.flatMap((p) => p.lines.map((l) => l.audio)), ...s.quiz.map((q) => q.audio)];
      for (const f of used) expect(files.has(f), `${m.id}: ${f}`).toBe(true);
      for (const t of pack.tts) expect(t.speed).toBeLessThanOrEqual(0.9); // đọc chậm cho bé
    }
  });

  it('câu ngắn hợp với trẻ: Mầm non – lớp 2 tối đa 16 từ/câu, lớp 3–5 tối đa 22 từ', () => {
    for (const m of STORIES) {
      const max = ['k', 'g1', 'g2'].includes(m.level) ? 16 : 22;
      for (const p of load(m.id).pages) for (const l of p.lines) expect(l.en.split(/\s+/).length, `${m.id}: ${l.en}`).toBeLessThanOrEqual(max);
    }
  });

  it('trải phẳng: tên truyện → các câu → bài học', () => {
    const s = load('fox-grapes');
    const it = flatten(s);
    expect(it[0].kind).toBe('title');
    expect(it[it.length - 1].kind).toBe('moral');
    expect(it.filter((x) => x.kind === 'line').length).toBe(s.pages.reduce((a, p) => a + p.lines.length, 0));
    expect(it[1]).toMatchObject({ page: 0, line: 0 });
  });

  it('tô sáng từng từ theo thời gian phát', () => {
    const t = 'The fox is hungry.';
    expect(wordAt(t, 0.1, 2)).toBe(-1); // còn trong khoảng lặng đầu
    expect(wordAt(t, 0.25, 2)).toBe(0);
    expect(wordAt(t, 1.0, 2)).toBeGreaterThan(0);
    expect(wordAt(t, 1.95, 2)).toBe(3);
    expect(wordAt(t, 1, 0)).toBe(-1);
  });
});

import { layoutArt } from '../app/modules/m15-library/scene';
describe('M15 tranh minh họa', () => {
  it('đặt hình trong khung, bong bóng trên đầu hình trước, hình trời ở trên', () => {
    const sp = layoutArt('👴 ~💪 🥕+ ^✨', 'field');
    expect(sp.map((s) => s.kind)).toEqual(['ground', 'bubble', 'ground', 'sky']);
    expect(sp[2].size).toBeGreaterThan(sp[0].size); // + to hơn
    expect(sp[1].y).toBeLessThan(sp[0].y);
    expect(sp[3].y).toBeLessThan(120);
  });
  it('mọi trang của mọi truyện: hình không tràn khung 400×250', () => {
    for (const m of STORIES) for (const p of load(m.id).pages) {
      expect(p.scene).toBeTruthy();
      for (const s of layoutArt(p.art, p.scene)) {
        expect(s.x - s.size * 0.5, `${m.id}: ${p.art}`).toBeGreaterThanOrEqual(-2);
        expect(s.x + s.size * 0.5, `${m.id}: ${p.art}`).toBeLessThanOrEqual(402);
        expect(s.y - s.size, `${m.id}: ${p.art}`).toBeGreaterThanOrEqual(-10);
      }
    }
  });
});

import { storyOfDay } from '../app/modules/m15-library/types';
describe('M15 kệ theo bộ sách', () => {
  it('có sách tập đọc (bậc đọc) cho Mầm non – lớp 2 và truyện nề nếp tự sáng tác', () => {
    for (const g of ['k', 'g1', 'g2']) expect(STORIES.some((s) => s.level === g && s.series === 'reader' && s.step)).toBe(true);
    expect(STORIES.filter((s) => s.series === 'values').length).toBeGreaterThanOrEqual(12);
    // Sách tập đọc: mỗi trang đúng một câu.
    for (const m of STORIES.filter((s) => s.series === 'reader')) for (const p of load(m.id).pages) expect(p.lines.length, m.id).toBe(1);
  });
  it('truyện hôm nay: đúng cấp, ưu tiên truyện chưa đọc, đổi theo ngày', () => {
    const a = storyOfDay(STORIES, 'k', () => false, 1)!;
    expect(a.level).toBe('k');
    const b = storyOfDay(STORIES, 'k', () => false, 2)!;
    expect(b.id).not.toBe(a.id);
    const unread = STORIES.find((s) => s.level === 'g1')!;
    expect(storyOfDay(STORIES, 'g1', (s) => s.id !== unread.id, 7)!.id).toBe(unread.id);
  });
});

import { compactForLevel } from '../app/modules/m15-library/types';
describe('M15 truyện dài lớp 3–5', () => {
  it('lớp 3–5 gộp trang (ít tranh, nhiều chữ), lớp 1–2 giữ nguyên', () => {
    const g4 = load('ugly-duckling');
    const c = compactForLevel(g4);
    expect(c.pages.length).toBe(Math.ceil(g4.pages.length / 3));
    expect(c.pages.flatMap((p) => p.lines)).toEqual(g4.pages.flatMap((p) => p.lines));
    const g1 = load('lion-mouse');
    expect(compactForLevel(g1).pages.length).toBe(g1.pages.length);
  });
});
