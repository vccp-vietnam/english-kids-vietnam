# M18 · Gia sư AI "Thầy Mía" (v0.2)
- 14/12: đổi cô Lucky thành Anh Mía (cậu bé vest xanh cầm micro, kiểu chibi; không dùng ảnh thật). Hình: public/img/mia.svg, mia-face.svg (nút), sinh bằng tools/art/mia.py. Lucky vẫn là linh vật Toán, không làm gia sư.
- Nút tròn Anh Mía "Ask" ở góc mọi màn bài học (shell gắn theo route: /lesson, /kinder/:pack/:mode, /library/:id). Bấm → nhắc bố mẹ ngồi cùng → mở trang claude.ai `TUTOR_URL#<pack>--<bước>`.
- `setTutorStep(kind)`: bài học báo bước đang làm (M10 player, M9 kinder). Tự xóa khi đổi màn.
- Trang Anh Mía (artifact claude.ai, capability sample + tts + dictation): lời nhắc khóa trong bài, câu ngắn, có lựa chọn bấm, 6 câu ôn ~5 phút, con bấm chọn (bố mẹ mới gõ), rồi nhận xét cho bố mẹ. Nguồn: /mnt/project-files/code/ai-tutor/tpl.html; danh mục bài sinh bằng tools/gen/ai_index.py (chạy lại khi thêm bài, rồi đăng lại trang).
- Không còn công tắc "Cô giáo AI" trong Sổ liên lạc (cờ aiTutor của lõi không dùng nữa).
- 14/12 (anh Phúc): Anh Mía là con trai anh (~12 tuổi) → xưng "anh", gọi bé "em" ở MỌI chỗ (app, nút Ask, trang claude.ai, lời nhắc AI, nhận xét cho bố mẹ); không dùng "cô"/"con"/"bạn". Giọng đọc trang Anh Mía: máy đọc Kokoro-82M int8 chạy ngay trong trang (giọng nam Mỹ am_puck, phát nhanh 1.22 lần → giọng cậu bé, ~147 Hz), máy nào cũng cùng một giọng, không dùng giọng Claude/giọng máy (từng ra giọng nữ). Lần đầu tải ~120 MB, lưu IndexedDB. Nguồn: /mnt/project-files/code/ai-tutor/voice/.
- 14/12 12:30 (anh Phúc chốt): đổi thành THẦY Mía (giữ hình cậu bé), xưng "thầy", gọi bé "em" mọi chỗ. Giọng = giọng Claude (capability tts), bố mẹ chọn 1 trong 4 giọng trên trang, KHÔNG tải gì. Bản giọng cậu bé Kokoro ~80 MB đã bỏ (cất ở /mnt/project-files/code/ai-tutor/voice/). Các dòng "Anh Mía"/"cậu bé" ở trên là lịch sử.

## Thầy Mía 2.0 chạy trong máy (22/12, đủ 20 Unit lớp 5, cờ `mia2`, chỉ bật ở /beta/)
- Mã: `local/`. `brain.ts` tủ nghĩa từ (20.000 từ × 128 số int8) · `understand.ts` hiểu câu bé nói + sửa 10 kiểu lỗi hay gặp · `talk.ts` điều khiển hội thoại (thuần, thử tự động được) · `ui.tsx` màn hình phủ lên bài học.
- Dữ liệu: `content/tutor/brain/` (dùng chung, sinh bằng tools/gen/tutor_vectors.py) và `content/tutor/<unit>/tutor.json`. Mở lần đầu tự tải trước cả hai gói (2,8 MB), sau đó không cần mạng.
- Hai kiểu Unit: Unit 4 (hoạt động lúc rảnh) dùng `Talk`; mọi Unit khác có `beats` (câu hỏi, hướng trả lời, câu nối tiếp nằm trong dữ liệu) dùng `unit-talk.ts`.
- Thêm Unit: soạn `tools/gen/tutor/<unit>.txt` (khuôn: g5-u5.txt), chạy `python3 tools/gen/tutor_unit.py <unit>`, thêm vào `local/units.ts`, chạy `tests/m18-units.test.ts` (tự kiểm mọi Unit). KHÔNG sửa tay tutor.json của các Unit này. Đổi nội dung đã đăng thì tăng `version` trong pack.json (dòng version của tutor_unit.py) để máy tải lại.
- An toàn: `understand.ts` xếp loại distress/sad (dừng, khuyên kể người lớn, 111), danger (nước, lửa, đường, cơ thể, người lạ), loss, hurt; bài thử "an toàn" phải giữ khi sửa.
- Trí nhớ mỗi bé: kho progress, khóa `tutor-<unit>` (điều đã kể, lỗi cần nhắc lại, câu đố đã giải, từ hay quên). Không gửi đi đâu.
- Micro dùng nhận dạng giọng của trình duyệt: nhiều máy cần mạng cho riêng phần này; không mạng thì chạm câu gợi ý hoặc gõ chữ.
- Bé nói điều đáng lo (bị đánh, bắt nạt…): thầy không hỏi tiếp, khuyên kể với người lớn tin cậy và số 111.
