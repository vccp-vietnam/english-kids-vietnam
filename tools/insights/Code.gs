/**
 * VietKids · Nơi nhận tiến độ học tập + góp ý (Google Apps Script, chạy trong tài khoản Google của chủ app).
 * Cách dùng: xem README.md cùng thư mục. Dữ liệu ghi vào bảng tính "VietKids – Người dùng" trong Google Drive.
 */
const SHEET_NAME = 'VietKids – Người dùng';
const EV_HEAD = ['Thời gian', 'Máy (ẩn danh)', 'Con', 'Loại', 'Bài / màn hình', 'Điểm', 'Phút', 'Sao', 'Lớp', 'Mức', 'Câu', 'Tổng câu', 'HĐH', 'Rộng', 'Đã cài', 'Bản', 'Thử', 'Dữ liệu gốc'];
const FB_HEAD = ['Thời gian', 'Máy (ẩn danh)', 'Điểm (1–5)', 'Góp ý', 'Liên hệ', 'HĐH', 'Đã cài', 'Bản', 'Thử'];

function book_() {
  const p = PropertiesService.getScriptProperties();
  let id = p.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (e) { /* đã xóa: tạo lại */ } }
  const ss = SpreadsheetApp.create(SHEET_NAME);
  p.setProperty('SHEET_ID', ss.getId());
  const ev = ss.getSheets()[0].setName('Sự kiện');
  ev.appendRow(EV_HEAD); ev.setFrozenRows(1);
  const fb = ss.insertSheet('Góp ý');
  fb.appendRow(FB_HEAD); fb.setFrozenRows(1);
  const sum = ss.insertSheet('Tổng quan', 0);
  sum.getRange('A1').setValue('Tổng quan (tự tính từ trang Sự kiện)').setFontWeight('bold');
  const rows = [
    ['Số máy đã dùng', "=COUNTUNIQUE('Sự kiện'!B2:B)"],
    ['Số máy 7 ngày qua', "=COUNTUNIQUE(FILTER('Sự kiện'!B2:B, 'Sự kiện'!A2:A >= NOW()-7))"],
    ['Số lượt mở app', "=COUNTIF('Sự kiện'!D2:D, \"open\")"],
    ['Số bài học xong', "=COUNTIF('Sự kiện'!D2:D, \"lesson\")"],
    ['Số truyện đọc xong', "=COUNTIF('Sự kiện'!D2:D, \"story\")"],
    ['Số lần thoát giữa chừng', "=COUNTIF('Sự kiện'!D2:D, \"quit\")"],
    ['Số câu con bỏ cuộc (sai 6 lần)', "=COUNTIF('Sự kiện'!D2:D, \"giveup\")"],
    ['Số góp ý', "=COUNTA('Góp ý'!A2:A)"],
    ['Điểm hài lòng trung bình', "=IFERROR(AVERAGE('Góp ý'!C2:C), \"\")"],
  ];
  sum.getRange(2, 1, rows.length, 2).setValues(rows);
  sum.getRange('D1').setValue('Bài học xong nhiều nhất').setFontWeight('bold');
  sum.getRange('D2').setFormula("=IFERROR(QUERY('Sự kiện'!D2:F, \"select E, count(E), avg(F) where D = 'lesson' group by E order by count(E) desc label E 'Bài', count(E) 'Lượt', avg(F) 'Điểm TB'\", 0), \"Chưa có\")");
  sum.getRange('H1').setValue('Chỗ con hay thoát giữa chừng').setFontWeight('bold');
  sum.getRange('H2').setFormula("=IFERROR(QUERY('Sự kiện'!D2:E, \"select E, count(E) where D = 'quit' group by E order by count(E) desc label E 'Màn hình', count(E) 'Lượt'\", 0), \"Chưa có\")");
  sum.getRange('K1').setValue('Lớp của các con').setFontWeight('bold');
  sum.getRange('K2').setFormula("=IFERROR(QUERY('Sự kiện'!D2:I, \"select I, count(I) where D = 'kid' group by I label I 'Lớp', count(I) 'Lượt'\", 0), \"Chưa có\")");
  sum.autoResizeColumns(1, 2);
  return ss;
}

/** Chạy một lần sau khi dán mã: tạo bảng tính và in đường link. */
function setup() {
  const ss = book_();
  Logger.log('Bảng tính: ' + ss.getUrl());
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const b = JSON.parse(e.postData.contents);
    const ss = book_();
    const s = (x, n) => (x == null ? '' : String(x).slice(0, n || 200));
    if (b.kind === 'feedback') {
      ss.getSheetByName('Góp ý').appendRow([new Date(b.ts || Date.now()), s(b.inst, 20), Number(b.rating) || '', s(b.text, 2000), s(b.contact, 120), s(b.os, 10), b.installed ? 1 : 0, s(b.v, 20), b.beta ? 1 : 0]);
    } else if (b.kind === 'events' && Array.isArray(b.events)) {
      const rows = b.events.slice(0, 200).map((x) => [
        new Date(x.ts), s(b.inst, 20), s(x.c, 6), s(x.t, 20), s(x.id || x.p || x.at, 120),
        x.score != null ? Number(x.score) : '', x.min != null ? Number(x.min) : '', x.stars != null ? Number(x.stars) : '',
        s(x.grade, 4), s(x.level, 4), x.i != null ? Number(x.i) + 1 : '', x.n != null ? Number(x.n) : '',
        s(b.os, 10), Number(b.w) || '', b.installed ? 1 : 0, s(b.v, 20), b.beta ? 1 : 0, s(JSON.stringify(x), 500),
      ]);
      if (rows.length) { const sh = ss.getSheetByName('Sự kiện'); sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows); }
    }
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('err ' + err);
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return ContentService.createTextOutput('VietKids insights ok'); }
