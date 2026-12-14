const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await L.setup(p, { grade: 'Mầm non', name: 'Bông', mic:false });
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(400);
  await p.goto(L.URL + '#/kinder'); await p.waitForTimeout(600);
  await p.getByText('Toys').click({force:true}); await p.waitForTimeout(300); await L.shot(p,'sheet');
  await p.getByText('Listen').last().click({force:true}); await p.waitForTimeout(900); await L.shot(p,'listen');
  await p.goto(L.URL + '#/kinder'); await p.waitForTimeout(600);
  await p.getByText('Toys').click({force:true}); await p.waitForTimeout(300); await p.getByText('Play').last().click({force:true}); await p.waitForTimeout(800);
  await p.locator('.step4').nth(1).click(); await p.waitForTimeout(2800); await L.shot(p,'say');
  await p.locator('.step4').count().then(c=>console.log('still home?',c));
  // library
  await p.goto(L.URL + '#/library'); await p.waitForTimeout(900); await L.shot(p,'lib'); console.log('LIB', (await L.text(p)).slice(0,300));
  await p.locator('.lib-today, .today, button:has-text("Story of the day")').first().click().catch(e=>console.log('no today', e.message.slice(0,60))); await p.waitForTimeout(1200); await L.shot(p,'story'); console.log('STORY', p.url(), (await L.text(p)).slice(0,200));
  for (let i=0;i<40;i++){ const n=p.locator('button:has-text("➜"), button[aria-label*="sau"], button:has-text("Next")'); if(!(await n.count())) break; await n.last().click({timeout:1500}).catch(()=>{}); await p.waitForTimeout(400); const t=await L.text(p); if(/Quiz|question|\?/.test(t) && await p.locator('.opts button, button.choice').count()){ await L.autoplay(p, async()=>false, 1);} }
  await L.shot(p,'story-end'); console.log('STORY END', (await L.text(p)).slice(0,300));
  await p.goto(L.URL + '#/parent'); await p.waitForTimeout(500); await L.pin(p,'1234'); await p.waitForTimeout(800);
  await p.screenshot({path:'/tmp/qa/shots/zz-book.png', fullPage:true}); console.log('BOOK', (await L.text(p)).slice(0,400));
  console.log('ERRS', p.errs.filter(e=>!/404|Failed to load/.test(e)));
  await b.close();
})();
