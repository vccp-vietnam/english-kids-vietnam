import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { TOPICS, type KLesson, type Track } from '../app/modules/m09-kinder/data';
import { validateActivity } from '../app/modules/m06-games/types';

const dir = 'content/preschool/k-animals/';
const read = (f: string) => JSON.parse(readFileSync(dir + f, 'utf8'));
const lesson: KLesson = read('lesson.json');
const tracks: Track[] = read('listening.json');
const pack = read('pack.json');
const tts = new Set((pack.tts ?? []).map((t: any) => t.file));

describe('M9 Mầm non', () => {
  it('đủ 12 chủ đề TT50, Animals có gói', () => {
    expect(TOPICS).toHaveLength(12);
    expect(TOPICS.find((t) => t.id === 'animals')?.pack).toBe('k-animals');
  });
  it('bài có đúng 4 bước nghe – nhại – vận động – chơi', () => {
    expect(lesson.steps.map((s) => s.kind)).toEqual(['listen', 'repeat', 'move', 'play']);
    expect(lesson.parentTip.length).toBeGreaterThan(40);
  });
  it('mọi hoạt động hợp lệ', () => {
    for (const s of lesson.steps) if (s.kind !== 'move') for (const a of s.activities) expect(validateActivity(a), a.id).toEqual([]);
  });
  it('mọi file âm thanh đều có lệnh cho máy đọc', () => {
    const files: string[] = [];
    const walk = (x: any) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) k === 'audio' && typeof v === 'string' ? files.push(v) : walk(v); };
    walk(lesson); walk(tracks);
    expect(files.length).toBeGreaterThan(10);
    for (const f of files) expect(tts.has(f), f).toBe(true);
  });
  it('vận động có lời đọc + kiểu chuyển động', () => {
    const mv = lesson.steps.find((s) => s.kind === 'move')!;
    expect(mv.kind === 'move' && mv.tpr.length).toBeGreaterThanOrEqual(4);
  });
});
