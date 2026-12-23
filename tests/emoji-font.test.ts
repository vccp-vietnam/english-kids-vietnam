import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const NEW: [number, number][] = [[0x1f6d5, 0x1f6df], [0x1f6fa, 0x1f6ff], [0x1f7e0, 0x1f7f0], [0x1f90c, 0x1f90f], [0x1f93f, 0x1f93f], [0x1f971, 0x1f972], [0x1f977, 0x1f979],
  [0x1f97b, 0x1f97b], [0x1f9a3, 0x1f9af], [0x1f9ba, 0x1f9bf], [0x1f9c3, 0x1f9cf], [0x1fa70, 0x1faff]];
const isNew = (c: number) => NEW.some(([a, b]) => c >= a && c <= b);

describe('Phông emoji cho máy Android cũ', () => {
  it('có đủ mọi emoji đời mới app đang dùng (thiếu thì chạy lại tools/gen/emoji_font.py)', () => {
    const css = readFileSync(join(root, 'app/ui/emoji.css'), 'utf8');
    const have = new Set([...css.matchAll(/U\+([0-9A-F]+)/g)].map((m) => parseInt(m[1], 16)));
    const miss = new Set<string>();
    for (const [dir, re] of [['content', /\.json$/], ['app', /\.tsx?$/]] as const)
      for (const f of readdirSync(join(root, dir), { recursive: true }) as string[])
        if (re.test(f)) for (const ch of readFileSync(join(root, dir, f), 'utf8')) if (isNew(ch.codePointAt(0)!) && !have.has(ch.codePointAt(0)!)) miss.add(ch);
    expect([...miss]).toEqual([]);
  }, 30000);
});
