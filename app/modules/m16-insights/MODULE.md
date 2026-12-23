# M16 · Tiến độ học tập + Góp ý — m16-v0.1

Bố mẹ đồng ý (Sổ liên lạc) thì app gửi tiến độ học tập của các con về Google Sheets của chủ app; tab Góp ý gửi lời nhắn của bố mẹ. Nơi nhận: `tools/insights/Code.gs` (Google Apps Script), hướng dẫn ở `tools/insights/README.md`.

| Xuất | Ý nghĩa |
|---|---|
| `startInsights()` | Gọi một lần khi mở app: nghe sự kiện (study:done, lesson:done, story:read, listen:minutes, route:changed, child:selected/changed, lesson:quit, activity:giveup), gửi mỗi 5 phút và khi ẩn app |
| `INSIGHTS_URL` | URL web app Apps Script. Trống = tắt hẳn (không hiện công tắc, tab Góp ý báo "sắp mở") |
| `setConsent(v)`, `consent()` | Bố mẹ bật/tắt; tắt thì xóa hàng đợi chưa gửi |
| `sendFeedback({rating,text,contact})` | Gửi góp ý ngay |
| `<ConsentAsk/>`, `<ConsentSwitch/>`, `<FeedbackTab/>` | Thẻ hỏi đồng ý (đầu tab Các con), công tắc + xem trước dữ liệu (Cài đặt), tab Góp ý |

Không gửi tên, ngày sinh, giọng nói, chữ con gõ. Máy = mã ngẫu nhiên lưu localStorage (`vk[-beta]-insights`), con = c1, c2… Gửi bằng fetch text/plain; chỉ khi nơi nhận trả đúng chữ `ok` mới xóa hàng đợi, ghi đã đếm máy hôm nay hay báo góp ý đã gửi. App bị đóng trước khi đọc được trả lời thì lần sau gửi lại, nên bảng có thể có dòng trùng (cùng `inst` + `ts`) (CSP connect-src cho script.google.com, script.googleusercontent.com).
