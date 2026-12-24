# M16 · Tiến độ học tập + Góp ý — m16-v0.1

Bố mẹ đồng ý (Sổ liên lạc) thì app gửi tiến độ học tập của các con về kho riêng của chủ app trên Cloudflare; tab Góp ý gửi lời nhắn của bố mẹ. Nơi nhận: `tools/insights/worker.js` (Cloudflare Worker), hướng dẫn ở `tools/insights/README.md`.

| Xuất | Ý nghĩa |
|---|---|
| `startInsights()` | Gọi một lần khi mở app: nghe sự kiện (study:done, lesson:done, story:read, listen:minutes, route:changed, child:selected/changed, lesson:quit, activity:giveup), gửi mỗi 5 phút và khi ẩn app |
| `INSIGHTS_URL` | Địa chỉ Cloudflare Worker. Trống = tắt hẳn (không hiện công tắc, tab Góp ý báo "sắp mở") |
| `setConsent(v)`, `consent()` | Bố mẹ bật/tắt; tắt thì xóa hàng đợi chưa gửi |
| `sendFeedback({rating,text,contact})` | Gửi góp ý ngay |
| `<ConsentAsk/>`, `<ConsentSwitch/>`, `<FeedbackTab/>` | Thẻ hỏi đồng ý (đầu tab Các con), công tắc + xem trước dữ liệu (Cài đặt), tab Góp ý |

Đếm máy (cờ `anonCount`): mỗi máy mỗi ngày một lần, chỉ ngày, máy mới hay cũ, hệ điều hành, ngôn ngữ, bản; không mã máy. Nơi nhận cộng vào bảng `counts`; máy chưa cập nhật còn gửi kiểu cũ (`ping`) thì nơi nhận bỏ mã máy rồi đếm chung.

Không gửi tên, ngày sinh, giọng nói, chữ con gõ. Máy = mã ngẫu nhiên lưu localStorage (`vk[-beta]-insights`), con = c1, c2… Gửi bằng fetch text/plain; chỉ khi nơi nhận trả đúng chữ `ok` mới xóa hàng đợi, ghi đã đếm máy hôm nay hay báo góp ý đã gửi. App bị đóng trước khi đọc được trả lời thì lần sau gửi lại: tiến độ và góp ý kho tự bỏ dòng trùng, còn số đếm máy có thể dư chút ít. CSP `connect-src` trong `tools/security.mjs` phải có địa chỉ này.
