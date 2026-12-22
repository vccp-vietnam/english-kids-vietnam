# M3 · Giọng nói — `m03-v0.1` (đã duyệt 14/12, có trên bản chính)

Nhận dạng giọng nói có sẵn trong trình duyệt (Chrome/Android dùng Google, Safari/iPhone dùng Apple) và chấm câu con nói. M3 không ghi âm, không lưu giọng (riêng phần bé đọc truyện của M15 thu tạm trong bộ nhớ để bé nghe lại).
Cần: M1. Trang thử: `/beta/lab/m03/` · Mã: `app/modules/m03-speech/` · Thử tự động: `tests/m03-speech.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `isSupported()` | Firefox: không |
| `canUse()`, `whyNot()`, `REASON_VI` | Nút micro chỉ hiện khi máy hỗ trợ + `settings.micConsent` + cờ `speech` |
| `listen({expected, level?, lang?, timeoutMs?, onStart?})` → `ListenResult` | `expected` là một câu hoặc nhiều câu đúng. Kết quả `{score 0..1, ok, words: [{word, ok}], heard, alternatives, reason?}` |
| `stop()`, `isListening()` | |
| `bestMatch(heard[], expected, level)`, `scoreOne`, `normalize`, `PASS` | Chấm không cần micro (dùng cho thử, chấm câu gõ) |

## Cách chấm
- Chuẩn hóa: chữ thường, bỏ dấu câu, mở rút gọn (It's → it is), số và dấu toán thành chữ (3 + 5 = 8 → three plus five is eight).
- Căn từng từ theo thứ tự; một từ được tính đúng khi giống từ mẫu ≥ 60% (dễ) / 75% (thường).
- Đạt khi đúng ≥ 60% số từ (mức dễ: Mầm non, lớp 1–2) / ≥ 80% (mức thường: lớp 3–5).
- Lấy phương án tốt nhất trong tối đa 5 cách máy nghe được.
- `words[].ok = false` dùng để M12 gom từ có lỗi phát âm.

## Cách thử trên điện thoại
1. Ô 1: nút micro ẩn → bật "Phụ huynh đồng ý" → nút hiện. Tắt "Luyện nói" → nút ẩn lại.
2. Ô 2: chọn "I have a dog.", bấm micro, đọc đúng → 🌟; đọc thiếu một từ; đọc từ khác hẳn → 💪 và tô đỏ từ sai.
3. Lần đầu máy hỏi quyền micro: bấm Từ chối → hiện lời nhắc vào Cài đặt.
4. Ô 3: gõ thử các câu để xem độ khó dễ có hợp lý không.
