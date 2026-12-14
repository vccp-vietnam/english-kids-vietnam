# M18 · Gia sư AI "Anh Mía" (v0.2)
- 14/12: đổi cô Lucky thành Anh Mía (cậu bé vest xanh cầm micro, kiểu chibi; không dùng ảnh thật). Hình: public/img/mia.svg, mia-face.svg (nút), sinh bằng tools/art/mia.py. Lucky vẫn là linh vật Toán, không làm gia sư.
- Nút tròn Anh Mía "Ask" ở góc mọi màn bài học (shell gắn theo route: /lesson, /kinder/:pack/:mode, /library/:id). Bấm → nhắc bố mẹ ngồi cùng → mở trang claude.ai `TUTOR_URL#<pack>--<bước>`.
- `setTutorStep(kind)`: bài học báo bước đang làm (M10 player, M9 kinder). Tự xóa khi đổi màn.
- Trang Anh Mía (artifact claude.ai, capability sample + tts + dictation): lời nhắc khóa trong bài, câu ngắn, có lựa chọn bấm, 6 câu ôn ~5 phút, con bấm chọn (bố mẹ mới gõ), rồi nhận xét cho bố mẹ. Nguồn: /mnt/project-files/code/ai-tutor/tpl.html; danh mục bài sinh bằng tools/gen/ai_index.py (chạy lại khi thêm bài, rồi đăng lại trang).
- Không còn công tắc "Cô giáo AI" trong Sổ liên lạc (cờ aiTutor của lõi không dùng nữa).
- 14/12 (anh Phúc): Anh Mía là con trai anh (~12 tuổi) → xưng "anh", gọi bé "em" ở MỌI chỗ (app, nút Ask, trang claude.ai, lời nhắc AI, nhận xét cho bố mẹ); không dùng "cô"/"con"/"bạn". Giọng đọc trang Anh Mía: giọng nam Mỹ của máy (Andrew/Guy/Aaron…, ưu tiên Natural) nâng pitch 1.35 cho ra giọng cậu bé; máy không có giọng nam Mỹ thì dùng giọng Claude 'rounded'.
