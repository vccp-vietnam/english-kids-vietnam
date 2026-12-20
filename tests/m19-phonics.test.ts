import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { lookalike, STAGES } from '../app/modules/m19-phonics/data';

const dir = join(process.cwd(), 'content/phonics/ph-1');
const pack = JSON.parse(readFileSync(join(dir, 'pack.json'), 'utf8'));
const lesson = JSON.parse(readFileSync(join(dir, 'lesson.json'), 'utf8'));
const files = new Set<string>(pack.tts.map((t: { file: string }) => t.file));

describe('M19 Phonics chặng 1', () => {
  it('mỗi âm có file âm, từ mẫu và nét tô', () => {
    expect(lesson.letters.map((l: { l: string }) => l.l).join('')).toBe('satpin');
    for (const l of lesson.letters) {
      expect(files.has(`audio/s-${l.l}.mp3`)).toBe(true);
      expect(files.has(`audio/w-${l.word}.mp3`)).toBe(true);
      expect(l.strokes.length).toBeGreaterThan(0);
      expect(l.word.startsWith(l.l)).toBe(true);
    }
  });
  it('từ ghép âm và từ không nghĩa chỉ dùng âm đã học, đều có audio', () => {
    const learned = new Set(lesson.letters.map((l: { l: string }) => l.l));
    for (const w of [...lesson.blends.map((b: { w: string }) => b.w), ...lesson.nonsense]) {
      expect([...w].every((c) => learned.has(c))).toBe(true);
      expect(files.has(`audio/w-${w}.mp3`)).toBe(true);
    }
    for (const w of lesson.nonsense) expect(lesson.blends.some((b: { w: string }) => b.w === w)).toBe(false);
  });
  it('đáp án nhiễu của từ lạ khác từ gốc', () => {
    for (const w of lesson.nonsense) expect(lookalike(w)).not.toBe(w);
  });
  it('có 5 chặng, chặng 1 có gói', () => { expect(STAGES.length).toBe(5); expect(STAGES[0].pack).toBe('ph-1'); });
});
