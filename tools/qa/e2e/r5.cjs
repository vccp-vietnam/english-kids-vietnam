const L = require('./lib.cjs');
(async () => {
  const A = await L.open();
  const p = A.p;
  await L.setup(p, { grade: 'Lớp 4', name: 'Tom' });
  await p.goto(L.URL + '#/who'); await p.waitForTimeout(400);
  await p.getByText('Sổ liên lạc (phụ huynh)').click(); await L.pin(p, '1234'); await p.waitForTimeout(500);
  console.log('BOOK', (await L.text(p)).slice(0, 300)); await L.shot(p, 'book');
  await p.locator('.bk-tabs button', { hasText: 'Chuyển máy' }).click(); await p.waitForTimeout(300);
  await p.getByText('Tạo mã QR chuyển máy').click(); await p.waitForTimeout(800); await L.shot(p, 'qr');
  const packed = await p.locator('textarea.bk-pack').inputValue();
  const code = (await L.text(p)).match(/mã ghép ([A-Z0-9-]+)/)?.[1];
  console.log('PACK len', packed.length, 'code', code);
  // Máy B
  const B = await L.open({ viewport: { width: 320, height: 568 } });
  const q = B.p;
  await q.goto(L.URL); await q.waitForTimeout(700); await L.shot(q, 'B-about-small');
  await q.getByText('Nhận dữ liệu sang đây').click(); await q.waitForTimeout(400);
  await q.getByRole('button',{name:'🧾 Dán mã sao lưu'}).click(); await q.locator('textarea').fill(packed);
  const inps = q.locator('input'); console.log('inputs', await inps.count()); await inps.last().fill(code || '');
  await L.shot(q, 'B-paste');
  await q.getByText('Nhận dữ liệu vào máy này').click(); await q.waitForTimeout(2500);
  console.log('B AFTER', q.url(), (await L.text(q)).slice(0, 200)); await L.shot(q, 'B-after');
  await q.goto(L.URL + '#/map'); await q.waitForTimeout(800); await L.shot(q, 'B-map-small'); console.log('B MAP', q.url(), (await L.text(q)).slice(0,100));
  // Zalo
  const Z = await L.open({ userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-A536E Build/TP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36 Zalo android/12' });
  Z.p.on('framenavigated', f => console.log('NAV', f.url().slice(0, 80)));
  await Z.p.goto(L.URL).catch(e=>console.log('zgoto',e.message.slice(0,80))); await Z.p.waitForTimeout(1500); console.log('ZALO', (await L.text(Z.p).catch(()=>'')).slice(0, 200));
  const Zi = await L.open({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Zalo iOS/500' });
  await Zi.p.goto(L.URL); await Zi.p.waitForTimeout(1200); await L.shot(Zi.p, 'zalo-ios'); console.log('ZALO iOS', (await L.text(Zi.p)).slice(0, 150));
  // Offline: after first load with SW
  await p.goto(L.URL + '#/map'); await p.waitForTimeout(3000);
  await A.ctx.setOffline(true);
  await p.reload().catch(e => console.log('offline reload err', e.message.slice(0, 80))); await p.waitForTimeout(1500);
  console.log('OFFLINE', p.url(), (await L.text(p).catch(()=>'?')).slice(0, 100));
  await p.goto(L.URL + '#/english/g4').catch(()=>{}); await p.waitForTimeout(800); await p.locator('.unit.open').nth(3).click().catch(()=>{}); await p.waitForTimeout(1500);
  console.log('OFFLINE LESSON', p.url(), (await L.text(p).catch(()=>'?')).slice(0, 150)); await L.shot(p, 'offline-lesson');
  for (const x of [A, B, Z, Zi]) await x.b.close();
})();
