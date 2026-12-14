# Nơi nhận tiến độ học tập + góp ý (M16)

- Bảng tính: "VietKids English – Tiến độ học tập và Góp ý" (Drive của chủ app), id `1o6dORNPiLsA_LTXr7Yo5hGbEqPl0rUelFV436L0dXtg`.
- `Code.gs` (1 hàm doPost) triển khai thành web app "Bất kỳ ai"; URL `/exec` dán vào `INSIGHTS_URL` trong `app/modules/m16-insights/insights.ts`.
- Mỗi dòng: [thời gian, JSON gốc]. JSON `kind: "events"` (inst, v, beta, os, w, installed, events[{t, ts, c, id|p|at, score, min, stars, grade, level, i, n}]) hoặc `kind: "feedback"` (rating, text, contact).
- Phân tích: Claude đọc bảng qua connector Google Sheets (không cần công thức trong bảng).
- Sửa Code.gs sau này: Triển khai → Quản lý triển khai → ✏️ → Phiên bản mới (giữ nguyên URL).
