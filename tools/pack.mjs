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
/** Dấu bản quyền gắn vào mọi manifest và danh mục gói (xem BAN-QUYEN.md). */
const COPYRIGHT = '© 2026 Trần Sỹ Phúc – VietKids English · CC BY-NC-SA 4.0 · nghiêm cấm kinh doanh';
const REQUIRED = ['id', 'strand', 'level', 'title', 'version', 'sources'];
const errors = [];
const pending = new Set();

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
  const ttsFiles = new Set((meta.tts ?? []).map((t) => t.file));
  for (const t of meta.tts ?? []) if (!t.file || !t.text || !['pu', 'sam', 'narrator', 'mia'].includes(t.voice)) errors.push(`${rel}: dòng tts lỗi ${JSON.stringify(t)}`);
  // Gói có hàng trăm câu ngắn ("bundle": "v"): dồn v/*.mp3 vào một file v.bin để tải một lần; v.json = { mã câu: [vị trí, độ dài] }.
  const loose = meta.bundle ? join(dir, meta.bundle) + sep : null;
  if (loose) {
    const clips = existsSync(loose) ? readdirSync(loose).filter((f) => f.endsWith('.mp3')).sort() : [];
    const index = {}, bufs = [];
    let at = 0;
    for (const f of clips) { const b = readFileSync(join(loose, f)); index[f.slice(0, -4)] = [at, b.length]; bufs.push(b); at += b.length; }
    writeFileSync(join(dir, `${meta.bundle}.bin`), Buffer.concat(bufs));
    writeFileSync(join(dir, `${meta.bundle}.json`), JSON.stringify(index));
  }
  const files = walk(dir)
    .filter((f) => !f.endsWith('manifest.json') && !f.endsWith('pack.json') && !(loose && f.startsWith(loose)))
    .map((f) => {
      const buf = readFileSync(f);
      const path = relative(dir, f).split(sep).join('/');
      if (f.endsWith('.json')) {
        let data;
        try { data = JSON.parse(buf.toString('utf8')); } catch (e) { errors.push(`${rel}/${path} hỏng: ${e.message}`); }
        // Mọi hình / âm thanh được nhắc tới (kể cả lồng sâu) phải có thật.
        // Emoji thì bỏ qua; âm thanh chờ máy đọc (khai trong "tts") chỉ cảnh báo.
        const visit = (o, id) => {
          if (Array.isArray(o)) return o.forEach((x) => visit(x, id));
          if (!o || typeof o !== 'object') return;
          const myId = o.id ?? id;
          for (const k of ['img', 'audio', 'thing']) {
            const v = o[k];
            if (typeof v !== 'string' || !/\.(svg|png|jpe?g|webp|gif|mp3|m4a|ogg)$/i.test(v) || existsSync(join(dir, v))) continue;
            if (ttsFiles.has(v)) pending.add(`${rel}/${v}`);
            else errors.push(`${rel}/${path}: "${myId}" thiếu file ${v}`);
          }
          for (const v of Object.values(o)) if (v && typeof v === 'object') visit(v, myId);
        };
        if (data) visit(data);
      }
      return { path, bytes: buf.length, sha: createHash('sha256').update(buf).digest('hex').slice(0, 16) };
    })
    .sort((a, b) => a.path.localeCompare(b.path));
  const bytes = files.reduce((s, f) => s + f.bytes, 0);
  const { tts, ...pub } = meta;
  const manifest = { ...pub, path: rel, bytes, files, copyright: COPYRIGHT };
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  // Ảnh bìa hiện ở danh sách Unit: tranh màu nước của bài (t.webp nếu có, không thì tranh đầu tiên)
  const cover = ['img/t.webp', 'img/p01.webp'].find((c) => files.some((f) => f.path === c));
  packs.push({ id: meta.id, path: rel, strand: meta.strand, level: meta.level, title: meta.title, titleVi: meta.titleVi, version: meta.version, bytes, files: files.length, ...(cover ? { cover } : {}) });
}
const ids = packs.map((p) => p.id);
for (const id of ids) if (ids.indexOf(id) !== ids.lastIndexOf(id)) errors.push(`Trùng mã gói ${id}`);

if (errors.length) {
  console.error('❌ Nội dung có lỗi, không đóng gói:\n- ' + [...new Set(errors)].join('\n- '));
  process.exit(1);
}
packs.sort((a, b) => a.id.localeCompare(b.id));
writeFileSync(join(ROOT, 'index.json'), JSON.stringify({ generatedBy: 'tools/pack.mjs', copyright: COPYRIGHT, origin: 'https://vietkids-english.github.io/english-kids-vietnam/', packs }, null, 2) + '\n');
console.log(`✅ Đóng gói ${packs.length} gói nội dung`);
if (pending.size) console.log(`⏳ ${pending.size} file âm thanh đang chờ máy đọc (chạy quy trình "Sinh giọng đọc")`);
