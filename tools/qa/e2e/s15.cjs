const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await L.setup(p, { grade: 'Lớp 3', name: 'Su', mic: false });
  await p.evaluate(() => location.hash = '#/map'); await p.waitForTimeout(800);
  console.log('dock gift btn:', await p.locator('.gf-dock').count());
  // play one step of a lesson to earn gems
  await p.evaluate(() => location.hash = '#/lesson/g3-u1-hello'); await p.waitForTimeout(1000);
  await p.locator('.step7:not(.done):not(.chest)').first().click({ force: true }); await p.waitForTimeout(800);
  for (let i = 0; i < 150; i++) { if (await p.locator('.step7').count()) break; if (await p.locator('.done-scr').count()) { const c = p.locator('button.btn', { hasText: /Continue/ }); if (await c.count()) { await c.last().click({ force: true }); await p.waitForTimeout(500); continue; } } await L.autoplay(p, async () => false, 1); }
  await p.evaluate(() => location.hash = '#/map'); await p.waitForTimeout(800);
  console.log('badge:', await p.locator('.gf-badge').innerText().catch(() => 'none'));
  await L.shot(p, 'g-map');
  await p.locator('.gf-dock').click({ force: true }); await p.waitForTimeout(700);
  console.log('gifts page:', (await L.text(p)).slice(0, 250));
  await L.shot(p, 'g-shop');
  await p.locator('.gf-item', { hasText: 'Balloon' }).click({ force: true }); await p.waitForTimeout(500);
  console.log('sheet:', (await p.locator('.gf-buy').innerText()).replace(/\s+/g, ' '));
  await L.shot(p, 'g-buy');
  const btn = p.locator('.gf-buy button', { hasText: 'Đổi lấy' });
  if (await btn.count()) { await btn.click({ force: true }); await p.waitForTimeout(800); await L.shot(p, 'g-joy'); await p.locator('.gf-joy button').click({ force: true }); await p.waitForTimeout(600); await L.shot(p, 'g-cab'); console.log('cab:', (await L.text(p)).slice(0, 200)); }
  else await p.locator('.gf-buy button', { hasText: 'Đóng' }).click({ force: true });
  await p.locator('.gf-item.lock').first().click({ force: true }); await p.waitForTimeout(400);
  console.log('locked:', (await p.locator('.gf-buy').innerText()).replace(/\s+/g, ' '));
  await p.locator('.gf-buy button', { hasText: 'Đóng' }).click({ force: true });
  // parent
  await p.evaluate(() => location.hash = '#/parent'); await p.waitForTimeout(600);
  await L.pin(p, '1234'); await p.waitForTimeout(600);
  await p.locator('.bk-tabs button', { hasText: 'Tủ quà' }).click({ force: true }); await p.waitForTimeout(500);
  await p.locator('.bk-btn', { hasText: 'Một cây kem' }).click({ force: true }); await p.waitForTimeout(500);
  await L.shot(p, 'g-parent');
  console.log('parent:', (await L.text(p)).slice(0, 300));
  // seed many days + gems to view high-level look
  await p.evaluate(async () => {
    const dbs = await indexedDB.databases(); const name = dbs.map((d) => d.name).find((n) => n.includes('vietkids'));
    const req = indexedDB.open(name); await new Promise((r) => req.onsuccess = r); const db = req.result;
    const tx = db.transaction('rewards', 'readwrite'); const st = tx.objectStore('rewards');
    const all = await new Promise((r) => { const q = st.getAll(); q.onsuccess = () => r(q.result); });
    const g = all.find((x) => x.childId.startsWith('gift:')) || { childId: 'gift:' + all.find((x)=>!x.childId.startsWith('_'))?.childId, gems:0, earned:0, days:[], streak:0, lastDay:null, owned:[], pending:[], delivered:[], log:[], listenCarry:0 };
    g.days = Array.from({ length: 35 }, (_, i) => `2026-10-${String(i + 1).padStart(2, '0')}`); g.gems = 3000; g.streak = 9;
    g.owned.push({ id: 'teddy', at: '' }, { id: 'bike', at: '' }, { id: 'unicorn', at: '' });
    st.put(g); await new Promise((r) => tx.oncomplete = r);
  });
  await p.evaluate(() => location.hash = '#/map'); await p.waitForTimeout(500);
  await p.evaluate(() => location.hash = '#/gifts'); await p.waitForTimeout(800);
  await L.shot(p, 'g-shop-rich');
  await p.locator('.gf-item', { hasText: 'Ice' }).count();
  await p.locator('.seg button', { hasText: 'Tủ của con' }).click({ force: true }); await p.waitForTimeout(600);
  await p.screenshot({ path: '/tmp/qa/shots/g-cab-rich.png', fullPage: true });
  await p.locator('.seg button', { hasText: 'Tủ quà' }).click({ force: true }); await p.waitForTimeout(300);
  await p.locator('.gf-item', { hasText: 'Kite' }).click({ force: true }); await p.waitForTimeout(300);
  await p.locator('.gf-buy button', { hasText: 'Đổi lấy' }).click({ force: true }); await p.waitForTimeout(700);
  await L.shot(p, 'g-joy'); console.log('joy:', (await p.locator('.gf-joy').innerText()).replace(/\s+/g,' '));
  await p.locator('.gf-joy button').click({ force: true }); await p.waitForTimeout(300);
  await p.locator('.seg button', { hasText: 'Tủ quà' }).click({ force: true }); await p.waitForTimeout(300);
  await p.locator('.gf-item', { hasText: 'Một cây kem' }).click({ force: true }); await p.waitForTimeout(300);
  await p.locator('.gf-buy button', { hasText: 'Đổi lấy' }).click({ force: true }); await p.waitForTimeout(700);
  console.log('joyfam:', (await p.locator('.gf-joy').innerText()).replace(/\s+/g,' '));
  await p.locator('.gf-joy button').click({ force: true }); await p.waitForTimeout(300);
  console.log('cab2:', (await L.text(p)).slice(150, 400));
  await p.evaluate(() => location.hash = '#/parent'); await p.waitForTimeout(600);
  if (await p.locator('.keypad').count()) await L.pin(p, '1234'); await p.waitForTimeout(600);
  await p.locator('.bk-tabs button', { hasText: 'Tủ quà' }).click({ force: true }); await p.waitForTimeout(500);
  await L.shot(p, 'g-parent-pending');
  await p.locator('.bk-btn', { hasText: 'Đã trao' }).click({ force: true }); await p.waitForTimeout(500);
  console.log('after deliver pending:', await p.locator('.bk-btn', { hasText: 'Đã trao' }).count());
  // audio: leave page, nothing playing
  console.log('errors:', p.errs);
  await b.close();
})();
