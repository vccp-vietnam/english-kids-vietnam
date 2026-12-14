const { chromium, devices } = require('playwright');
const URL = process.env.QA_URL || 'http://localhost:8765/english-kids-vietnam/';
const log = [];
function note(role, sev, msg) { log.push({ role, sev, msg }); console.log(`[${role}] ${sev}: ${msg}`); }
async function open(opts = {}) {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, ...opts });
  const p = await ctx.newPage();
  p.errs = [];
  p.on('pageerror', (e) => { p.errs.push(e.message); console.log('PAGEERR', e.message); });
  p.on('console', (m) => m.type() === 'error' && (p.errs.push(m.text()), console.log('CONSOLE', m.text().slice(0, 200))));
  p.on('requestfailed', (r) => console.log('REQFAIL', r.url().slice(-80)));
  p.on('response', (r) => r.status() >= 400 && console.log('HTTP', r.status(), r.url().slice(-90)));
  return { b, ctx, p };
}
let n = 0;
async function shot(p, name) { await p.waitForTimeout(600); await p.screenshot({ path: `/tmp/qa/shots/${String(++n).padStart(2, '0')}-${name}.png` }); }
async function text(p) { return (await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 400); }
async function pin(p, d) { for (const c of d) await p.locator('.keypad button', { hasText: new RegExp('^' + c + '$') }).first().click(); }
async function setup(p, { grade = 'Lớp 3', name = 'Su', mic = true } = {}) {
  await p.goto(URL); await p.waitForTimeout(800);
  await p.getByText('Bắt đầu cho con học').click(); await p.waitForTimeout(400); await p.getByText('Bắt đầu thiết lập').click();
  await pin(p, '1234'); await p.getByText('Tiếp tục').click(); await pin(p, '1234'); await p.getByText('Xác nhận').click();
  await p.waitForTimeout(300);
  await p.locator('input:not([type=checkbox])').first().fill('mi');
  await p.locator('button.btn', { hasText: 'Tiếp tục' }).first().click();
  await p.waitForTimeout(300);
  await p.locator('input[type=checkbox]').check();
  await p.getByText('Tiếp tục').click();
  await p.getByText(mic ? 'Đồng ý cho dùng micro' : 'Chưa, để sau').click();
  await p.waitForTimeout(300);
  if (await p.getByText('Bước 5 / 5').count()) { await p.locator('button.btn.ghost', { hasText: 'Chưa, để sau' }).click(); await p.waitForTimeout(300); }
  if (!(await p.locator('input[placeholder="Ví dụ: Bống"]').count())) console.log('SETUPTEXT', (await p.locator('body').innerText()).replace(/\s+/g,' ').slice(0,300));
  await p.fill('input[placeholder="Ví dụ: Bống"]', name);
  await p.locator('.grades button', { hasText: grade }).first().click();
  await p.getByText('Tạo hồ sơ').click();
  await p.waitForTimeout(400);
}
async function autoplay(p, until, max = 120) {
  for (let i = 0; i < max; i++) {
    if (await until()) return true;
    const cands = ['.opt.hint', '.opts button:not(.done)', '.matchgrid .col:first-child button:not(.done)', '.pool button', '.keypad button', 'button.btn:has-text("said")', 'button.btn:has-text("Continue")', 'button.btn:has-text("Let\'s solve")', 'button.btn.pink:has-text("Lucky")', '.mic-skip', 'button:has-text("Skip")', 'button:has-text("Bỏ qua")', 'button.btn:has-text("Next")', 'button.btn:has-text("➜")', 'button.btn:has-text("OK")', '.bins button', 'button.choice'];
    let done = false;
    for (const c of cands) { const l = p.locator(c); const k = await l.count(); if (k) { await l.nth(Math.floor(Math.random() * k)).click({ timeout: 1000 }).catch(() => {}); done = true; if (c.includes('first-child')) { const r = p.locator('.matchgrid .col:last-child button:not(.done)'); const rk = await r.count(); if (rk) await r.nth(Math.floor(Math.random() * rk)).click({ timeout: 800 }).catch(() => {}); } break; } }
    await p.waitForTimeout(done ? 350 : 700);
  }
  return false;
}
module.exports = { open, shot, text, pin, setup, autoplay, note, log, URL };
