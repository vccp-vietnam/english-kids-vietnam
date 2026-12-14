const L = require('./lib.cjs');
(async () => {
  for (const [tag, vp] of [['tab', { width: 820, height: 1180 }], ['small', { width: 320, height: 568 }]]) {
    const { b, p } = await L.open({ viewport: vp });
    await L.setup(p, { grade: 'Lớp 2', name: 'Bi' });
    for (const r of ['/map', '/kinder', '/english/g2', '/math', '/library', '/words']) {
      await p.evaluate((h) => location.hash = h, '#' + r); await p.waitForTimeout(900);
      const ov = await p.evaluate(() => { const w = document.documentElement.clientWidth; return [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > w + 2; }).slice(0, 3).map(e => e.className + ':' + Math.round(e.getBoundingClientRect().right)); });
      if (ov.length) console.log(tag, r, 'OVERFLOW', ov);
      await p.screenshot({ path: `/tmp/qa/shots/${tag}${r.replace(/\//g, '_')}.png` });
    }
    await p.evaluate((h) => location.hash = h, '#/english/g2'); await p.waitForTimeout(600); await p.locator('.unit.open').first().click({force:true}); await p.waitForTimeout(800);
    await p.locator('.step7').nth(2).click({force:true}); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/qa/shots/${tag}_talk.png` });
    console.log(tag, 'errs', p.errs.filter(e => !/404|Failed to load/.test(e)));
    await b.close();
  }
})();
