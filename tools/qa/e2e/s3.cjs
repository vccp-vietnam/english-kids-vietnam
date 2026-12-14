const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await L.setup(p, { grade: 'Lớp 1', name: 'Na', mic: false });
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(400);
  await p.goto(L.URL + '#/english/g1'); await p.waitForTimeout(700); await L.shot(p,'units');
  console.log('UNITS', (await L.text(p)).slice(0,300));
  await p.locator('.unit.open').first().click(); await p.waitForTimeout(800); await L.shot(p,'unit-home');
  console.log('UH', await L.text(p));
  for (let s=0;s<8;s++){
    const steps = p.locator('.step7:not(.done)'); const k=await steps.count(); if(!k) break;
    const t0=(await steps.first().innerText()).replace(/\s+/g,' '); await steps.first().click(); await p.waitForTimeout(900); await L.shot(p,'s'+s+'-a');
    console.log('STEP',s,t0,'|', (await L.text(p)).slice(0,160));
    for(let i=0;i<120;i++){ if (await p.locator('.step7').count()) break; if (await p.getByText(/Back to|Done|Finish|Continue ➜|Next unit|Back to map/).count() && i>3 && !(await p.locator('.opts,.pool,.matchgrid,.bins').count())) { await L.autoplay(p, async()=>false,1);} else await L.autoplay(p, async()=>false, 1); if(i==5) await L.shot(p,'s'+s+'-b'); if (await p.locator('.done-scr').count() && !(await p.locator('.step7').count())) { await L.shot(p,'s'+s+'-done'); console.log('  DONE:', (await L.text(p)).slice(0,200)); const c=p.locator('button.btn',{hasText:/Continue|Next|OK|➜/}); if(await c.count()) await c.last().click(); await p.waitForTimeout(600);} }
  }
  await L.shot(p,'unit-end'); console.log('UNIT END', p.url(), (await L.text(p)).slice(0,300));
  await p.goto(L.URL + '#/english/g1'); await p.waitForTimeout(700); await L.shot(p,'units-after'); console.log('UNITS AFTER', (await L.text(p)).slice(0,200));
  await p.goto(L.URL + '#/words'); await p.waitForTimeout(700); await L.shot(p,'words'); console.log('WORDS', (await L.text(p)).slice(0,300));
  console.log('ERRS', p.errs.filter(e=>!/404|Failed to load/.test(e)));
  await b.close();
})();
