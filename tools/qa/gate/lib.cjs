// Thư viện chung của bộ kiểm thử VietKids English: máy chủ tĩnh, kiểm tra màn hình, ghi kết quả.
const fs = require('fs'), path = require('path'), http = require('http'), { execSync } = require('child_process');
const rules = require('./rules.json');
const ROOT = path.resolve(__dirname, '../../..');
const OUT = path.join(__dirname, 'out'), SHOTS = path.join(OUT, 'screenshots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.woff': 'font/woff' };

const checks = []; // {part,id,name,sev,pass,detail,shots}
function add(c) { checks.push({ shots: [], detail: '', ...c }); }

/** Gộp lỗi theo mã kiểm tra: FAIL nếu có ít nhất 1 màn lỗi. */
const agg = new Map();
function viol(part, id, name, sev, where, detail, shot) {
  if (!agg.has(id)) agg.set(id, { part, id, name, sev, hits: [], shots: [], seen: false });
  const a = agg.get(id);
  if (where === null) return;
  a.hits.push(where + (detail ? ' – ' + detail : ''));
  if (shot && a.shots.length < 3) a.shots.push(shot);
}
function declare(part, id, name, sev) { viol(part, id, name, sev, null); }
function flush() {
  for (const a of agg.values()) {
    const fail = a.hits.length > 0;
    const uniq = [...new Set(a.hits)];
    add({ part: a.part, id: a.id, name: a.name, sev: a.sev, pass: !fail, detail: fail ? `${uniq.length} chỗ lỗi: ` + uniq.slice(0, 6).join('; ') + (uniq.length > 6 ? ' …' : '') : 'không thấy lỗi', shots: a.shots });
  }
  agg.clear();
}

function serve() {
  return new Promise((res) => {
    const dist = path.join(ROOT, 'dist');
    const srv = http.createServer((req, rsp) => {
      let f = path.join(dist, decodeURIComponent(req.url.split('?')[0]));
      if (!f.startsWith(dist)) { rsp.statusCode = 403; return rsp.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { rsp.statusCode = 404; return rsp.end('nf'); }
      rsp.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream');
      fs.createReadStream(f).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res({ url: `http://127.0.0.1:${srv.address().port}/`, close: () => srv.close() }));
  });
}
function build() {
  if (process.env.QA_SKIP_BUILD && fs.existsSync(path.join(ROOT, 'dist/index.html'))) return;
  execSync('npm run build', { cwd: ROOT, stdio: 'ignore' });
}

let shotN = 0;
async function shot(page, label) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const name = `${String(++shotN).padStart(3, '0')}-${label.replace(/[^\w-]+/g, '_').slice(0, 40)}.jpg`;
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(SHOTS, name), type: 'jpeg', quality: 55 }).catch(() => {});
  return 'screenshots/' + name;
}

/** Chạy trong trang: đo tràn ngang, chữ nhỏ, nút nhỏ, nút không nhãn, lệnh tiếng Anh thuần, nav lặp. */
function measure([minFont, minTap]) {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && r.bottom > 0 && r.top < innerHeight * 3; };
  const out = { overflow: 0, smallText: [], smallTap: [], noLabel: [], disabled: [], enOnly: [], gradeBtns: 0, units: 0, mic: false, hasSpeakPrompt: false };
  out.overflow = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth;
  const btns = [...document.querySelectorAll('button,a[href],[role=button],input,select')].filter(vis);
  for (const b of btns) {
    const r = b.getBoundingClientRect(), t = (b.innerText || b.value || '').trim().replace(/\s+/g, ' ');
    const lab = t || b.getAttribute('aria-label') || '';
    if (b.matches('input[type=checkbox]') ) continue;
    if (r.width < minTap || r.height < minTap) out.smallTap.push(`${lab.slice(0, 18) || b.className}(${Math.round(r.width)}x${Math.round(r.height)})`);
    if (!lab) out.noLabel.push(b.className || b.tagName);
    if (b.disabled && !/locked/.test(b.className)) out.disabled.push(lab.slice(0, 18));
    const fs = parseFloat(getComputedStyle(b).fontSize);
    if (t && fs < minFont) out.smallText.push(`${t.slice(0, 16)}(${fs}px)`);
  }
  for (const e of document.querySelectorAll('h1,h2,h3,.sentence,.prompt,.title,p,.opt')) {
    if (!vis(e)) continue; const t = (e.innerText || '').trim(); if (!t) continue;
    const fs = parseFloat(getComputedStyle(e).fontSize);
    if (fs < minFont && !e.closest('button')) out.smallText.push(`${t.slice(0, 16)}(${fs}px)`);
  }
  out.gradeBtns = btns.filter((b) => /^(📘|⭐)?\s*Grade \d/.test((b.innerText || '').trim())).length;
  out.units = btns.filter((b) => b.classList.contains('unit')).length;
  out.mic = btns.some((b) => /🎤|👂|mic/i.test((b.innerText || '') + b.className + (b.getAttribute('aria-label') || '')));
  const vi = /[ạảãàáâậầấẩẫăắằặẳẵéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵđ]/i;
  for (const e of document.querySelectorAll('.sentence,.prompt,h2,h3,.hint,.msg')) {
    if (!vis(e)) continue; const t = (e.innerText || '').trim();
    if (/^(Listen|Choose|Match|Say|Read|Look|Find|Tap|Click|Fill|Put|Drag|Circle|Count|Sort|Order)\b/.test(t) && !vi.test(t)) out.enOnly.push(t.slice(0, 40));
  }
  return out;
}

/** Kiểm tra một màn hình; ghi vi phạm vào bộ gộp. */
async function audit(page, part, tag, ctx = {}) {
  const u = rules.ui;
  const m = await page.evaluate(measure, [u.minFontPx, u.minTapPx]).catch(() => null);
  if (!m) return null;
  const where = `${tag}`;
  const need = (s) => (s ? null : null);
  const sh = async () => await shot(page, tag);
  let shotPath = null; const lazy = async () => (shotPath ||= await sh());
  if (m.overflow > 1) viol(part, `${part}-overflow`, 'Không bị tràn ngang (cuộn ngang) trên màn hình điện thoại', 'nặng', where, `rộng thừa ${m.overflow}px`, await lazy());
  if (m.smallText.length) viol(part, `${part}-font`, `Chữ chính không nhỏ hơn ${u.minFontPx}px`, 'vừa', where, [...new Set(m.smallText)].slice(0, 3).join(', '), await lazy());
  if (m.smallTap.length) viol(part, `${part}-tap`, `Nút bấm không nhỏ hơn ${u.minTapPx}px (ngón tay trẻ em)`, 'vừa', where, [...new Set(m.smallTap)].slice(0, 3).join(', '), await lazy());
  if (m.noLabel.length) viol(part, `${part}-nolabel`, 'Nút không chữ và không nhãn đọc (nghi nút chết / không truy cập được)', 'nhẹ', where, m.noLabel.slice(0, 2).join(','), await lazy());
  if (m.disabled.length) viol(part, `${part}-disabled`, 'Không có nút bị vô hiệu (disabled) khiến bé bấm không phản hồi', 'vừa', where, m.disabled.slice(0, 3).join(','), await lazy());
  if (m.gradeBtns >= 3 && m.units >= 3) viol(part, `${part}-dupnav`, 'Danh sách Unit không lặp lại nút chọn lớp (đã có bản đồ)', 'vừa', where, `${m.gradeBtns} nút "Grade N" lặp trên danh sách Unit`, await lazy());
  if (m.enOnly.length) viol(part, `${part}-enonly`, 'Hướng dẫn cho bé có kèm tiếng Việt (heuristic: chỉ liệt kê)', 'nhẹ', where, [...new Set(m.enOnly)].slice(0, 2).join(' | '), await lazy());
  return { m, shot: shotPath };
}

function attachErrors(page, ignoreRe) {
  page.errs = [];
  const re = new RegExp(ignoreRe);
  page.on('response', (r) => { if (r.status() >= 400 && !re.test(r.url())) page.errs.push(`HTTP ${r.status()} ${r.url().slice(-70)}`); });
  page.on('pageerror', (e) => page.errs.push('pageerror: ' + e.message.slice(0, 120)));
  page.on('console', (m) => { if (m.type() === 'error' && !re.test(m.text())) page.errs.push('console: ' + m.text().slice(0, 120)); });
}
async function pin(p, d) { for (const c of d) await p.locator('.keypad button', { hasText: new RegExp('^' + c + '$') }).first().click(); }
/** Thiết lập như script cũ: PIN 1234 + hồ sơ bé + xếp lớp. */
async function setup(p, url, { grade, name = 'Su', tap, mic = true } = {}) {
  const T = async (loc) => { await loc.click(); tap && tap(); };
  await p.goto(url); await p.waitForTimeout(900);
  await p.getByText('Bắt đầu cho con học').click(); await p.waitForTimeout(300); await p.getByText('Bắt đầu thiết lập').click();
  await pin(p, rules.ui.pin); await p.getByText('Tiếp tục').click(); await pin(p, rules.ui.pin); await p.getByText('Xác nhận').click();
  await p.waitForTimeout(300);
  await p.locator('input:not([type=checkbox])').first().fill('mi');
  await p.locator('button.btn', { hasText: 'Tiếp tục' }).first().click(); await p.waitForTimeout(300);
  await p.locator('input[type=checkbox]').check(); await p.getByText('Tiếp tục').click();
  await p.getByText(mic ? 'Đồng ý cho dùng micro' : 'Chưa, để sau').click(); await p.waitForTimeout(400);
  if (await p.getByText('Bước 5 / 5').count()) { await p.locator('button.btn.ghost', { hasText: 'Chưa, để sau' }).click(); await p.waitForTimeout(300); }
  await p.fill('input[placeholder="Ví dụ: Bống"]', name);
  await p.locator('.grades button', { hasText: grade }).first().click();
  await p.getByText('Tạo hồ sơ').click(); await p.waitForTimeout(500);
}
/** Lời chào đầu buổi che bản đồ: bé bấm "Later · Để sau" rồi mới chạm đảo. */
async function closeHello(p) {
  const later = p.getByRole('button', { name: 'Later · Để sau' });
  if (await later.waitFor({ timeout: 3000 }).then(() => true, () => false)) await later.click({ timeout: 3000 });
  await p.locator('.install-nudge .ghost').click({ timeout: 1000 }).catch(() => {}); // thẻ nhắc cài app cũng che bản đồ
}
/** Làm hết bài xếp lớp tới khi thấy bản đồ. */
async function toMap(p) {
  for (let i = 0; i < 60; i++) {
    if (await p.locator('.hot').count()) { await closeHello(p); return true; }
    await stepAct(p); await p.waitForTimeout(250);
  }
  return false;
}
/** Một thao tác tự chơi: ưu tiên nút tiếp tục/đáp án. Trả về nhãn thao tác (hoặc null). */
async function stepAct(p) {
  const scene = p.locator('.find-scene');
  if (await scene.count()) { const x = await scene.getAttribute('data-want'); await p.locator(`.find-it[data-word="${x}"]`).click({ timeout: 800 }).catch(() => {}); return 'find'; }
  const pair = p.locator('.opt:not(.done):visible');
  if (await p.getByText(/^Match/).count() && (await pair.count()) >= 2) {
    await pair.first().click({ timeout: 800 }).catch(() => {});
    const n = await pair.count();
    for (let j = 1; j < n; j++) { await pair.nth(j).click({ timeout: 500 }).catch(() => {}); await p.waitForTimeout(120); if (!(await p.locator('.opt.sel').count())) break; }
    return 'match';
  }
  if ((await p.locator('.opt.sel').count()) && (await p.locator('.bins .bin:visible').count())) { const bn = p.locator('.bins .bin:visible'); await bn.nth(Math.floor(Math.random() * (await bn.count()))).click({ timeout: 800 }).catch(() => {}); return 'bin'; }
  const sel = ['.opt.hint:visible', '.chip.hint:visible', '.opts button:not(.done):visible', '.pool button:visible', '.bins .bin:visible', '.keypad button:visible', '.opt:not(.done):visible', 'button.choice:visible', '.btn.lime:visible', '.mic-skip:visible', 'button:has-text("Skip"):visible', 'button:has-text("Bỏ qua"):visible', 'button.btn:has-text("➜"):visible', 'button.btn:has-text("Continue"):visible', 'button.btn:has-text("Next"):visible', 'button.btn.pink:visible'];
  for (const s of sel) { const l = p.locator(s); const n = await l.count(); if (n) { const i = s.includes('opts') || s.includes('pool') ? Math.floor(Math.random() * n) : 0; await l.nth(i).click({ timeout: 800 }).catch(() => {}); return s; } }
  return null;
}
module.exports = { rules, ROOT, OUT, SHOTS, add, checks, viol, declare, flush, serve, build, shot, audit, attachErrors, setup, toMap, closeHello, stepAct, pin };
