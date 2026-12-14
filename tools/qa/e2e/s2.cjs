const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await L.setup(p, { grade: 'Mầm non', name: 'Bông' });
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(500);
  await p.goto(L.URL + '#/kinder'); await p.waitForTimeout(600);
  await p.getByText('Food').click({force:true}); await p.waitForTimeout(300); await L.shot(p,'sheet');
  await p.getByText('Play').last().click({force:true}); await p.waitForTimeout(800); await L.shot(p,'lesson-home');
  console.log('LH', await L.text(p));
  let last='';
  for (let s=0;s<4;s++){
    const big = p.locator('button.btn.lime.wide'); if(!(await big.count())) break;
    console.log('STEP', await big.innerText()); await big.click(); await p.waitForTimeout(900); await L.shot(p,'step'+s+'-start');
    console.log(' first screen:', (await L.text(p)).slice(0,200));
    for(let i=0;i<80;i++){ const t=await L.text(p); if(t.includes('Super!')||(await p.locator('.steps4').count())) break;
      if (await p.locator('.tpr').count()) { await p.getByText('Done!').click(); await p.waitForTimeout(300); continue; }
      await L.autoplay(p, async()=>false, 1); if(i==6) await L.shot(p,'step'+s+'-mid'); }
    await L.shot(p,'step'+s+'-end'); console.log(' end:', (await L.text(p)).slice(0,200));
  }
  console.log('FINAL', await L.text(p));
  await p.goto(L.URL + '#/kinder'); await p.waitForTimeout(600); await L.shot(p,'village-after');
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(600); console.log('MAP', (await L.text(p)).slice(0,60));
  console.log('ERRS', p.errs.filter(e=>!/404|Failed to load/.test(e)));
  await b.close();
})();
