# Nơi nhận tiến độ học tập + góp ý (M16)

App gửi dữ liệu (chỉ khi bố mẹ đồng ý) tới một Google Apps Script chạy trong tài khoản Google của chủ app; dữ liệu ghi vào bảng tính **"VietKids – Người dùng"** (trang Tổng quan, Sự kiện, Góp ý).

## Mở lần đầu (chủ app làm một lần)
1. Mở https://script.new (đăng nhập Google), xóa mã mẫu, dán toàn bộ `Code.gs`, bấm 💾 Lưu.
2. Chọn hàm `setup` ở thanh trên → bấm ▶ Chạy → cho phép quyền (Google Sheets, Drive). Xem Nhật ký thực thi: có link bảng tính.
3. Bấm **Triển khai → Triển khai mới → loại "Ứng dụng web"**: "Thực thi dưới dạng: Tôi", "Ai có quyền truy cập: Bất kỳ ai" → Triển khai → chép **URL ứng dụng web** (…/exec).
4. Dán URL vào `INSIGHTS_URL` trong `app/modules/m16-insights/insights.ts`, đẩy lên. (Trống = app không gửi gì, các nút góp ý/thống kê ẩn đi.)

Sửa `Code.gs` sau này: Triển khai → Quản lý triển khai → ✏️ → Phiên bản mới (giữ nguyên URL).

## Dữ liệu gửi
- Sự kiện: open, kid (lớp/mức của con), placed, screen (màn hình), lesson (bài, điểm, phút), stars, story, listen, quit (thoát giữa chừng ở câu mấy), giveup (sai 6 lần), consent.
- Không gửi tên, ngày sinh, giọng nói, chữ con gõ. Máy = mã ngẫu nhiên; con = c1, c2… trong máy đó.
