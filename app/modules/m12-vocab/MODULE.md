# M12 · Sổ từ vựng — `m12-v0.1` (đã duyệt 14/12, có trên bản chính)

Mỗi từ một thẻ (hình + tiếng + nghĩa). Học xong bài nào, từ của bài đó (cả thuật ngữ Toán) tự vào sổ. Ôn ngắt quãng **1 → 2 → 4 → 7 → 14 ngày**, sai thì ôn lại từ đầu. Mỗi ngày một lượt ôn tối đa 8 từ (3–5 phút) dạng trò chơi.
Cần: M1, M2, M4, M6, M7. Trang thử: `/beta/lab/m12/` · Mã: `app/modules/m12-vocab/` · Thử tự động: `tests/m12-vocab.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `startVocab()` | Gọi một lần khi mở app. Nghe `study:done` (M6) → thêm từ của bài + từ con nói chưa rõ |
| `addWords(childId, words, {strand, pack?, missed?, day?})` | Từ đã có giữ tiến độ; từ nói chưa rõ về ô 0, ôn ngay hôm nay |
| `grade(card, đúng?, ngày)`, `saveReview(card, đúng?, ngày)` | Đúng: lên ô, giãn ngày theo `INTERVALS`; sai: ô 0, ôn ngày mai. Đủ 5 lần → thuộc (ôn lại sau 30 ngày) |
| `listCards`, `dueCards(childId, ngày, max=8)`, `stats(cards)`, `removeCard`, `wordsOfLesson(lessonId)` | Kho `vocab` của M1, khóa `[childId, wordId]` |
| Giao diện: `<VocabBook child onReview onBack? day?>`, `<DailyReview child onExit day?>`, `buildReview(cards, pool)` | |
| Sự kiện: `vocab:changed {childId}`; báo `word:learned` khi thẻ lên mức thuộc | |

## Quy tắc
- Trò ôn: có tiếng + hình → nghe chọn hình; chỉ hình → đọc từ chọn hình; không hình (từ nói chưa rõ) → nói theo.
- Chỉ "đúng ngay lần đầu" mới tính là thuộc thêm một bậc.
- Thẻ lưu đường dẫn trong gói + mã gói; hình/tiếng được mở lại khi hiện.

## Cách thử trên điện thoại
1. Ô 1 bấm 3 nút → sổ có từ Animals, Unit 16, Phân số (rabbit, parrot viền hồng vì nói chưa rõ).
2. Ô 2 bấm "+1 ngày" → có từ cần ôn → Review → làm trò ôn → chấm xanh dưới thẻ tăng.
3. Bấm "+1 ngày" thêm vài lần, ôn tiếp, xem khoảng cách 1-2-4-7-14 ngày.
