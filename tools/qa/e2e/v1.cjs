const L = require('./lib.cjs');
(async () => {
  const { b, p, ctx } = await L.open();
  await L.setup(p, { grade: 'Lớp 1', name: 'Na' });
  await p.getByText("Let's go!").click();
  await L.autoplay(p, async () => (await p.getByText('Start!').count()) > 0, 30);
  console.log('PLACE RES', (await L.text(p)).slice(0, 80));
  await p.getByText('Start!').click(); await p.waitForTimeout(500);
  if (p.url().includes('install')) { console.log('INSTALL', (await L.text(p)).slice(-220)); await p.getByText('Để sau').click(); }
  // tab fix
  await p.goto(L.URL + '#/english/g3'); await p.waitForTimeout(500);
  await p.locator('.rtabs button', { hasText: 'Grade 5' }).click(); await p.waitForTimeout(300); console.log('TAB URL', p.url());
  await p.locator('.unit.open').first().click(); await p.waitForTimeout(800);
  await p.locator('button[aria-label="Quay lại"]').first().click(); await p.waitForTimeout(800);
  console.log('BACK', p.url(), (await L.text(p)).slice(0, 40));
  // speak skip in g1 lesson
  await p.goto(L.URL + '#/english/g1'); await p.waitForTimeout(500); await p.locator('.unit.open').first().click(); await p.waitForTimeout(800);
  await p.locator('.step7').nth(4).click(); await p.waitForTimeout(800);
  await p.getByText('Say it!').click(); await p.waitForTimeout(4000); await L.shot(p, 'speak-after');
  console.log('SPEAK', (await L.text(p)).slice(0, 200));
  for (let i = 0; i < 6; i++) { const sk = p.getByText('Skip ➜'); if (await sk.count()) { await sk.click(); await p.waitForTimeout(700); } else { await p.getByText('Say it!').click().catch(()=>{}); await p.waitForTimeout(3500); } }
  console.log('AFTER SKIPS', (await L.text(p)).slice(0, 120));
  // match g1 vocab
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(300); await p.goto(L.URL + '#/english/g1'); await p.waitForTimeout(500); await p.locator('.unit.open').first().click(); await p.waitForTimeout(800);
  await p.locator('.step7').nth(1).click(); await p.waitForTimeout(600);
  for (let i = 0; i < 4; i++) { await p.getByText('Next ➜').click(); await p.waitForTimeout(300); }
  await L.shot(p, 'g1-match'); console.log('MATCH', (await L.text(p)).slice(0, 160));
  await p.locator('.step7').count();
  // game step emoji choice
  await p.locator('button.xbtn').click(); await p.waitForTimeout(400); await p.locator('.step7').nth(5).click(); await p.waitForTimeout(800); await L.shot(p, 'g1-game-emoji');
  // Kinder
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(300); await p.goto(L.URL + '#/kinder'); await p.waitForTimeout(600);
  await p.getByText('Toys').click({ force: true }); await p.waitForTimeout(500); await p.getByText('Play').last().click({ force: true }); await p.waitForTimeout(900);
  await L.shot(p, 'k-lesson'); console.log('KLESSON', (await L.text(p)).slice(0, 200));
  for (let i = 0; i < 14; i++) await L.autoplay(p, async () => false, 1);
  await L.shot(p, 'k-lesson2'); console.log('KLESSON2', (await L.text(p)).slice(0, 200));
  // Offline after first load
  const { b: b2, p: q, ctx: c2 } = await L.open();
  await q.goto(L.URL); await q.waitForTimeout(3000);
  await c2.setOffline(true); await q.reload().catch(e => console.log('ERR', e.message.slice(0, 60))); await q.waitForTimeout(1500);
  console.log('OFFLINE RELOAD', q.url(), (await L.text(q).catch(() => '?')).slice(0, 80));
  await b.close(); await b2.close();
})();
