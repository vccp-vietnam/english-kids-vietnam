# M5 · Thiết lập + PIN — `m05-v0.1` (đã duyệt 14/12, có trên bản chính)

Thiết lập lần đầu (PIN, câu hỏi bảo mật, mã khôi phục, đồng ý micro), cổng PIN trước Sổ liên lạc, quên PIN 3 lớp, khóa tạm tăng dần.
Cần: M1. Trang thử: `/beta/lab/m05/` · Mã: `app/modules/m05-setup/` · Thử tự động: `tests/m05-pin.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `isSetUp()`, `getParent()` | Dòng `parent` trong kho M1 |
| `setupParent({pin, question, answer})` → mã khôi phục | Mã dạng `ABCD-EFGH`, chỉ hiện một lần |
| `verifyPin(pin)` → `{ok}` hoặc `{ok:false, locked, remainingMs, triesLeft}` | Sai 5 lần: khóa 30 giây → 2 phút → 5 phút (ở mãi mức 5 phút, không vĩnh viễn) |
| `lockState()`, `changePin(cũ, mới)`, `changeQuestion(pin, câu, trả lời)`, `regenerateRecovery(pin)` | |
| `recoverWithAnswer(trả lời, PIN mới)`, `recoverWithCode(mã, PIN mới)` | Lớp 1, lớp 2 |
| `makeChallenge()`, `vietNumber(n)`, `startReset()`, `resetState()`, `cancelReset()`, `completeReset(PIN mới)` | Lớp 3: gõ số đọc bằng chữ tiếng Việt, chờ 15 phút (giờ bắt đầu lưu trong máy) |
| Giao diện: `<SetupWizard onDone>`, `<PinGate onUnlock onCancel?>`, `<Forgot>`, `<Keypad>` | Tiếng Việt, dành cho phụ huynh |
| Sự kiện: `parent:changed {what}` | |

## Bảo mật
- PBKDF2-SHA256 150.000 vòng, muối ngẫu nhiên 16 byte cho từng bí mật; so sánh không lộ thời gian.
- Câu trả lời bỏ dấu, chữ thường, bỏ khoảng trắng rồi mới băm ("Hà Nội" = "ha noi").
- Mã khôi phục dùng bảng chữ không dễ nhầm (bỏ 0/O, 1/I/L).
- Khôi phục chỉ đổi PIN, không đụng dữ liệu của con. Đang khóa tạm vẫn khôi phục được.

## Cách thử trên điện thoại
1. Làm 4 bước thiết lập; bước 3 phải tích "đã cất mã" mới đi tiếp.
2. "Mở Sổ liên lạc" → nhập đúng PIN → mở. Nhập sai 5 lần → khóa 30 giây, bàn phím mờ, vẫn bấm được "Quên PIN?".
3. Quên PIN → câu hỏi bảo mật (gõ không dấu) → đặt PIN mới.
4. Quên PIN → mã khôi phục (gõ chữ thường, không gạch) → đặt PIN mới.
5. Quên PIN → "quên hết" → gõ số → đếm ngược 15 phút; bấm "Tua đồng hồ +15 phút" (chỉ trang thử) → đặt PIN mới.
6. Ô 2 không hề hiện PIN hay mã gốc.
