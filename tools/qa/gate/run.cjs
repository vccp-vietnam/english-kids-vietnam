#!/usr/bin/env node
// Bộ kiểm thử mới VietKids English: node tools/qa/gate/run.cjs  (QA_URL=... để thử bản đã triển khai)
const fs = require('fs');
const L = require('./lib.cjs');
(async () => {
  const t0 = Date.now();
  fs.rmSync(L.OUT, { recursive: true, force: true }); fs.mkdirSync(L.SHOTS, { recursive: true });
  let url = process.env.QA_URL, srv;
  if (!url) { console.log(process.env.QA_SKIP_BUILD ? 'Dùng dist có sẵn' : 'Đang build…'); L.build(); srv = await L.serve(); url = srv.url; }
  if (!url.endsWith('/')) url += '/';
  console.log('Địa chỉ thử:', url);
  console.log('[a] soát nội dung'); const a = require('./content-audit.cjs').run(); a.checks.forEach((c) => L.add(c));
  console.log('[b] luồng theo vai'); const b = await require('./flows.cjs').run(url); L.flush();
  console.log('[c] trình duyệt'); await require('./variants.cjs').run(url);
  const order = { a: 0, b: 1, c: 2 }; L.checks.sort((x, y) => order[x.part] - order[y.part]);
  const statsMd = '| Cấp | Số Unit/chủ đề | Từ vựng | Bước theo loại |\n|---|---|---|---|\n' + Object.values(a.stats).map((s) => `| ${s.name} | ${s.units} | ${s.words} | ${Object.entries(s.steps).map(([k, v]) => k + ':' + v).join(' ')} |`).join('\n') + `\n\nTruyện thư viện: ${a.libraryStories}. Bé 5 tuổi: số lần bấm từ bản đồ vào bài = ${JSON.stringify(b.taps)}.`;
  const secs = Math.round((Date.now() - t0) / 1000);
  const s = require('./report.cjs').write(L.checks, { date: new Date().toISOString().slice(0, 16).replace('T', ' '), url, secs, statsMd });
  console.log(`\nKẾT LUẬN: ${s.verdict} | PASS ${s.pass} | FAIL nặng ${s.fail['nặng']} vừa ${s.fail['vừa']} nhẹ ${s.fail['nhẹ']} | ${secs}s\nBáo cáo: tools/qa/gate/out/report.html`);
  srv && srv.close();
  process.exit(s.verdict === 'ĐẠT' ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
