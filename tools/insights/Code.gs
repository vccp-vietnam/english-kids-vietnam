/**
 * VietKids English · Máy chủ nhỏ trên Google Apps Script (web app "Bất kỳ ai", chạy dưới tài khoản chủ app).
 * Bản 3 (14/12/2026) = bản 2 chống spam + Mã gia đình (đồng bộ tiến độ giữa các trình duyệt/máy).
 *
 * 1) Tiến độ học tập + Góp ý: thêm một dòng [thời gian, JSON gốc] vào trang đầu bảng tính
 *    "VietKids English – Tiến độ học tập và Góp ý". Chống spam: chỉ nhận JSON hợp lệ kind = feedback | events | ping,
 *    ≤ 40.000 ký tự; ≤ 120 lượt/phút, ≤ 5.000 lượt/ngày toàn hệ thống; mỗi máy ≤ 20 lượt/10 phút;
 *    dữ liệu bắt đầu bằng = + - @ được thêm dấu ' để bảng tính không hiểu là công thức.
 * 2) Mã gia đình (kind = sync): trang "Đồng bộ" giữ mỗi gia đình MỘT dòng [mã băm, phiên bản, lúc cập nhật, độ dài, dữ liệu…].
 *    Dữ liệu đã mã hóa AES-GCM trên máy của gia đình bằng Mã gia đình; máy chủ và chủ bảng tính KHÔNG đọc được.
 *    Mã băm là SHA-256 của mã, không phải mã gốc. Gói dài chia thành nhiều ô (mỗi ô ≤ 45.000 ký tự, tối đa 1,5 triệu ký tự).
 *    Gửi lên kèm "base" = phiên bản máy đã thấy; khác phiên bản hiện tại → trả "conflict" + bản mới nhất để máy hòa trộn lại.
 *    Chống spam: ≤ 600 lượt/phút toàn hệ thống, mỗi gia đình ≤ 60 lượt/10 phút, ≤ 20.000 gia đình.
 */
const SHEET_ID = '1o6dORNPiLsA_LTXr7Yo5hGbEqPl0rUelFV436L0dXtg';
const KINDS = ['feedback', 'events', 'ping'];
const SYNC_SHEET = 'Đồng bộ';
const SYNC_HEAD = ['Mã băm gia đình', 'Phiên bản', 'Cập nhật', 'Độ dài'];
const CELL = 45000;
const MAX_SYNC = 1500000;
const MAX_FAMILIES = 20000;

function bump_(cache, key, limit, seconds) {
  const n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), seconds);
  return n <= limit;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const raw = String((e && e.postData && e.postData.contents) || '');
    if (!raw || raw.length > MAX_SYNC + 2000) return ContentService.createTextOutput('bad');
    let b;
    try { b = JSON.parse(raw); } catch (x) { return ContentService.createTextOutput('bad'); }
    if (b && b.kind === 'sync') return json_(sync_(b));
    if (raw.length > 40000 || !b || KINDS.indexOf(b.kind) < 0) return ContentService.createTextOutput('bad');
    const cache = CacheService.getScriptCache();
    const now = new Date();
    const min = Utilities.formatDate(now, 'GMT', 'yyyyMMddHHmm');
    const day = Utilities.formatDate(now, 'GMT', 'yyyyMMdd');
    const inst = String(b.inst || '').replace(/[^a-z0-9]/gi, '').slice(0, 20) || 'x';
    if (!bump_(cache, 'm' + min, 120, 120) || !bump_(cache, 'd' + day, 5000, 21600) ||
        !bump_(cache, 'i' + inst + Math.floor(now.getTime() / 600000), 20, 900)) {
      return ContentService.createTextOutput('slow');
    }
    const safe = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw;
    SpreadsheetApp.openById(SHEET_ID).getSheets()[0].appendRow([now, safe]);
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('err');
  }
}

// ---------- Mã gia đình ----------
function syncSheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(SYNC_SHEET);
  if (!sh) {
    sh = ss.insertSheet(SYNC_SHEET);
    sh.getRange(1, 1, 1, SYNC_HEAD.length).setValues([SYNC_HEAD]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function findRow_(sh, id) {
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const hit = sh.getRange(2, 1, last - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
  return hit ? hit.getRow() : 0;
}
function readData_(sh, row) {
  const v = sh.getRange(row, 1, 1, sh.getLastColumn()).getValues()[0];
  return { rev: Number(v[1]) || 0, data: v.slice(4).join('') };
}

function sync_(b) {
  const id = String(b.id || '');
  if (!/^[a-f0-9]{32,64}$/.test(id) || (b.op !== 'pull' && b.op !== 'push')) return { ok: false, error: 'bad' };
  const cache = CacheService.getScriptCache();
  const now = new Date();
  if (!bump_(cache, 'sm' + Utilities.formatDate(now, 'GMT', 'yyyyMMddHHmm'), 600, 120) ||
      !bump_(cache, 's' + id.slice(0, 16) + Math.floor(now.getTime() / 600000), 60, 900)) return { ok: false, error: 'slow' };
  const sh = syncSheet_();
  if (b.op === 'pull') {
    const row = findRow_(sh, id);
    if (!row) return { ok: true, rev: 0 };
    const r = readData_(sh, row);
    return { ok: true, rev: r.rev, data: r.data };
  }
  const data = String(b.data || '');
  if (!data || data.length > MAX_SYNC || !/^[A-Za-z0-9_-]+$/.test(data)) return { ok: false, error: 'bad' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    let row = findRow_(sh, id);
    if (row) {
      const cur = readData_(sh, row);
      if (Number(b.base) !== cur.rev) return { ok: false, error: 'conflict', rev: cur.rev, data: cur.data };
    } else {
      if (Number(b.base) !== 0) return { ok: false, error: 'conflict', rev: 0 };
      if (sh.getLastRow() > MAX_FAMILIES) return { ok: false, error: 'full' };
      row = sh.getLastRow() + 1;
    }
    const rev = (row <= sh.getLastRow() ? Number(sh.getRange(row, 2).getValue()) || 0 : 0) + 1;
    const parts = [];
    for (let i = 0; i < data.length; i += CELL) parts.push(data.slice(i, i + CELL));
    const width = Math.max(4 + parts.length, sh.getLastColumn());
    if (sh.getMaxColumns() < width) sh.insertColumnsAfter(sh.getMaxColumns(), width - sh.getMaxColumns());
    const vals = [id, rev, now.toISOString(), data.length].concat(parts);
    while (vals.length < width) vals.push('');
    const rg = sh.getRange(row, 1, 1, width);
    rg.setNumberFormat('@');
    rg.setValues([vals]);
    return { ok: true, rev: rev };
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return ContentService.createTextOutput('VietKids English ok (bản 3: tiến độ, góp ý, Mã gia đình)'); }
