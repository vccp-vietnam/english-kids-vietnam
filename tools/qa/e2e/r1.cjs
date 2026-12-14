const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await p.goto(L.URL); await p.waitForTimeout(800); await L.shot(p, 'about'); console.log('ABOUT:', await L.text(p));
  await L.setup(p, { grade: 'Lớp 3' });
  await L.shot(p, 'placement'); console.log('PLACE:', await L.text(p));
  await p.getByText("Let's go!").click();
  await L.autoplay(p, async () => (await p.getByText('Start!').count()) > 0, 40);
  console.log('RESULT:', await L.text(p)); await p.getByText('Start!').click(); await p.waitForTimeout(600);
  console.log('AFTER START URL', p.url(), await L.text(p)); await L.shot(p, 'after-place');
  if (p.url().includes('install')) { const btns = await p.locator('button').allInnerTexts(); console.log('INSTALL BTNS', btns); await p.locator('button').last().click(); await p.waitForTimeout(500); }
  console.log('MAP URL', p.url()); await L.shot(p, 'map');
  for (const isl of ['Windy Hills', 'Sky Castle', 'Sunny Meadow']) {
    await p.goto(L.URL + '#/map'); await p.waitForTimeout(500);
    await p.getByLabel(isl).click(); await p.waitForTimeout(600);
    console.log('ISL', isl, p.url(), (await L.text(p)).slice(0, 150));
  }
  // chọn tab lớp 4 trong danh sách lớp 3 rồi mở unit, quay lại
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(400); await p.getByLabel('River Town').click(); await p.waitForTimeout(400);
  await p.locator('.rtabs button', { hasText: 'Grade 4' }).click(); await p.waitForTimeout(300);
  await p.locator('.unit.open').first().click(); await p.waitForTimeout(800); console.log('OPEN', p.url(), (await L.text(p)).slice(0, 120));
  await p.locator('button[aria-label="Quay lại"]').first().click(); await p.waitForTimeout(800);
  console.log('BACK', p.url(), (await L.text(p)).slice(0, 120));
  // reload in lesson -> should go map
  await p.goto(L.URL + '#/lesson/g3-u16-pets'); await p.reload(); await p.waitForTimeout(1000); console.log('RELOAD LESSON ->', p.url());
  await b.close();
})();
