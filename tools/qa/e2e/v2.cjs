const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await L.setup(p, { grade: 'Lớp 1', name: 'Na' });
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(300);
  await p.goto(L.URL + '#/english/g1'); await p.waitForTimeout(500); await p.locator('.unit.open').first().click(); await p.waitForTimeout(800);
  await p.locator('.step7').nth(4).click(); await p.waitForTimeout(800);
  await p.getByText('Say it!').click(); await p.waitForTimeout(10500);
  console.log('SPEAK', (await L.text(p)).slice(0, 200)); await L.shot(p, 'speak-skip');
  for (let i = 0; i < 3; i++) { await p.getByText('Skip ➜').click(); await p.waitForTimeout(800); if (i<2) { await p.getByText('Say it!').click(); await p.waitForTimeout(10500); } }
  console.log('AFTER', (await L.text(p)).slice(0, 120));
  // kinder play
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(300); await p.goto(L.URL + '#/kinder'); await p.waitForTimeout(600);
  await p.getByText('Animals').click({ force: true }); await p.waitForTimeout(400); await p.getByText('Play').last().click({ force: true }); await p.waitForTimeout(800);
  await p.locator('button', { hasText: 'Play' }).first().click({ force: true }); await p.waitForTimeout(800);
  for (let i = 0; i < 60; i++) { await L.autoplay(p, async () => false, 1); if (i % 15 == 0) await L.shot(p, 'kplay' + i); }
  console.log('K END', (await L.text(p)).slice(0, 150), 'errs', p.errs.filter(e=>!/404|Failed to load/.test(e)));
  await b.close();
})();
