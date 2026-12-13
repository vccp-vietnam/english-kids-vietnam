/**
 * VietKids English · Nơi nhận tiến độ học tập + góp ý (Google Apps Script, web app "Bất kỳ ai", chạy dưới tài khoản chủ app).
 * Mỗi lần app gửi: thêm một dòng [thời gian, JSON gốc] vào trang đầu của bảng tính
 * "VietKids English – Tiến độ học tập và Góp ý" (Drive chủ app). Claude đọc bảng qua kết nối Google Sheets để phân tích.
 */
function doPost(e){var s=SpreadsheetApp.openById('1o6dORNPiLsA_LTXr7Yo5hGbEqPl0rUelFV436L0dXtg').getSheets()[0];s.appendRow([new Date(),e.postData.contents.slice(0,40000)]);return ContentService.createTextOutput('ok')}
