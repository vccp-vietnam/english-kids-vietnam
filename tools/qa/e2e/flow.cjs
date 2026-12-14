const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ ...require('playwright').devices['iPhone 13'] });
  p.on('pageerror', (e) => console.log('PAGEERR', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
  const shot = async (n) => { await p.waitForTimeout(700); await p.screenshot({ path: `/tmp/flow-${n}.png` }); console.log('shot', n, p.url()); };
  const pin = async (d) => { for (const c of d) await p.locator('.keypad button', { hasText: new RegExp('^' + c + '$') }).first().click(); };
  await p.goto((process.env.QA_URL || 'http://localhost:8765/english-kids-vietnam/'));
  if (process.env.SKIP) { await p.evaluate(() => 0); }
  await shot(1);
  await p.getByText('Bắt đầu cho con học').click(); await p.getByText('Bắt đầu thiết lập').click();
  await pin('1234'); await p.locator('button.btn').filter({hasText: /Tiếp|Xác nhận/}).first().click(); await p.waitForTimeout(400); await pin('1234'); await p.locator('button.btn').filter({hasText: /Xác nhận/}).first().click(); await shot(2);
  const inp = p.locator('input:not([type=checkbox])'); if (await inp.count()) await inp.first().fill('mi');
  await p.locator('button.btn').filter({ hasText: /Tiếp|Lưu/ }).first().click().catch(() => {});
  await shot(3);
  await p.locator('input[type=checkbox]').check().catch(() => {});
  await p.getByText('Tiếp tục').click();
  await p.getByText('Đồng ý cho dùng micro').click();
  await shot(4);
  await p.fill('input[placeholder="Ví dụ: Bống"]', 'Su');
  await p.locator('button', { hasText: 'Lớp 3' }).first().click().catch(() => {});
  await shot(5);
  await p.locator('button.btn').filter({ hasText: /Lưu|Xong|Tạo|Tiếp/ }).first().click();
  await shot(6);
  await p.getByText("Let's go!").click();
  for (let i = 0; i < 80 && !p.url().includes('#/map') && !p.url().includes('#/install'); i++) {
    const cands = ['.opts button:not([disabled])', '.pool button:not([disabled])', '.keypad button', 'button.btn:has-text("said")', 'button.btn:has-text("➜")', 'button.btn:has-text("OK")', 'button.btn:has-text("Map")', '.match button', '.bins button', 'button.choice'];
    let done = false;
    for (const c of cands) { const l = p.locator(c); if (await l.count()) { await l.nth(Math.floor(Math.random() * await l.count())).click({ timeout: 1000 }).catch(() => {}); done = true; break; } }
    await p.waitForTimeout(done ? 500 : 800);
    if (i === 3) await shot(7);
  }
  await shot(8);
  const jsQR = require('../../../node_modules/jsqr');
  await p.goto((process.env.QA_URL || 'http://localhost:8765/english-kids-vietnam/') + '#/parent'); await p.waitForTimeout(800);
  await pin('1234'); await p.locator('button.btn').filter({hasText: /Mở|Xác nhận|OK/}).first().click().catch(()=>{}); await p.waitForTimeout(800);
  await p.getByText('Chuyển máy').click(); await p.getByText('Tạo mã QR chuyển máy').click(); await p.waitForTimeout(1500);
  await shot(20);
  const code = (await p.locator('.bk-code').innerText()).replace(/\D/g, '');
  const packed = await p.locator('.bk-pack').first().inputValue();
  const got = new Map(); let total = 0;
  for (let k = 0; k < 80 && (!total || got.size < total); k++) {
    const img = await p.locator('.bk-qr svg').evaluate(async (svg) => {
      const s = new XMLSerializer().serializeToString(svg); const im = new Image(); im.src = 'data:image/svg+xml;base64,' + btoa(s); await im.decode();
      const c = document.createElement('canvas'); c.width = 400; c.height = 400; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0,0,400,400); x.drawImage(im, 0, 0, 400, 400);
      return Array.from(x.getImageData(0, 0, 400, 400).data);
    });
    const r = jsQR(Uint8ClampedArray.from(img), 400, 400);
    if (r) { const m = /^VK1:[a-z0-9]+:(\d+)\/(\d+):(.*)$/s.exec(r.data); if (m) { total = +m[2]; got.set(+m[1], m[3]); } }
    await p.waitForTimeout(250);
  }
  const joined = Array.from({ length: total }, (_, i) => got.get(i + 1)).join('');
  console.log('frames', total, 'decoded', got.size, 'match', joined === packed, 'len', packed.length, 'code', code);
  const ctx2 = await b.newContext({ ...require('playwright').devices['Pixel 7'] }); const q = await ctx2.newPage();
  await q.goto((process.env.QA_URL || 'http://localhost:8765/english-kids-vietnam/') + '#/receive'); await q.waitForTimeout(1000);
  await q.getByText('Dán mã sao lưu', { exact: false }).first().click();
  await q.fill('.bk-pack', joined); await q.fill('.bk-pair', code); await q.getByText('Nhận dữ liệu vào máy này').click();
  await q.waitForTimeout(2500); console.log('new device', q.url(), (await q.locator('body').innerText()).slice(0, 80).replace(/\n/g, ' | '));
  await q.screenshot({ path: '/tmp/flow-21.png' });
  const ctx3 = await b.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Zalo iOS/500', viewport: { width: 390, height: 844 } });
  const z = await ctx3.newPage(); await z.goto((process.env.QA_URL || 'http://localhost:8765/english-kids-vietnam/')); await z.waitForTimeout(1200); await z.screenshot({ path: '/tmp/flow-22.png' });
  await b.close(); return;
  await shot(8);
  await p.getByLabel('Math Island').click(); await shot(9);
  await p.locator('.rles').nth(3).click(); await shot(10);
  await p.locator('.step7').first().click(); await p.waitForTimeout(800); await p.getByText('Next ➜').click(); await shot(11);
  await p.goto((process.env.QA_URL || 'http://localhost:8765/english-kids-vietnam/') + '#/parent'); await shot(12);
  await pin('1234'); await p.locator('button.btn').filter({hasText: /Mở|Xác nhận|OK/}).first().click().catch(()=>{}); await shot(13);
  console.log(await p.locator('body').innerText().then((t) => t.slice(0, 200)));
  await b.close();
})();
