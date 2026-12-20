// (a) Soát nội dung tĩnh so với chương trình. Đọc content/*/*/lesson.json và content/library/*/story.json.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const rules = require('./rules.json');
const rd = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const dirs = (d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((x) => fs.statSync(path.join(d, x)).isDirectory()).sort() : []);

function run() {
  const checks = [], stats = {};
  const L = rules.levels;
  for (const k of Object.keys(L)) stats[k] = { name: L[k], units: 0, steps: {}, words: 0, types: {}, lessons: [] };
  for (const strand of ['english', 'preschool']) {
    for (const d of dirs(path.join(ROOT, 'content', strand))) {
      const f = path.join(ROOT, 'content', strand, d, 'lesson.json');
      if (!fs.existsSync(f)) continue;
      const les = rd(f), g = les.grade || les.level;
      if (!stats[g]) continue;
      const s = stats[g]; s.units++;
      const kinds = (les.steps || []).map((x) => x.kind);
      kinds.forEach((x) => (s.steps[x] = (s.steps[x] || 0) + 1));
      let words = (les.words || []).length;
      if (!words) { const au = new Set(); (les.steps || []).forEach((st) => (st.activities || []).forEach((a) => a.audio && au.add(a.audio))); words = au.size; }
      s.words += words;
      (les.steps || []).forEach((st) => (st.activities || []).forEach((a) => (s.types[a.type] = (s.types[a.type] || 0) + 1)));
      s.lessons.push({ id: les.id, dir: d, steps: kinds.length, kinds, words, steps_raw: les.steps || [] });
    }
  }
  const lib = [];
  for (const d of dirs(path.join(ROOT, 'content', 'library'))) {
    const f = path.join(ROOT, 'content', 'library', d, 'story.json');
    if (fs.existsSync(f)) lib.push(rd(f));
  }
  const add = (id, name, sev, pass, detail) => checks.push({ part: 'a', id, name, sev, pass, detail: detail || '', shots: [] });
  const re = new RegExp(rules.phonicsTitleRegex, 'i');
  for (const g of rules.phonicsLevels) {
    const s = stats[g];
    const has = s.lessons.filter((l) => l.steps_raw.some((st) => rules.phonicsStepKinds.includes(st.kind) || re.test((st.title || '') + ' ' + (st.vi || ''))));
    add('a-phonics-' + g, `${L[g]}: có nội dung âm/chữ cái (phonics) trong bài`, 'nặng', has.length > 0 && has.length === s.lessons.length,
      `${has.length}/${s.lessons.length} bài có bước phonics`);
  }
  const wt = new Set(rules.writingActivityTypes);
  const wAll = Object.entries(stats).map(([g, s]) => [g, Object.keys(s.types).filter((t) => wt.has(t)).length]);
  add('a-writing', 'Có bài tập viết / đánh vần (spell, write, type, trace…) ở bất kỳ cấp nào', 'nặng', wAll.some((x) => x[1] > 0),
    'Kiểu bài tập có trong app: ' + [...new Set(Object.values(stats).flatMap((s) => Object.keys(s.types)))].join(', '));
  for (const g of rules.readingLevels) {
    const s = stats[g];
    const bad = s.lessons.filter((l) => !l.steps_raw.some((st) => rules.readingStepKinds.includes(st.kind) || st.story || st.passage));
    add('a-reading-' + g, `${L[g]}: mỗi Unit có bài đọc hiểu (đoạn văn + câu hỏi)`, 'nặng', bad.length === 0,
      bad.length ? `${bad.length}/${s.lessons.length} Unit thiếu bài đọc hiểu (vd. ${bad.slice(0, 2).map((x) => x.dir).join(', ')})` : 'đủ');
  }
  for (const g of Object.keys(L)) {
    const s = stats[g], mn = rules.minStepsPerUnit[g], mw = rules.minWordsPerUnit[g];
    const bs = s.lessons.filter((l) => l.steps < mn), bw = s.lessons.filter((l) => l.words < mw);
    add('a-steps-' + g, `${L[g]}: mọi Unit/chủ đề có ≥ ${mn} bước học`, 'nặng', bs.length === 0, bs.length ? `${bs.length} bài thiếu: ${bs.slice(0, 3).map((x) => x.dir + '=' + x.steps).join(', ')}` : `${s.units} bài đạt`);
    add('a-words-' + g, `${L[g]}: mọi Unit/chủ đề có ≥ ${mw} từ vựng`, 'vừa', bw.length === 0, bw.length ? `${bw.length}/${s.units} bài ít từ (vd. ${bw.slice(0, 3).map((x) => x.dir + '=' + x.words).join(', ')})` : 'đạt');
  }
  const cw = new RegExp('\\b(' + rules.colourWords.join('|') + ')\\b', 'i');
  const colour = [];
  for (const st of lib) {
    const txt = JSON.stringify(st.pages || []);
    const m = txt.match(new RegExp(cw.source, 'gi'));
    if (m) colour.push(`${st.id}(${[...new Set(m.map((x) => x.toLowerCase()))].join('/')})`);
  }
  add('a-colour-stories', `Truyện thư viện có nhắc màu sắc – cần người xem lại tranh (${colour.length}/${lib.length} truyện)`, 'nhẹ', null, (colour.length > 40 ? colour.slice(0, 40).join(', ') + ` … (+${colour.length - 40}, xem content-audit.cjs)` : colour.join(', ')) || 'không có');
  return { checks, stats: Object.fromEntries(Object.entries(stats).map(([g, s]) => [g, { name: s.name, units: s.units, steps: s.steps, words: s.words, types: s.types }])), libraryStories: lib.length };
}
module.exports = { run };
if (require.main === module) { const r = run(); console.log(JSON.stringify(r.checks.map((c) => [c.id, c.pass, c.detail]), null, 0)); }
