// (d) Phiếu chấm điểm: report.md + report.html
const fs = require('fs'), path = require('path');
const L = require('./lib.cjs');
const PARTS = { a: 'A. Soát nội dung so với chương trình', b: 'B. Luồng theo vai (điện thoại 360×640 và 390×844)', c: 'C. Trình duyệt khác nhau' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function summarize(checks) {
  const s = { pass: 0, fail: { 'nặng': 0, 'vừa': 0, 'nhẹ': 0 }, note: 0 };
  for (const c of checks) { if (c.pass === null) s.note++; else if (c.pass) s.pass++; else s.fail[c.sev]++; }
  s.verdict = s.fail['nặng'] === 0 && s.fail['vừa'] <= 3 ? 'ĐẠT' : 'KHÔNG ĐẠT';
  return s;
}
function write(checks, meta) {
  const s = summarize(checks);
  const st = (c) => (c.pass === null ? 'GHI CHÚ' : c.pass ? 'PASS' : 'FAIL');
  let md = `# Phiếu chấm VietKids English – bộ kiểm thử mới\n\n- Ngày chạy: ${meta.date}\n- Địa chỉ thử: ${meta.url}\n- Thời gian chạy: ${meta.secs}s\n\n## Kết luận: **${s.verdict}**\n\nPASS: ${s.pass} · FAIL nặng: ${s.fail['nặng']} · FAIL vừa: ${s.fail['vừa']} · FAIL nhẹ: ${s.fail['nhẹ']} · Ghi chú: ${s.note}\n\n(ĐẠT chỉ khi 0 FAIL nặng và ≤ 3 FAIL vừa.)\n`;
  let html = `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Phiếu chấm VietKids English</title><style>body{font:14px/1.45 system-ui,sans-serif;margin:16px;max-width:1100px}table{border-collapse:collapse;width:100%;margin-bottom:24px}td,th{border:1px solid #ddd;padding:6px 8px;vertical-align:top;text-align:left}th{background:#f3f3f3}.FAIL{background:#fde8e8}.PASS{background:#e8f7ec}.GHI{background:#fff7dc}.nặng{color:#b00020;font-weight:700}.vừa{color:#b36b00;font-weight:700}.nhẹ{color:#666}img{height:70px;border:1px solid #ccc;margin:2px;border-radius:4px}.v{font-size:28px;font-weight:800}.ĐẠT{color:#0a7d33}.KHÔNG{color:#b00020}</style><h1>Phiếu chấm VietKids English</h1><p>${meta.date} · ${esc(meta.url)} · chạy ${meta.secs}s</p><p class="v ${s.verdict === 'ĐẠT' ? 'ĐẠT' : 'KHÔNG'}">Kết luận: ${s.verdict}</p><p>PASS <b>${s.pass}</b> · FAIL nặng <b>${s.fail['nặng']}</b> · vừa <b>${s.fail['vừa']}</b> · nhẹ <b>${s.fail['nhẹ']}</b> · ghi chú ${s.note}<br><small>ĐẠT chỉ khi 0 FAIL nặng và ≤ 3 FAIL vừa.</small></p>`;
  if (meta.statsMd) { md += `\n## Số liệu nội dung theo cấp\n\n${meta.statsMd}\n`; html += `<h2>Số liệu nội dung theo cấp</h2><pre>${esc(meta.statsMd)}</pre>`; }
  for (const k of Object.keys(PARTS)) {
    const cs = checks.filter((c) => c.part === k); if (!cs.length) continue;
    md += `\n## ${PARTS[k]}\n\n| Kết quả | Mức | Kiểm tra | Chi tiết |\n|---|---|---|---|\n`;
    html += `<h2>${PARTS[k]}</h2><table><tr><th>Kết quả</th><th>Mức</th><th>Kiểm tra</th><th>Chi tiết</th><th>Ảnh</th></tr>`;
    for (const c of cs) {
      md += `| ${st(c)} | ${c.sev} | ${c.name} | ${String(c.detail).replace(/\|/g, '/').replace(/\n/g, ' ')}${c.shots.length ? ' (ảnh: ' + c.shots.join(', ') + ')' : ''} |\n`;
      html += `<tr class="${st(c).split(' ')[0]}"><td>${st(c)}</td><td class="${c.sev}">${c.sev}</td><td>${esc(c.name)}</td><td>${esc(c.detail)}</td><td>${c.shots.map((x) => `<a href="${x}"><img loading="lazy" src="${x}"></a>`).join('')}</td></tr>`;
    }
    html += '</table>';
  }
  const all = fs.existsSync(L.SHOTS) ? fs.readdirSync(L.SHOTS).sort() : [];
  html += `<h2>Toàn bộ ảnh chụp (${all.length})</h2>` + all.map((x) => `<a href="screenshots/${x}" title="${x}"><img loading="lazy" src="screenshots/${x}"></a>`).join('');
  md += `\n## Ảnh chụp\n\n${all.length} ảnh trong thư mục \`screenshots/\` (xem report.html để xem thumbnail).\n`;
  fs.writeFileSync(path.join(L.OUT, 'report.md'), md); fs.writeFileSync(path.join(L.OUT, 'report.html'), html + '</html>');
  return s;
}
module.exports = { write, summarize };
