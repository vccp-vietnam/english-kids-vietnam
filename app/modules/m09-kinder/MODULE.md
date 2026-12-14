# M9 · Mầm non (Mảng A) — `m09-v0.1` (đã duyệt 14/12, có trên bản chính)

Làng Mầm Non theo Thông tư 50: 12 chủ đề; mẫu đầu làm **Animals** (8 con vật). Mỗi chủ đề = một gói nội dung (M4) gồm bài 4 bước + thư viện nghe.
Cần: M1, M2, M4, M6, M7. Trang thử: `/beta/lab/m09/` · Mã: `app/modules/m09-kinder/` · Nội dung: `content/preschool/k-animals/` · Thử tự động: `tests/m09-kinder.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `TOPICS` | 12 chủ đề TT50; chủ đề có `pack` là đã có nội dung |
| `loadTopic(packId)` → `{pack, lesson, tracks}` | Đọc `lesson.json`, `listening.json` của gói |
| `<KinderVillage child onBack onOpen(packId, 'play'\|'listen')>` | Lưới chủ đề tròn, chủ đề đã học hiện sao |
| `<KinderLesson child packId onExit>` | 4 bước: 👂 Listen (thẻ từ) → 🗣️ Repeat (nói theo, mức dễ nhất) → 🤸 Move (vận động theo lệnh) → 🎲 Play (đố, nối, đếm, phân loại) |
| `<KinderListen child packId onExit>` | Phát liên tục cả danh sách (lặp), tắt màn hình vẫn phát, tính phút nghe |
| `<TprView items resolve onDone>` | Dùng lại được cho lớp 1–2 |
| Kiểu: `KLesson`, `KStep`, `Tpr`, `Track` | |

## Quy tắc
- Mầm non không bắt đọc chữ: lệnh bằng hình + tiếng (mức `kinder` của M6), chữ chỉ để bố mẹ nhìn.
- Mỗi bước xong lưu ngay (`saveStep`); đủ 4 bước → `finishLesson` (strand A) → sao (M8) + gợi ý **"Bố mẹ chơi cùng con"** bằng tiếng Việt.
- Không bao giờ chấm "sai" ở bước nhại/vận động: luôn khen.
- Giọng đọc: lệnh `tts` trong `pack.json` → máy GitHub chạy Kokoro (`.github/workflows/tts.yml`, `tools/tts.py`) sinh MP3 rồi tự đăng lại. Thêm/sửa câu chỉ cần sửa `pack.json`.

## Thêm chủ đề mới
1. Chép `content/preschool/k-animals/` thành `k-<chủ đề>/`, sửa `words.json`, `lesson.json`, `listening.json`, danh sách `tts`.
2. Gắn `pack: 'k-<chủ đề>'` vào chủ đề trong `TOPICS`.

## Cách thử trên điện thoại
1. Chạm 🐾 Animals → Play → làm lần lượt 4 bước (bước tiếp theo nhấp nháy vàng).
2. Bước 🤸: con vật nhún/bay/bơi, nghe lệnh "Jump like a frog!", bấm Done!
3. Xong 4 bước → sao + ô gợi ý cho bố mẹ. Ô 2 hiện kết quả lưu.
4. Listen → bấm ▶, tắt màn hình: nhạc vẫn phát, chuyển bài tự động.

## Nội dung đầy đủ (13/12)
Đủ 12 chủ đề. Sinh từ `tools/gen/preschool/topics.txt` bằng `python3 tools/gen/preschool.py` (ghi `content/preschool/k-*/` + `topics.gen.ts`). Animals giữ bài mẫu cũ.
