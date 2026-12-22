// (c) Trình duyệt: Chromium Android, iPhone Safari (giả lập UA), Zalo in-app.
const fs = require('fs');
const L = require('./lib.cjs');
const { chromium } = require('playwright');
const { rules } = L;
const WEBKIT = fs.existsSync('/opt/pw-browsers') && fs.readdirSync('/opt/pw-browsers').some((x) => /^webkit/.test(x));
const AND = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const VARS = [
  { id: 'android', name: 'Chrome Android', ua: AND, vp: [412, 915], zalo: false },
  { id: 'iphone', name: 'iPhone Safari (giả lập UA bằng Chromium)', ua: IOS, vp: [390, 844], zalo: false },
  { id: 'zalo-android', name: 'Zalo trong app (Android)', ua: AND + ' Zalo', vp: [360, 740], zalo: true },
  { id: 'zalo-ios', name: 'Zalo trong app (iPhone)', ua: IOS + ' Zalo', vp: [390, 844], zalo: true },
];
async function run(url) {
  const browser = await chromium.launch();
  for (const v of VARS) {
    const ctx = await browser.newContext({ userAgent: v.ua, viewport: { width: v.vp[0], height: v.vp[1] }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); L.attachErrors(p, rules.ignoreConsoleRegex);
    const nm = v.name;
    await p.goto(url).catch(() => {}); await p.waitForTimeout(1500);
    const txt = (await p.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
    const sh = await L.shot(p, 'var-' + v.id);
    const loaded = /Bắt đầu cho con học|Làng|VietKids/.test(txt);
    L.add({ part: 'c', id: `c-load-${v.id}`, name: `${nm}: app mở được, thấy màn bắt đầu`, sev: 'nặng', pass: loaded, detail: loaded ? 'thấy "Bắt đầu cho con học"' : 'không thấy màn bắt đầu: ' + txt.slice(0, 80), shots: [sh] });
    L.add({ part: 'c', id: `c-err-${v.id}`, name: `${nm}: không có lỗi chặn (console/JS)`, sev: 'nặng', pass: p.errs.length === 0, detail: p.errs.length ? p.errs.slice(0, 2).join(' | ') : 'sạch', shots: [sh] });
    const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    L.add({ part: 'c', id: `c-ovf-${v.id}`, name: `${nm}: không tràn ngang`, sev: 'vừa', pass: ov <= 1, detail: ov > 1 ? `thừa ${ov}px` : 'ổn', shots: [sh] });
    const hint = /Mở bằng (Chrome|Safari|trình duyệt)|Mở trong Safari|trình duyệt ngoài/i.test(txt);
    if (v.zalo) L.add({ part: 'c', id: `c-hint-${v.id}`, name: `${nm}: có gợi ý "Mở bằng trình duyệt" (dữ liệu Zalo bị tách riêng)`, sev: 'vừa', pass: hint, detail: hint ? 'có gợi ý mở bằng trình duyệt' : 'không thấy gợi ý trên màn đầu: ' + txt.slice(0, 80), shots: [sh] });
    else L.add({ part: 'c', id: `c-hint-${v.id}`, name: `${nm}: không hiện nhầm gợi ý "mở bằng trình duyệt" (đã ở trình duyệt thật)`, sev: 'nhẹ', pass: !hint, detail: hint ? 'hiện gợi ý thừa' : 'ổn', shots: [sh] });
    if (!v.zalo) {
      // App chủ ý hướng dẫn cài sau khi xếp lớp xong (không chen vào màn đầu): đi hết thiết lập rồi mới xem.
      const box = p.locator('.install');
      let inst = false;
      try {
        await L.setup(p, url, { grade: 'Lớp 1' });
        for (let k = 0; k < 60 && !(await box.count()); k++) { await L.stepAct(p); await p.waitForTimeout(250); }
        inst = (await box.count()) > 0 && (await box.locator('.steps li').count()) >= 3;
      } catch (e) { L.checks.at(-1).detail += ' | lỗi khi thiết lập: ' + e.message.slice(0, 80); }
      L.add({ part: 'c', id: `c-install-${v.id}`, name: `${nm}: có hướng dẫn cài lên màn hình chính sau thiết lập`, sev: 'nhẹ', pass: inst, detail: inst ? 'thấy hướng dẫn từng bước' : 'thiết lập xong không thấy hướng dẫn cài', shots: [await L.shot(p, 'var-install-' + v.id)] });
    }
    await ctx.close();
  }
  L.add({ part: 'c', id: 'c-webkit', name: 'Thử trên WebKit/Safari thật', sev: 'nhẹ', pass: null, detail: WEBKIT ? 'có WebKit nhưng chưa nối vào bộ này' : 'chưa thử WebKit thật (máy kiểm thử chỉ có Chromium) – iPhone Safari chỉ giả lập UA', shots: [] });
  await browser.close();
}
module.exports = { run };
