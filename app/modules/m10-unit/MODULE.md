# M10 · Unit tiếng Anh (Mảng B) — `m10-v0.1` (đã duyệt 14/12, có trên bản chính)

Bài học bám Global Success, mẫu đầu **Lớp 3 · Unit 16 My pets**. Có **trình chạy bài 7 bước dùng chung** (M11 Toán dùng lại).
Cần: M1, M2, M3, M4, M6, M7. Mã: `app/modules/m10-unit/` · Nội dung: `content/english/g3-u16-pets/` · Thử tự động: `tests/m10-unit.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `<LessonPlayer child packId onExit>` | Bảng 7 ô: 6 bước + Phiếu kết quả (rương). Bước tiếp theo nhấp nháy |
| `<UnitList child grade onOpen onBack>`, `UNITS`, `REVIEW_AFTER` | Danh sách Unit; rương Review sau Unit 4/8/12/16 (lớp 1–2) hoặc 5/10/15/20 (lớp 3–5) |
| `<ReviewPlayer child grade k onExit>`, `reviewAfter`, `reviewUnits`, `pickReview` | Bài Review: trộn ~12 câu từ hoạt động có sẵn của các Unit trong cụm (không cần gói riêng), lưu tiến độ `gN-reviewK` |
| `<ResultCard>` | Sao, lời khen, thanh điểm từng bước, nút ôn bước yếu, ô "Cho bố mẹ", nút ôn cùng Thầy Mía (M18) |
| `loadLesson(packId)`, kiểu `Lesson7`, `Step`, `Line`, `Word` | `lesson.json` trong gói |
| `levelOf(grade)`, `showTextOf(grade)`, `rolePlay(lines, vai)`, `weakSteps(điểm, bước)`, `validateLesson` | |
| `AI_TUTOR_URL` | Trang cô giáo AI trên claude.ai (đợt sau); trống thì nút báo "sắp có" |

## Bước của bài (theo prompt 4.1)
1. 🎵 Chant tự sáng tác · 2. 🃏 Words: thẻ từ + nối + nghe chọn · 3. 💬 Talk: hội thoại Pu–Lucky, rồi con chọn vai và nói lời của vai đó, xếp câu, điền từ · 4. 🔤 Sounds: âm của Unit + lỗi hay gặp của trẻ Việt (Unit 16: đuôi s/z) · 5. 🎤 Speak: nói vào micro, so khớp bằng M3 (không chấm từng âm; chưa cho micro → nghe mẫu và nhại) · 6. 🎲 Game ôn · 7. 🎁 Phiếu kết quả.
Một bước có thể có phần mở đầu `chant` / `dialogue` / `story` (đề toán) rồi `activities` (M6).

## Quy tắc
- Lớp 1–2: không hiện chữ lời đề, chấm dễ; lớp 3–5 hiện chữ, chấm thường.
- Cờ `unitStars`: sao = trung bình điểm cao nhất của mọi bước (chưa học tính 0); sao đã có không trừ; cúp chỉ khi 3 sao.
- Mỗi bước lưu điểm ngay; đủ bước → `finishLesson` (sao cho M8, `study:done` có từ nói chưa rõ cho M12/M13).
- Lời, hội thoại, chant tự soạn, không chép sách. **Từ vựng, mẫu câu Unit 16 cần anh đối chiếu sách.**

## Cách thử trên điện thoại
1. Ô 1 → Unit 16 → làm lần lượt 6 bước. Bước Talk: nghe hết hội thoại, chọn Pu hoặc Lucky rồi nói lời của vai đó.
2. Ô 2 bật micro → bước Speak dùng micro (Chrome Android / Safari iPhone); tắt → nút 🎤 vẫn hiện (bé nói, không chấm).
3. Xong → Phiếu kết quả; có nút "Em ôn bài này cùng thầy Mía" (M18).

## Nội dung đầy đủ (13/12)
Đủ 92 Unit: lớp 1–2 mỗi lớp 16 Unit, lớp 3–5 mỗi lớp 20 Unit. Sinh từ đặc tả `tools/gen/english/gN.txt` bằng `python3 tools/gen/english.py` (ghi `content/english/` + `units.gen.ts`). Lớp 1–2 dùng nghe – chọn hình thay cho xếp câu/điền từ. Tên Unit đã đối chiếu trên mạng; từ vựng, mẫu câu và âm từng Unit (nhất là lớp 2) cần đối chiếu sách. Đã có bài Review (rương báu 🎁) sau mỗi cụm Unit, xem `review.tsx`.
