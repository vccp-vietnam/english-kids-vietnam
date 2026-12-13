# M18 · Cô giáo AI (v0.1)
- Nút tròn Lucky "Ask" ở góc mọi màn bài học (shell gắn theo route: /lesson, /kinder/:pack/:mode, /library/:id). Bấm → nhắc bố mẹ ngồi cùng → mở trang claude.ai `TUTOR_URL#<pack>--<bước>`.
- `setTutorStep(kind)`: bài học báo bước đang làm (M10 player, M9 kinder). Tự xóa khi đổi màn.
- Trang cô giáo (artifact claude.ai, capability sample + tts + dictation): lời nhắc khóa trong bài, câu ngắn, có lựa chọn bấm, 6 câu ôn ~5 phút, con bấm chọn (bố mẹ mới gõ), rồi nhận xét cho bố mẹ. Nguồn: /mnt/project-files/code/ai-tutor/tpl.html; danh mục bài sinh bằng tools/gen/ai_index.py (chạy lại khi thêm bài, rồi đăng lại trang).
- Không còn công tắc "Cô giáo AI" trong Sổ liên lạc (cờ aiTutor của lõi không dùng nữa).
