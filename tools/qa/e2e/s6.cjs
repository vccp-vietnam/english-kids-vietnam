const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await L.setup(p, { grade: 'Lớp 5', name: 'Khoa' });
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(400);
  // add second child
  await p.goto(L.URL + '#/who'); await p.waitForTimeout(500); console.log('WHO', await L.text(p)); await L.shot(p,'who');
  const add = p.getByText(/Thêm|Add/).first(); await add.click({force:true}); await p.waitForTimeout(400); console.log('ADD', (await L.text(p)).slice(0,120));
  if (await p.locator('.keypad').count()) { await L.pin(p,'1234'); await p.waitForTimeout(500); }
  await p.fill('input[placeholder="Ví dụ: Bống"]', 'Mít'); await p.locator('.grades button', { hasText: 'Lớp 1' }).first().click({force:true}); await p.getByText('Tạo hồ sơ').click({force:true}); await p.waitForTimeout(600);
  console.log('AFTER ADD', p.url(), (await L.text(p)).slice(0,100));
  await p.goto(L.URL + '#/who'); await p.waitForTimeout(500); console.log('WHO2', await L.text(p)); await L.shot(p,'who2');
  // parent: set screen limit 15 for Khoa
  await p.getByText('Sổ liên lạc (phụ huynh)').click({force:true}); await p.waitForTimeout(400); if (await p.locator('.keypad').count()) await L.pin(p,'1234'); await p.waitForTimeout(600);
  await L.shot(p,'book-2kids'); console.log('BOOK', (await L.text(p)).slice(0,200));
  await p.locator('.bk-tabs button',{hasText:'Cài đặt'}).click({force:true}); await p.waitForTimeout(300);
  await p.locator('select').first().selectOption({index:1}); await p.waitForTimeout(300);
  // change PIN
  await p.getByText('Đổi PIN').click({force:true}); await p.waitForTimeout(300); await L.shot(p,'pinchange'); console.log('PINCHG', (await L.text(p)).slice(-300));
  const ins = p.locator('.bk-card input[type=password], .bk-card input[inputmode=numeric]'); console.log('inputs', await ins.count());
  for (const [k,v] of [['Mã PIN hiện tại','1234']]) {}
  const n = await ins.count(); for (let i=0;i<n;i++){ console.log(' input', i, await ins.nth(i).getAttribute('placeholder'), await ins.nth(i).getAttribute('type')); }
  if (n>=3){ await ins.nth(0).fill('1234'); await ins.nth(1).fill('5678'); await ins.nth(2).fill('5678'); await p.locator('.bk-card button',{hasText:'Xác nhận'}).last().click({force:true}); await p.waitForTimeout(600); console.log('PIN RES', (await L.text(p)).slice(-250)); }
  // exit and check limit for Khoa
  await p.locator('button[aria-label]').first().click({force:true}).catch(()=>{}); await p.waitForTimeout(500);
  console.log('EXIT ->', p.url());
  await p.goto(L.URL + '#/parent'); await p.waitForTimeout(500); console.log('PARENT AGAIN', (await L.text(p)).slice(0,80));
  await L.pin(p,'5678'); await p.waitForTimeout(600); console.log('NEW PIN OK?', (await L.text(p)).slice(0,60));
  await b.close();
})();
