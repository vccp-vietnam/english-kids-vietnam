#!/usr/bin/env node
/**
 * Kiểm tra + đóng gói nội dung (chạy trước mỗi lần build).
 * - Mỗi thư mục có pack.json là một gói. Sinh manifest.json (danh sách file, dung lượng, mã kiểm tra).
 * - Sinh content/index.json (danh sách gói).
 * - Báo lỗi và dừng nếu: thiếu trường bắt buộc, nguồn không có trong sources.csv,
 *   giấy phép ngoài danh sách cho phép, có chữ NC, file JSON hỏng, từ trỏ tới file không có.
 */
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = process.env.VK_CONTENT ?? new URL('../content/', import.meta.url).pathname;
const ALLOWED = ['self', 'public-domain', 'cc0', 'cc-by', 'cc-by-sa', 'apache-2.0', 'suno-pro'];
const REQUIRED = ['id', 'strand', 'level', 'title', 'version', 'sources'];
const errors = [];

const sources = new Map();
const csv = readFileSync(join(ROOT, 'sources.csv'), 'utf8').trim().split(/\r?\n/);
const head = csv.shift().split(',');
for (const line of csv) {
  const cells = line.split(',');
  const row = Object.fromEntries(head.map((h, i) => [h, (cells[i] ?? '').trim()]));
  const lic = row.license.toLowerCase();
  if (/(^|-)nc(-|$)/.test(lic)) errors.push(`sources.csv: ${row.id} có giấy phép NC (cấm dùng thương mại)`);
  else if (!ALLOWED.includes(lic)) errors.push(`sources.csv: ${row.id} giấy phép "${row.license}" không nằm trong danh sách cho phép`);
  for (const k of head) if (!row[k]) errors.push(`sources.csv: ${row.id || '(dòng trống mã)'} thiếu ${k}`);
  sources.set(row.id, row);
}

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const packs = [];
for (const file of walk(ROOT).filter((f) => f.endsWith(`${sep}pack.json`))) {
  const dir = file.slice(0, -'pack.json'.length);
  const rel = relative(ROOT, dir).split(sep).join('/');
  let meta;
  try { meta = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { errors.push(`${rel}/pack.json hỏng: ${e.message}`); continue; }
  for (const k of REQUIRED) if (meta[k] == null) errors.push(`${rel}: pack.json thiếu "${k}"`);
  for (const s of meta.sources ?? []) if (!sources.has(s)) errors.push(`${rel}: nguồn "${s}" không có trong sources.csv`);
  const files = walk(dir)
    .filter((f) => !f.endsWith('manifest.json') && !f.endsWith('pack.json'))
    .map((f) => {
      const buf = readFileSync(f);
      const path = relative(dir, f).split(sep).join('/');
      if (f.endsWith('.json')) {
        try {
          const data = JSON.parse(buf.toString('utf8'));
          // Từ / bài nghe trỏ tới hình, âm thanh phải có thật
          for (const item of Array.isArray(data) ? data : [])
            for (const k of ['img', 'audio'])
              if (item[k] && !existsSync(join(dir, item[k]))) errors.push(`${rel}/${path}: "${item.id}" thiếu file ${item[k]}`);
        } catch (e) { errors.push(`${rel}/${path} hỏng: ${e.message}`); }
      }
      return { path, bytes: buf.length, sha: createHash('sha256').update(buf).digest('hex').slice(0, 16) };
    })
    .sort((a, b) => a.path.localeCompare(b.path));
  const bytes = files.reduce((s, f) => s + f.bytes, 0);
  const manifest = { ...meta, path: rel, bytes, files };
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  packs.push({ id: meta.id, path: rel, strand: meta.strand, level: meta.level, title: meta.title, titleVi: meta.titleVi, version: meta.version, bytes, files: files.length });
}
const ids = packs.map((p) => p.id);
for (const id of ids) if (ids.indexOf(id) !== ids.lastIndexOf(id)) errors.push(`Trùng mã gói ${id}`);

if (errors.length) {
  console.error('❌ Nội dung có lỗi, không đóng gói:\n- ' + [...new Set(errors)].join('\n- '));
  process.exit(1);
}
packs.sort((a, b) => a.id.localeCompare(b.id));
writeFileSync(join(ROOT, 'index.json'), JSON.stringify({ generatedBy: 'tools/pack.mjs', packs }, null, 2) + '\n');
console.log(`✅ Đóng gói ${packs.length} gói nội dung`);
