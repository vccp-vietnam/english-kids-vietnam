# M6 · Bộ trò chơi dùng chung — `m06-v0.1` (đã duyệt 14/12, có trên bản chính)

10 dạng hoạt động vẽ từ dữ liệu, dùng chung cho Mầm non (M9), Unit tiếng Anh (M10), Toán (M11), Sổ từ (M12).
Cần: M2 (tiếng, đọc), M3 (nói). Mã: `app/modules/m06-games/`, `app/ui/play.css` · Thử tự động: `tests/m06-games.test.ts`

## 10 dạng (`type`)
| Dạng | Dữ liệu chính | Ghi chú |
|---|---|---|
| `flashcard` | `word, vi, img, audio` | Lật thẻ xem nghĩa, không tính điểm |
| `choice` | `choices[{text?, img?}], answer` | |
| `listen` | `audio, choices, answer` | Nghe rồi chọn hình |
| `match` | `pairs[{left{img?,text?}, right}]` | Chạm trái rồi chạm phải |
| `order` | `words[]` | Xếp từ thành câu, luôn xáo khác thứ tự đúng |
| `sort` | `bins[], items[{img?, text?, bin}]` | Kéo thả (máy tính) hoặc chạm vật → chạm nhóm (điện thoại) |
| `speak` | `say, accept?[]` | Mầm non / chưa có micro: nút 🎤 Say it! (không chấm, nghe 2,5 giây) rồi khen. Lớp 1–5: chấm bằng M3, tối đa 3 lần |
| `count` | `thing, n, choices?` | Chạm từng vật để đếm |
| `number` | `answer` | Bàn phím số |
| `fill` | `sentence` có `___`, `choices, answer` | |
Mọi dạng có chung: `id, prompt?, promptVi? (chạm để xem), audio?, img?`. Hình là đường dẫn trong gói hoặc emoji.
Dạng `write` (ghép chữ / gõ từ): cờ `enUI` bật thì chỉ hiện tiếng Anh (không `vi`, không `promptVi`); câu không có `audio` thì có nút 🔊 Listen đọc từ cần viết.

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `<Runner activities level resolve guide? showText? title? onFinish onExit?>` | `level`: `kinder` / `easy` / `normal`. `onFinish({results, score, stars})` |
| `<ActivityView a ctx>` | Vẽ một hoạt động lẻ |
| `graded(results)`, `saveStep(..., isGraded)` | Cờ `fairSpeak`: bước toàn câu nói khi chưa bật micro là "đã luyện, chưa chấm" (`Progress.ungraded`), không tính sao |
| Màn nói (`SpeakV`) | Cờ `fairSpeak`: hai lần chưa được (đọc chưa đúng hoặc máy nghe không ra) thì nghe mẫu rồi đi tiếp; lần cuối là máy nghe không ra thì câu đó không chấm |
| `summarize(results)` → `{score, stars 1..3}` | Luôn ít nhất 1 sao |
| `validateActivity(a)` → lỗi[] | Dùng khi đóng gói nội dung |
| `ActivityResult = {id, type, firstTry, tries, missedWords?}` | `missedWords` cho M12 |

## Quy tắc
- `img`: có đuôi file (.svg .png .jpg .webp) là hình trong gói; còn lại vẽ trực tiếp (emoji, hoặc chữ toán như "3 × 5 = ?", "0.5"). Đề choice/number/speak/fill có `img` thì hiện hình dưới lời đề. Tiến độ bài: `progress.ts` (saveStep, finishLesson → `lesson:done` + `study:done`).
- Sai thì rung nhẹ + tiếng "sai" vui, chọn lại; sai 2 lần (lớp 3–5: 3 lần) thì đáp án phát sáng gợi ý.
- Lời đề luôn có giọng đọc nếu có `audio`; chỉ lớp 3–5 hiện chữ tiếng Anh; chạm lời đề xem nghĩa tiếng Việt.
- Khen bằng tiếng Anh đơn giản (Great job!, Super!…). Giao diện con không có chữ Việt trừ nghĩa khi chạm.

## Cách thử trên điện thoại
1. Ô 1 chọn mức, ô 2 chạm từng dạng chơi thử; cố tình chọn sai xem gợi ý.
2. "Chơi cả chuỗi 10 câu" → màn kết thúc có sao → dòng "Lần chơi trước" ghi kết quả từng câu.
3. Mầm non: dạng "Nói theo" chỉ có nút "I said it!"; Lớp 3–5 (đã đồng ý micro ở M3/M5) có nút micro chấm điểm.
