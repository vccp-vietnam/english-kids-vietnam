const L = require('./lib.cjs');
async function playLesson(p, pack, tag) {
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(300);
  await p.goto(L.URL + '#/lesson/' + pack); await p.waitForTimeout(300);
  // app redirects to map on first nav; open via evaluate hash
  await p.evaluate((h) => location.hash = h, '#/lesson/' + pack); await p.waitForTimeout(900);
  const stuck = [];
  for (let s = 0; s < 8; s++) {
    const steps = p.locator('.step7:not(.done):not(.chest)'); if (!(await steps.count())) break;
    const name = (await steps.first().innerText()).replace(/\s+/g, ' ');
    await steps.first().click({ force: true }); await p.waitForTimeout(800);
    let ok = false; let prev = ''; let same = 0;
    for (let i = 0; i < 150; i++) {
      if (await p.locator('.step7').count()) { ok = true; break; }
      if (await p.locator('.done-scr').count()) { const c = p.locator('button.btn', { hasText: /Continue/ }); if (await c.count()) { await c.last().click({ force: true }); await p.waitForTimeout(500); continue; } }
      const t = await L.text(p); if (t === prev) same++; else same = 0; prev = t;
      if (same > 12) { await L.shot(p, `${tag}-stuck-${s}`); stuck.push(name + ' :: ' + t.slice(0, 150)); break; }
      await L.autoplay(p, async () => false, 1);
    }
    if (!ok && !stuck.length) stuck.push(name + ' (timeout)');
    if (stuck.length) break;
  }
  const res = await L.text(p);
  console.log(tag, pack, stuck.length ? 'STUCK ' + stuck.join(' | ') : 'OK', '| home:', res.slice(0, 120));
}
(async () => {
  const { b, p } = await L.open();
  await L.setup(p, { grade: 'Lớp 3', name: 'Su', mic: false });
  const packs = process.argv.slice(2);
  for (const pk of packs) await playLesson(p, pk, pk.slice(0, 12)).catch(e => console.log('ERR', pk, e.message.slice(0, 100)));
  console.log('ERRS', p.errs.filter(e => !/404|Failed to load/.test(e)));
  await b.close();
})();
