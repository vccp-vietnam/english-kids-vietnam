const { chromium } = require('playwright');
const L = require('./lib.cjs');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route('https://script.google.com/**', r => r.fulfill({ status: 200, body: 'ok' }));
  await ctx.addInitScript(() => { window.__aud = new Set(); const o = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__aud.add(this); return o.call(this); }; });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => console.log('PAGEERR', e.message));
  const playing = () => p.evaluate(() => [...window.__aud].filter(a => !a.paused && !/sfx/.test(a.src)).map(a => a.src.split('/').slice(-2).join('/')));
  await L.setup(p, { grade: 'Mầm non', name: 'Bông' });
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(400);
  // 1 Kinder listen
  await p.evaluate(() => location.hash = '#/kinder/k-animals/listen'); await p.waitForTimeout(1200);
  await p.locator('button[aria-label="Phát/Dừng"]').click({ force: true }); await p.waitForTimeout(1500); console.log('1 listen playing:', await playing());
  await p.locator('button[aria-label="Quay lại"]').click({ force: true }); await p.waitForTimeout(800); console.log('1 after back:', p.url().split('#')[1], await playing());
  // 2 Kinder lesson: step listen flashcard then X
  await p.evaluate(() => location.hash = '#/kinder/k-animals/play'); await p.waitForTimeout(1200);
  await p.locator('button.btn.lime.wide').click({ force: true }); await p.waitForTimeout(3500); console.log('2 step playing:', await playing());
  await p.locator('button.xbtn').first().click({ force: true }); await p.waitForTimeout(500); console.log('2 after X:', await playing());
  // 3 Unit chant then X, then back to map
  await p.evaluate(() => location.hash = '#/lesson/g3-u1-hello'); await p.waitForTimeout(1200);
  await p.locator('.step7').first().click({ force: true }); await p.waitForTimeout(800);
  console.log('3 text', p.url(), (await L.text(p)).slice(0,150)); await p.waitForTimeout(1500); console.log('3 chant playing:', await playing());
  await p.locator('button.xbtn').first().click({ force: true }); await p.waitForTimeout(500); console.log('3 after X:', await playing());
  // 4 Library read to me, then back
  await p.evaluate(() => location.hash = '#/library/lion-mouse'); await p.waitForTimeout(1500);
  await p.getByText('Read to me').click({ force: true }).catch(()=>{}); await p.waitForTimeout(2000); console.log('4 story playing:', await playing());
  await p.locator('button[aria-label="Quay lại"], button.xbtn').first().click({ force: true }); await p.waitForTimeout(600); console.log('4 after back:', p.url().split('#')[1], await playing());
  // 5 Flashcard in unit after route nav: new screen still speaks
  await p.evaluate(() => location.hash = '#/lesson/g3-u1-hello'); await p.waitForTimeout(1200);
  await p.locator('.step7').nth(1).click({ force: true }); await p.waitForTimeout(1200); console.log('5 words step speaks:', await playing());
  // 6 OS back button during words
  await p.goBack(); await p.waitForTimeout(700); console.log('6 after browser back:', p.url().split('#')[1], await playing());
  await b.close();
})();
