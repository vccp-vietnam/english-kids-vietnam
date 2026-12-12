import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function run(csv: string, pack: object, files: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'vk-'));
  writeFileSync(join(dir, 'sources.csv'), csv);
  mkdirSync(join(dir, 'p1'));
  writeFileSync(join(dir, 'p1', 'pack.json'), JSON.stringify(pack));
  for (const [k, v] of Object.entries(files)) writeFileSync(join(dir, 'p1', k), v);
  const r = spawnSync('node', ['tools/pack.mjs'], { env: { ...process.env, VK_CONTENT: dir + '/' }, encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr, dir };
}
const HEAD = 'id,title,author,license,url,checked\n';
const OK_SRC = HEAD + 's1,Tranh,Tác giả,cc-by,https://x.org,2026-12-12\n';
const PACK = { id: 'p1', strand: 'A', level: 'k', title: 'T', version: '1.0.0', sources: ['s1'] };

describe('Công cụ đóng gói nội dung', () => {
  it('gói hợp lệ: sinh manifest và index', () => {
    const r = run(OK_SRC, PACK, { 'words.json': '[{"id":"cat","en":"cat"}]' });
    expect(r.code).toBe(0);
    const m = JSON.parse(readFileSync(join(r.dir, 'p1', 'manifest.json'), 'utf8'));
    expect(m.files.map((f: any) => f.path)).toEqual(['words.json']);
    expect(JSON.parse(readFileSync(join(r.dir, 'index.json'), 'utf8')).packs[0].id).toBe('p1');
  });
  it('giấy phép NC bị chặn', () => {
    const r = run(HEAD + 's1,Tranh,Ai đó,cc-by-nc,https://x.org,2026-12-12\n', PACK);
    expect(r.code).toBe(1);
    expect(r.out).toContain('NC');
  });
  it('giấy phép lạ bị chặn', () => {
    expect(run(HEAD + 's1,Tranh,Ai đó,all-rights-reserved,https://x.org,2026-12-12\n', PACK).code).toBe(1);
  });
  it('nguồn không có trong sổ nguồn bị chặn', () => {
    const r = run(OK_SRC, { ...PACK, sources: ['khong-co'] });
    expect(r.code).toBe(1);
    expect(r.out).toContain('khong-co');
  });
  it('thiếu trường bắt buộc, từ trỏ tới hình không có, JSON hỏng', () => {
    const { version, ...noVer } = PACK;
    const r = run(OK_SRC, noVer, { 'words.json': '[{"id":"cat","img":"img/cat.svg"}]', 'bad.json': '{' });
    expect(r.code).toBe(1);
    expect(r.out).toContain('version');
    expect(r.out).toContain('img/cat.svg');
    expect(r.out).toContain('bad.json');
  });
});
