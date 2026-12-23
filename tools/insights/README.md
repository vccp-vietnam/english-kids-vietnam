# Nơi nhận tiến độ học tập + góp ý (M16)

- `worker.js`: Cloudflare Worker nhận số liệu. `schema.sql`: các bảng trong kho D1 `vietkids-english-insights`.
- Worker cần hai liên kết: `DB` (kho D1) và `LIMIT` (giới hạn 60 lượt/phút mỗi địa chỉ mạng).
- Địa chỉ Worker ghi ở `INSIGHTS_URL` trong `app/modules/m16-insights/insights.ts` và ở `connect-src` trong `tools/security.mjs`. Đổi một chỗ thì đổi cả hai.
- Xem số liệu: Claude đọc kho D1 qua kết nối Cloudflare. Worker không có đường đọc ra.
- Trước 23/12/2026 dùng Google Apps Script. Bản đó bị lỗi (không có hàm `doPost`) nên không nhận được dòng nào.
