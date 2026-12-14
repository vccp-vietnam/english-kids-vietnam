const L = require('./lib.cjs');
(async () => {
  const { b, p, ctx } = await L.open();
  await L.setup(p, { grade: 'Lớp 2', name: 'Bi' });
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(600); console.log('MAP w/o placement?', p.url());
  // Parent from map: how?
  await p.locator('button.who').click(); await p.waitForTimeout(500); console.log('WHO', await L.text(p));
  await p.getByText('Sổ liên lạc (phụ huynh)').click(); await p.waitForTimeout(400);
  // wrong pin x5
  for (let i=0;i<5;i++){ await L.pin(p,'9999'); await p.waitForTimeout(300); const t=await L.text(p); if(i>=2) console.log('WRONG',i,t.slice(0,160)); const ok=p.locator('button.btn',{hasText:/Mở|Xác nhận|OK/}); if(await ok.count()) await ok.first().click().catch(()=>{}); await p.waitForTimeout(200);}
  await L.shot(p,'pin-locked');
  await p.getByText('Quên PIN?').click(); await p.waitForTimeout(300);
  await p.getByText('Trả lời câu hỏi bảo mật').click(); await p.locator('input').first().fill('MI '); await p.getByText('Tiếp tục').click(); await p.waitForTimeout(500);
  console.log('AFTER ANSWER', await L.text(p)); await L.shot(p,'forgot-answer');
  await b.close();
})();
