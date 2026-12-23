#!/usr/bin/env node
/**
 * Giảm dung lượng trang đăng (GitHub Pages ≤ 1 GB): gói nội dung ở /beta/ y hệt bản chính
 * (cùng manifest.json) thì xóa bản sao trong beta và trỏ danh mục gói của beta sang gói của bản chính.
 * Dùng: node tools/dedupe-beta.mjs <thư mục site>   (site/content = bản chính, site/beta/content = bản thử)
 * Bản chính không bị đổi gì. Bỏ qua gói mà mã app gọi thẳng theo đường dẫn cố định (tutor/, gói ui/praise, Unit lớp 5 của Thầy Mía).
 */
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const site = process.argv[2];
if (!site) { console.error('Thiếu thư mục site'); process.exit(1); }
const main = join(site, 'content'), beta = join(site, 'beta', 'content');
if (!existsSync(join(beta, 'index.json')) || !existsSync(join(main, 'index.json'))) { console.log('Không có đủ hai bản, bỏ qua'); process.exit(0); }

/** Gói app gọi thẳng theo đường dẫn, không qua danh mục: phải giữ bản riêng. */
const PINNED = [/^tutor\//, /^ui\//, /^english\/g5-/];
const idx = JSON.parse(readFileSync(join(beta, 'index.json'), 'utf8'));
let n = 0, bytes = 0;
for (const p of idx.packs) {
  if (PINNED.some((r) => r.test(p.path))) continue;
  const a = join(main, p.path, 'manifest.json'), b = join(beta, p.path, 'manifest.json');
  if (!existsSync(a) || !existsSync(b)) continue;
  if (JSON.stringify(JSON.parse(readFileSync(a, 'utf8'))) !== JSON.stringify(JSON.parse(readFileSync(b, 'utf8')))) continue;
  rmSync(join(beta, p.path), { recursive: true, force: true });
  p.path = `../../content/${p.path}`;
  n++; bytes += p.bytes ?? 0;
}
writeFileSync(join(beta, 'index.json'), JSON.stringify(idx));
console.log(`Dùng chung ${n} gói với bản chính (khoảng ${(bytes / 1048576).toFixed(0)} MB không chép lại).`);
