const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await p.clock.install();
  await L.setup(p, { grade: 'Lớp 5', name: 'Khoa' });
  await p.goto(L.URL + '#/parent'); await p.waitForTimeout(500); await L.pin(p,'1234'); await p.waitForTimeout(500);
  await p.locator('.bk-tabs button',{hasText:'Cài đặt'}).click({force:true}); await p.waitForTimeout(300);
  await p.locator('select:has(option:text-is("15 phút"))').selectOption({label:'15 phút'}); await p.waitForTimeout(300);
  await p.goto(L.URL + '#/math'); await p.waitForTimeout(800); await L.shot(p,'math'); console.log('MATH', (await L.text(p)).slice(0,300));
  await p.locator('.rles').first().click({force:true}); await p.waitForTimeout(900); console.log('ML', (await L.text(p)).slice(0,250)); await L.shot(p,'mathles');
  await p.clock.runFor('16:00'); await p.waitForTimeout(1500); await L.shot(p,'after16'); console.log('AFTER 16m', p.url(), (await L.text(p)).slice(0,200));
  await b.close();
})();
