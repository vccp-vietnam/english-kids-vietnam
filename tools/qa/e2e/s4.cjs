const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await L.setup(p, { grade: 'Lớp 2', name: 'Bi' });
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(400);
  await p.goto(L.URL + '#/parent'); await p.waitForTimeout(500); await L.pin(p,'1234'); await p.waitForTimeout(700);
  await L.shot(p,'book'); console.log('BOOK', await L.text(p));
  const tabs = await p.locator('.bk-tabs button').allInnerTexts(); console.log('TABS', tabs);
  for (let i=0;i<tabs.length;i++){ await p.locator('.bk-tabs button').nth(i).click(); await p.waitForTimeout(600); await L.shot(p,'tab'+i); const full=await p.screenshot({path:`/tmp/qa/shots/full-tab${i}.png`, fullPage:true}); console.log('TAB',tabs[i].replace(/\s+/g,' '),'::', (await p.locator('body').innerText()).replace(/\s+/g,' ').slice(0,900)); }
  console.log('ERRS', p.errs.filter(e=>!/404|Failed to load/.test(e)));
  await b.close();
})();
