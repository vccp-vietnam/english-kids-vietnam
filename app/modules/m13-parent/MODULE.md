# M13 · Sổ liên lạc — `m13-v0.1` (đã duyệt 14/12, có trên bản chính)

Khu phụ huynh (mở sau cổng PIN của M5), nền sáng, tiếng Việt: theo dõi từng con, báo cáo tuần, báo cáo quá trình, gợi ý cho bố mẹ, cài đặt, đổi PIN, sao lưu file, "Có gì mới".
Cần: M1, M5, M6, M7, M8, M12. Trang thử: `/beta/lab/m13/` (PIN thử 1234) · Mã: `app/modules/m13-parent/` · Thử tự động: `tests/m13-parent.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `startLog()` | Gọi một lần khi mở app. Nghe `study:done` (phút + bài theo mảng) và `listen:minutes` → kho `dailyLog` |
| `logDay(childId, fn, ngày)` | Ghi lần lượt, không đè nhau |
| `weekReport(childId, ngàyCuối)` → `{days[7], total, study, listen, lessons, activeDays, avgScore}` | |
| `skills(progress[])` → Nghe / Nói / Đọc–nhận biết / Viết / Toán (0..1) | Gom điểm từng bước bài (`SKILL_STEPS`) |
| `weakLessons(progress[])`, `tips(tuần, kỹNăng, sốTừĐếnHạn)`, `lessonName(id)` | |
| `makeBackup()`, `downloadBackup()`, `restoreFromText(text)`, `daysSince(iso)` | File `vietkids-sao-luu-YYYYMMDD.json`; trên điện thoại mở bảng Chia sẻ (Zalo, Drive…) |
| `WHATS_NEW`, `hasNews(seen)` | Chấm cam ở tab "Có gì mới" đến khi bố mẹ mở xem |
| Giao diện: `<ParentBook onExit day?>`, `<ChildReport child day?>` | |

## Quy tắc
- Không gửi dữ liệu ra ngoài: mọi báo cáo tính trong máy.
- Khôi phục = thay toàn bộ dữ liệu, phải bấm nút xác nhận riêng.
- Đổi PIN / câu hỏi bảo mật / mã khôi phục mới đều cần PIN hiện tại.
- Giới hạn thời gian mỗi ngày: lưu ở `settings.screenLimitMin`; M14 nhắc con nghỉ khi hết giờ.

## Cách thử trên điện thoại
1. Ô 1 "Giả lập 1 tuần học" → tab Các con: số phút, biểu đồ 7 ngày theo màu mảng, kỹ năng, bài cần ôn, gợi ý.
2. Cài đặt: sửa/thêm hồ sơ, bật tắt micro, giới hạn giờ, đổi PIN (PIN cũ 1234).
3. Sao lưu: tải file → xóa dữ liệu trang (hoặc máy khác) → chọn file → khôi phục.

## Chuyển máy bằng QR (thêm 13/12)
Không máy chủ. `transfer.ts`: `exportFamily(mãGhép)` → toàn bộ dữ liệu nén (deflate) + mã hóa AES-GCM (khóa từ mã ghép 6 số, PBKDF2 100k) → chuỗi base64url → `toFrames()` chia khung QR ~600 ký tự `VK1:<phiên>:<i>/<n>:…`. Máy mới dùng `Collector` gom khung (thứ tự nào cũng được), `importFamily(gói, mãGhép)` thay dữ liệu.
Giao diện (`transfer-ui.tsx`): tab **Chuyển máy** trong Sổ liên lạc = `<SendTransfer>` (QR chạy lần lượt, chỉnh tốc độ, mã ghép, **mã sao lưu dạng chữ** để gửi qua Zalo/email khi máy mới không có camera) + `<ReceiveTransfer>` (camera: BarcodeDetector nếu có, không thì jsQR; hoặc dán mã) + `<WipeDevice>` (xóa sạch dữ liệu khi trả máy mượn). Máy mới chưa có dữ liệu nhận ở `#/receive` (nút trên trang Giới thiệu).
Thư viện: qrcode-generator (MIT), jsQR (Apache-2.0). Đồng bộ đám mây: đợt sau.
