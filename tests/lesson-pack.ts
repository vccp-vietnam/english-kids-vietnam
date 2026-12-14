import { expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { validateActivity } from '../app/modules/m06-games/types';
import { validateLesson, type Lesson7 } from '../app/modules/m10-unit/types';

/** Kiểm tra gói bài 7 bước: hoạt động hợp lệ, mọi audio có lệnh máy đọc. */
export function checkPack(dir: string) {
  const L: Lesson7 = JSON.parse(readFileSync(dir + 'lesson.json', 'utf8'));
  const pack = JSON.parse(readFileSync(dir + 'pack.json', 'utf8'));
  const tts = new Set((pack.tts ?? []).map((t: any) => t.file));
  expect(validateLesson(L)).toEqual([]);
  for (const s of L.steps) for (const a of s.activities ?? []) expect(validateActivity(a), a.id).toEqual([]);
  const files: string[] = [];
  const walk = (x: any) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) k === 'audio' && typeof v === 'string' ? files.push(v) : walk(v); };
  walk(L);
  for (const f of files) expect(tts.has(f), f).toBe(true);
  return L;
}

