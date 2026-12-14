const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await p.goto(L.URL); await p.waitForTimeout(800);
  await p.getByText('Bắt đầu cho con học').click(); await p.waitForTimeout(400); await p.getByText('Bắt đầu thiết lập').click();
  await L.pin(p, '1234'); await p.getByText('Tiếp tục').click(); await L.pin(p, '1234'); await p.getByText('Xác nhận').click(); await p.waitForTimeout(300);
  await p.locator('input:not([type=checkbox])').first().fill('mi'); await p.locator('button.btn', { hasText: 'Tiếp tục' }).first().click(); await p.waitForTimeout(300);
  await p.locator('input[type=checkbox]').check(); await p.getByText('Tiếp tục').click();
  console.log('MIC', (await L.text(p)).slice(0,40));
  await p.getByText('Đồng ý cho dùng micro').click(); await p.waitForTimeout(400);
  await p.screenshot({path:'/tmp/qa/shots/share-step.png'}); console.log('SHARE', (await L.text(p)).slice(0,120));
  await p.getByText('Đồng ý chia sẻ tiến độ học tập').click(); await p.waitForTimeout(500);
  console.log('NEXT', p.url(), (await L.text(p)).slice(0,60));
  await p.fill('input[placeholder="Ví dụ: Bống"]', 'Su'); await p.locator('.grades button', { hasText: 'Lớp 3' }).first().click(); await p.getByText('Tạo hồ sơ').click(); await p.waitForTimeout(400);
  await p.goto(L.URL + '#/parent'); await p.waitForTimeout(400); await L.pin(p,'1234'); await p.waitForTimeout(600);
  console.log('BOOK has ask?', (await L.text(p)).includes('Chia sẻ tiến độ học tập với VietKids'));
  console.log('ERRS', p.errs.filter(e=>!/404|Failed to load/.test(e)));
  await b.close();
})();
