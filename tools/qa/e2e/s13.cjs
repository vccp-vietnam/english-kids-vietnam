const L = require('./lib.cjs');
(async () => {
  const { b, p, ctx } = await L.open();
  const reqs=[]; await ctx.route('https://script.google.com/**', r => { reqs.push(r.request().postData()); r.fulfill({status:200, body:'ok'}); });
  await p.goto(L.URL); await p.waitForTimeout(800);
  await p.getByText('Bắt đầu cho con học').click(); await p.waitForTimeout(400); await p.getByText('Bắt đầu thiết lập').click();
  await L.pin(p, '1234'); await p.getByText('Tiếp tục').click(); await L.pin(p, '1234'); await p.getByText('Xác nhận').click(); await p.waitForTimeout(300);
  await p.locator('input:not([type=checkbox])').first().fill('mi'); await p.locator('button.btn', { hasText: 'Tiếp tục' }).first().click(); await p.waitForTimeout(300);
  await p.locator('input[type=checkbox]').check(); await p.getByText('Tiếp tục').click();
  await p.getByText('Đồng ý cho dùng micro').click(); await p.waitForTimeout(400);
  await p.locator('select.prov').selectOption('Thái Nguyên'); await p.screenshot({path:'/tmp/qa/shots/share-prov.png'});
  await p.getByText('Đồng ý chia sẻ tiến độ học tập').click(); await p.waitForTimeout(4500);
  reqs.forEach(r=>console.log(r.slice(0,300)));
  await b.close();
})();
