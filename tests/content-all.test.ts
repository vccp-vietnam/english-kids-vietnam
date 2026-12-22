import { describe, it, expect } from 'vitest';
import { checkPack } from './lesson-pack';
import { UNITS } from '../app/modules/m10-unit/units';

/** Mọi Unit đã gắn gói đều phải hợp lệ (sinh từ tools/gen/english.py). */
describe('Toàn bộ Unit tiếng Anh', () => {
  for (const [g, list] of Object.entries(UNITS)) {
    for (const u of list ?? []) {
      if (!u.pack) continue;
      it(`${g} Unit ${u.n} · ${u.title}`, () => {
        const L = checkPack(`content/english/${u.pack}/`);
        expect(L.id).toBe(`${g}-u${u.n}`);
        expect(L.steps.map((s) => s.kind).filter((k) => k !== 'listening' && k !== 'reading' && k !== 'writing' && k !== 'grammar')).toEqual(['warmup', 'vocab', 'patterns', 'phonics', 'speak', 'game']); // reading/writing: mẫu bước 5
        for (const s of L.steps) for (const a of s.activities ?? []) {
          if (a.type === 'listen' || a.type === 'choice') expect(a.answer, a.id).toBeLessThan(a.choices.length);
        }
      });
    }
  }
});

import { readFileSync } from 'node:fs';
import { validateActivity } from '../app/modules/m06-games/types';
import { TOPICS, type KLesson } from '../app/modules/m09-kinder/data';

describe('Toàn bộ chủ đề Mầm non', () => {
  for (const t of TOPICS) {
    if (!t.pack) continue;
    it(`${t.en}`, () => {
      const dir = `content/preschool/${t.pack}/`;
      const read = (f: string) => JSON.parse(readFileSync(dir + f, 'utf8'));
      const L: KLesson = read('lesson.json');
      const tts = new Set((read('pack.json').tts ?? []).map((x: any) => x.file));
      expect(L.steps.map((s) => s.kind)).toEqual(['listen', 'repeat', 'move', 'play']);
      for (const s of L.steps) if (s.kind !== 'move') for (const a of s.activities) expect(validateActivity(a), a.id).toEqual([]);
      const files: string[] = [];
      const walk = (x: any) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) k === 'audio' && typeof v === 'string' ? files.push(v) : walk(v); };
      walk(L); walk(read('listening.json'));
      for (const f of files) expect(tts.has(f), f).toBe(true);
    });
  }
});

import { CURRICULUM } from '../app/modules/m11-math/curriculum';

describe('Toàn bộ bài Toán tiếng Anh', () => {
  for (const [g, list] of Object.entries(CURRICULUM)) {
    for (const t of list) {
      if (!t.pack) continue;
      it(`${g} · ${t.en}`, () => {
        const L = checkPack(`content/math/${t.pack}/`);
        expect(L.strand).toBe('C');
        expect(L.grade).toBe(g);
        expect(L.steps.map((s) => s.kind)).toEqual(['warmup', 'terms', 'patterns', 'practice', 'problem', 'speak']);
      });
    }
  }
});

describe('chant đọc chậm, ngắt nhịp từng dòng', () => {
  it('mọi chant có pause và mỗi dòng một câu', async () => {
    const fs = await import('node:fs');
    const glob = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? glob(`${d}/${e.name}`) : e.name === 'pack.json' ? [`${d}/${e.name}`] : []);
    for (const f of glob('content')) {
      for (const t of JSON.parse(fs.readFileSync(f, 'utf8')).tts ?? []) {
        if (!/chant/.test(t.file)) continue;
        expect(t.pause, f).toBeGreaterThan(0);
        expect(t.speed, f).toBeLessThanOrEqual(0.8);
        expect(t.text.split('\n').length, f).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it('tô sáng dòng theo thời gian', async () => {
    const { chantLineAt } = await import('../app/modules/m10-unit/player');
    const L = ['aaaa', 'bbbb', 'cccc', 'dddd'];
    expect(chantLineAt(L, 0, 0)).toBe(-1);
    expect(chantLineAt(L, 0.1, 8)).toBe(0);
    expect(chantLineAt(L, 5, 8)).toBe(2);
    expect(chantLineAt(L, 8, 8)).toBe(3);
  });
});
