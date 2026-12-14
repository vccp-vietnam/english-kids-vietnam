/** A3 · Chặn mã lạ: chính sách CSP không được nới lỏng, mã nguồn không chèn HTML thô. */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
// @ts-ignore: file .mjs dùng chung với vite.config
import { cspFor } from '../tools/security.mjs';

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

describe('A3 chặn mã lạ', () => {
  const csp: string = cspFor("sha256-abc");
  it('CSP chỉ cho chạy mã của app', () => {
    expect(csp).toContain("script-src 'self' 'sha256-abc'");
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("require-trusted-types-for 'script'");
  });
  it('chỉ kết nối ra ngoài tới máy nhận Góp ý', () => {
    const connect = csp.split('; ').find((d) => d.startsWith('connect-src'))!;
    expect(connect.split(' ').slice(1).sort()).toEqual(["'self'", 'https://script.google.com', 'https://script.googleusercontent.com']);
  });
  it('không dùng innerHTML, eval, new Function trong mã app', () => {
    const bad = walk('app').concat(walk('lab'))
      .filter((f) => /\.(ts|tsx)$/.test(f))
      .filter((f) => /dangerouslySetInnerHTML|\.innerHTML\s*=|insertAdjacentHTML|\beval\(|new Function\(|document\.write/.test(readFileSync(f, 'utf8')));
    expect(bad).toEqual([]);
  });
});
