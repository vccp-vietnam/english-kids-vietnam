const L = require('./lib.cjs');
(async () => {
  const { b, p } = await L.open();
  await L.setup(p, { grade: 'Mầm non', name: 'Bông' }).catch(e=>console.log('setup err', e.message.slice(0,150)));
  console.log('AFTER SETUP', p.url(), await L.text(p)); await L.shot(p,'k-afterprofile');
  const go = p.getByText("Let's go!"); if (await go.count()) { await go.click(); await L.autoplay(p, async () => (await p.getByText('Start!').count()) > 0, 30); console.log('PLACE', await L.text(p)); await p.getByText('Start!').click(); await p.waitForTimeout(500);}
  if (p.url().includes('install')) await p.getByText('Để sau').click();
  await p.waitForTimeout(600); console.log('MAP', p.url(), await L.text(p)); await L.shot(p,'k-map');
  await p.goto(L.URL + '#/kinder'); await p.waitForTimeout(800); await L.shot(p,'k-village'); console.log('VILLAGE', await L.text(p));
  // full lesson on first topic
  const cards = p.locator('.kv-topic, .topic, button:has-text("Play")');
  console.log('buttons', (await p.locator('button').allInnerTexts()).slice(0,40));
  await b.close();
})();
