// (b) Luồng theo vai: bé 5 tuổi, bé lớp 3, bố mẹ – ở 360x640 và 390x844.
const L = require('./lib.cjs');
const { chromium } = require('playwright');
const { rules } = L;
const P = 'b';
const VPS = process.env.QA_ONE ? [{ w: 360, h: 640 }] : [{ w: 360, h: 640 }, { w: 390, h: 844 }];

function declareAll() {
  L.declare(P, 'b-overflow', 'Không bị tràn ngang (cuộn ngang) trên màn hình điện thoại', 'nặng');
  L.declare(P, 'b-font', `Chữ chính không nhỏ hơn ${rules.ui.minFontPx}px`, 'vừa');
  L.declare(P, 'b-tap', `Nút bấm không nhỏ hơn ${rules.ui.minTapPx}px (ngón tay trẻ em)`, 'vừa');
  L.declare(P, 'b-nolabel', 'Nút không chữ và không nhãn đọc (nghi nút chết / không truy cập được)', 'nhẹ');
  L.declare(P, 'b-disabled', 'Không có nút bị vô hiệu (disabled) khiến bé bấm không phản hồi', 'vừa');
  L.declare(P, 'b-dupnav', 'Danh sách Unit không lặp lại nút chọn lớp (đã có bản đồ)', 'vừa');
  L.declare(P, 'b-enonly', 'Hướng dẫn cho bé có kèm tiếng Việt (heuristic: chỉ liệt kê)', 'nhẹ');
  L.declare(P, 'b-console', 'Không có lỗi console / lỗi JavaScript khi dùng', 'nặng');
  L.declare(P, 'b-speak-nomic', 'Mọi màn bước "Speak/nói" có nút micro (🎤)', 'nặng');
  L.declare(P, 'b-latency', 'Bấm ▶ bắt đầu bước thì vào bài trong ≤ 1,5 giây (bé không bấm lại nhiều lần)', 'vừa');
  L.declare(P, 'b-noexit', 'Mọi màn đang học đều có nút thoát (✕ / ←)', 'vừa');
  L.declare(P, 'b-stuck', 'Làm được hết các bước của bài mà không bị kẹt', 'nặng');
  L.declare(P, 'b-deadhot', 'Mọi đảo/nút trên bản đồ bấm vào có chuyển trang (không nút chết)', 'nặng');
  L.declare(P, 'b-taps-k', `Bé 5 tuổi: từ bản đồ vào bài ≤ ${rules.ui.maxTapsToLesson.k} lần bấm`, 'vừa');
  L.declare(P, 'b-taps-g3', `Bé lớp 3: từ bản đồ vào bài ≤ ${rules.ui.maxTapsToLesson.g3} lần bấm`, 'vừa');
  L.declare(P, 'b-parent', 'Bố mẹ mở được Sổ liên lạc bằng PIN và thấy tiến độ của bé', 'nặng');
  L.declare(P, 'b-done-k', 'Bé 5 tuổi hoàn thành được 1 bài Mầm non', 'nặng');
  L.declare(P, 'b-done-g3', 'Bé lớp 3 đi hết các bước của 1 Unit', 'nặng');
}

async function newPage(browser, url, vp, noPerm) {
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'vi-VN', permissions: noPerm ? [] : ['microphone'] });
  const p = await ctx.newPage(); L.attachErrors(p, rules.ignoreConsoleRegex);
  return { ctx, p };
}
const sig = async (p) => (await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 60))).trim();

/** Chơi trong player cho tới khi thoát; audit từng màn mới. */
async function playLesson(p, tag, state, limit = 220) {
  let last = '', same = 0, audited = 0, started = false;
  for (let i = 0; i < limit; i++) {
    const inPlayer = (await p.locator('button[class*=step]').count()) === 0 && /#\/(lesson|kinder)\/./.test(p.url());
    if (inPlayer) started = true; else if (started) return true; else if (!/#\/(lesson|kinder)\/./.test(p.url()) || (await p.locator('button[class*=step]').count())) return false;
    const s = await sig(p);
    if (s !== last) {
      same = 0; last = s;
      if (audited < 14) { audited++; const r = await L.audit(p, P, `${tag}#${audited}`);
        if (!/^[✕←]/.test(s)) L.viol(P, 'b-noexit', 'Mọi màn đang học đều có nút thoát (✕ / ←)', 'vừa', `${tag}#${audited}`, `màn "${s.slice(0, 30)}" không có nút thoát`, r && r.shot || await L.shot(p, tag + '-noexit')); if (r && state.speak && !r.m.mic && /Say|nói|Speak|🎤/i.test(s + state.step)) { /* nhận diện ở dưới */ }
        if (r && /speak|nói|thử thách nói/i.test(state.step) && !r.m.mic && !/Continue|Great job|Amazing|Awesome|⭐⭐/.test(s) && !(await p.locator('.opt,.keypad').count()) && !/Next ➜|Chant|Đọc theo/.test(s + (await p.locator('.btn.lime').allInnerTexts()).join(''))) L.viol(P, 'b-speak-nomic', 'Mọi màn bước "Speak/nói" có nút micro (🎤)', 'nặng', `${tag}#${audited}`, `màn "${s.slice(0, 30)}" không có nút micro`, r.shot || await L.shot(p, tag + '-nomic')); }
    } else if (++same > 14) { L.viol(P, 'b-stuck', 'Làm được hết các bước của bài mà không bị kẹt', 'nặng', tag, `kẹt ở "${s.slice(0, 40)}"`, await L.shot(p, tag + '-stuck')); return false; }
    await L.stepAct(p); await p.waitForTimeout(220);
  }
  return started;
}

/** Vòng chơi chung: trang danh sách bước (.step4/.step7) → bấm ▶ → chơi trong player → quay lại. */
async function runSteps(p, tag, needed, rec) {
  const state = { step: '' }; let maxDone = 0, guard = 0, okCount = 0;
  await p.locator('button[class*=step]').first().waitFor({ timeout: 6000 }).catch(() => {});
  for (let r = 0; r < needed * 2 + 2; r++) {
    if (!/#\/(lesson|kinder)\/./.test(p.url())) break;
    const stepsSel = 'button[class*=step]';
    if (await p.locator(stepsSel).count()) {
      maxDone = Math.max(maxDone, await p.locator(stepsSel + '.done').count());
      state.step = await p.locator(stepsSel + '.next').first().innerText().catch(() => '');
      const go = p.locator('.btn.lime.wide:visible').first();
      if (!(await go.count()) || maxDone >= needed) break;
      if (!rec.steps) {
        rec.steps = await p.locator(stepsSel).allInnerTexts();
        await L.audit(p, P, `${tag}-steps`);
        // Bài Mầm non tự vào bước đầu, không cần bấm ▶: đo đúng số lần bấm của bé.
        if (/#\/kinder\//.test(p.url()) && await p.waitForFunction(() => !document.querySelector('button[class*=step]'), null, { timeout: 4000 }).then(() => true, () => false)) {
          rec.firstTaps ??= rec.taps; rec.reached = true;
          if (await playLesson(p, `${tag}-s${r + 1}`, state)) okCount++;
          continue;
        }
      }
      const t0 = Date.now(); await go.click({ force: true }); rec.taps++; rec.firstTaps ??= rec.taps;
      await p.waitForFunction(() => !document.querySelector('button[class*=step]'), null, { timeout: 8000 }).catch(() => {});
      const lat = Date.now() - t0; rec.lat = Math.max(rec.lat || 0, lat);
      if (lat > 1500) L.viol(P, 'b-latency', 'Bấm ▶ bắt đầu bước thì vào bài trong ≤ 1,5 giây (bé không bấm lại nhiều lần)', 'vừa', `${tag} bước ${r + 1}`, `${(lat / 1000).toFixed(1)}s`);
      rec.reached = true;
    }
    const ok = await playLesson(p, `${tag}-s${r + 1}`, state);
    if (ok) okCount++; else if (guard++ > 1) break;
  }
  if (await p.locator('button[class*=step]').count()) maxDone = Math.max(maxDone, await p.locator('button[class*=step].done').count());
  rec.done = maxDone;
  return Math.max(maxDone, okCount);
}

async function role5(browser, url, vp) {
  const tag = `k-${vp.w}`; const { ctx, p } = await newPage(browser, url, vp);
  await L.setup(p, url, { grade: 'Mầm non' });
  if (!(await L.toMap(p))) { await p.goto(url + '#/map'); await p.waitForTimeout(600); await L.closeHello(p); }
  await L.audit(p, P, `${tag}-map`);
  const rec = { taps: 0 };
  await p.locator('.hot').nth(0).click({ force: true }); rec.taps++; await p.waitForTimeout(500);
  await L.audit(p, P, `${tag}-kinder`);
  await p.locator('.topic').first().click({ force: true }); rec.taps++; await p.waitForTimeout(600);
  const sheet = p.locator('.btn.lime:visible').first();
  if (await sheet.waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) { await sheet.click({ force: true }); rec.taps++; await p.waitForTimeout(600); }
  L.viol(P, 'b-warmup-k', 'Mầm non: vào bài lần đầu trong ngày có khởi động âm', 'nặng', await p.getByText('Sound warm-up').first().waitFor({ timeout: 4000 }).then(() => null, () => tag), 'không thấy "Sound warm-up"');
  await runSteps(p, tag, 4, rec);
  const done = rec.done; // chỉ đếm bước đã có dấu ✓, không tính lượt khởi động âm
  // Mầm non: bước "Chữ & âm" do app thêm lúc chạy (không nằm trong file bài) nên soát ngay trên màn chủ đề
  L.viol(P, 'b-phonics-k', 'Mầm non: chủ đề có bước phonics "Chữ & âm"', 'nặng', (rec.steps || []).some((t) => /Letters|Chữ & âm/.test(t)) ? null : tag, `không thấy bước "Chữ & âm": ${(rec.steps || []).join(' | ').replace(/\s+/g, ' ')}`);
  const lim = rules.ui.maxTapsToLesson.k, tapsToStart = rec.firstTaps || rec.taps;
  L.viol(P, 'b-taps-k', `Bé 5 tuổi: từ bản đồ vào bài ≤ ${lim} lần bấm`, 'vừa', tapsToStart > lim || !rec.reached ? tag : null, `${tapsToStart} lần bấm (đảo → chủ đề → Play)${rec.reached ? '' : ', chưa vào được bài'}`);
  if (done < 4) L.viol(P, 'b-done-k', 'Bé 5 tuổi hoàn thành được 1 bài Mầm non', 'nặng', tag, `mới xong ${done}/4 phần (Nghe/Nói/Vận động/Chơi)`, await L.shot(p, tag + '-incomplete'));
  await L.audit(p, P, `${tag}-end`);
  if (p.errs.length) L.viol(P, 'b-console', 'Không có lỗi console / lỗi JavaScript khi dùng', 'nặng', tag, p.errs[0], await L.shot(p, tag + '-err'));
  await ctx.close(); return tapsToStart;
}

// opts.nomic: bố mẹ CHƯA cho dùng micro + trình duyệt CHƯA cấp quyền (mục 19: bước Speak vẫn phải có nút 🎤).
async function role3(browser, url, vp, opts = {}) {
  const tag = `g3-${opts.nomic ? 'nomic-' : ''}${vp.w}`; const { ctx, p } = await newPage(browser, url, vp, opts.nomic);
  await L.setup(p, url, { grade: 'Lớp 3', mic: !opts.nomic });
  await L.toMap(p); await L.audit(p, P, `${tag}-map`);
  const n = await p.locator('.hot').count();
  for (let i = 0; i < n; i++) {
    const before = p.url(); await p.locator('.hot').nth(i).click({ force: true, timeout: 5000 }).catch(() => {}); await p.waitForTimeout(450);
    if (p.url() === before) L.viol(P, 'b-deadhot', 'Mọi đảo/nút trên bản đồ bấm vào có chuyển trang (không nút chết)', 'nặng', `${tag} đảo#${i + 1}`, 'bấm không chuyển trang', await L.shot(p, tag + '-dead'));
    await p.goto(url + '#/map'); await p.waitForTimeout(450);
  }
  const rec = { taps: 0 };
  await p.locator('.hot').nth(3).click({ force: true }); rec.taps++; await p.waitForTimeout(500);
  await L.audit(p, P, `${tag}-units`);
  await p.locator('.unit.open').first().click({ force: true }); rec.taps++; await p.waitForTimeout(600);
  const done = await runSteps(p, tag, 6, rec);
  const lim = rules.ui.maxTapsToLesson.g3, tapsToStart = rec.firstTaps || rec.taps;
  L.viol(P, 'b-taps-g3', `Bé lớp 3: từ bản đồ vào bài ≤ ${lim} lần bấm`, 'vừa', tapsToStart > lim ? tag : null, `${tapsToStart} lần bấm (đảo → Unit → ▶)`);
  if (done < 6) L.viol(P, 'b-done-g3', 'Bé lớp 3 đi hết các bước của 1 Unit', 'nặng', tag, `mới xong ${done}/6 bước`, await L.shot(p, tag + '-incomplete'));
  await L.audit(p, P, `${tag}-unit-end`);
  if (p.errs.length) L.viol(P, 'b-console', 'Không có lỗi console / lỗi JavaScript khi dùng', 'nặng', tag, p.errs[0], await L.shot(p, tag + '-err'));
  await ctx.close();
}

async function roleParent(browser, url, vp) {
  const tag = `parent-${vp.w}`; const { ctx, p } = await newPage(browser, url, vp);
  await L.setup(p, url, { grade: 'Lớp 3' });
  await p.goto(url + '#/parent'); await p.waitForTimeout(800);
  await L.audit(p, P, `${tag}-pin`);
  await L.pin(p, rules.ui.pin);
  await p.locator('button.btn').filter({ hasText: /Mở|Xác nhận|OK/ }).first().click().catch(() => {}); await p.waitForTimeout(900);
  const r = await L.audit(p, P, `${tag}-sổ`);
  const txt = await p.locator('body').innerText();
  const ok = /Sổ liên lạc|tiến độ|Tiến độ|Su\b/.test(txt) && !/Nhập PIN|Mã PIN/i.test(txt.slice(0, 80));
  const sh = await L.shot(p, tag + '-so');
  L.viol(P, 'b-parent', 'Bố mẹ mở được Sổ liên lạc bằng PIN và thấy tiến độ của bé', 'nặng', ok ? null : tag, 'không thấy Sổ liên lạc sau khi nhập PIN', sh);
  const tabs = p.locator('[role=tab],.tabs button'); const tn = Math.min(await tabs.count(), 4);
  for (let i = 0; i < tn; i++) { await tabs.nth(i).click().catch(() => {}); await p.waitForTimeout(400); await L.audit(p, P, `${tag}-tab${i + 1}`); }
  if (p.errs.length) L.viol(P, 'b-console', 'Không có lỗi console / lỗi JavaScript khi dùng', 'nặng', tag, p.errs[0], await L.shot(p, tag + '-err'));
  await ctx.close();
}

async function run(url) {
  declareAll();
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const out = { taps: {} };
  for (const vp of VPS) {
    for (const [name, fn] of [['bé 5 tuổi', role5], ['bé lớp 3', role3], ['bé lớp 3 chưa cấp micro', (b, u, v) => role3(b, u, v, { nomic: true })], ['bố mẹ', roleParent]]) {
      if (name === 'bé lớp 3 chưa cấp micro' && vp !== VPS[0]) continue;
      if (process.env.QA_ONLY && !process.env.QA_ONLY.split(',').includes(name)) continue;
      const t0 = Date.now();
      try { const r = await fn(browser, url, vp); if (name === 'bé 5 tuổi') out.taps[vp.w] = r; }
      catch (e) { L.viol(P, 'b-stuck', 'Làm được hết các bước của bài mà không bị kẹt', 'nặng', `${name} ${vp.w}px`, 'lỗi chạy: ' + e.message.split('\n')[0].slice(0, 80)); }
      console.log(`  [b] ${name} ${vp.w}x${vp.h}: ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }
  await browser.close(); return out;
}
module.exports = { run };
