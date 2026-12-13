# Có gì mới

## 13/12 — Chant đọc chậm, ngắt nhịp, sửa vần
- Mọi chant/bài thơ (Mầm non → lớp 5, Tiếng Anh + Toán) đọc chậm hơn: Mầm non/lớp 1 tốc độ 0.72, lớp 2 0.75, lớp 3 0.78, lớp 4–5 0.8; mỗi dòng đọc riêng, nghỉ 0.6–0.8 giây giữa các dòng để bé đọc theo.
- tools/tts.py: khai "pause" (giây) → đọc từng dòng (ngắt bằng \n), chèn quãng lặng giữa dòng.
- Thư viện nghe Mầm non: chant, từ, vận động (nghỉ 1.5 giây để bé làm theo), truyện đọc từng câu.
- Viết lại lời ~80 chant cho đều nhịp (4 phách/dòng) và có vần cặp AABB; bỏ các câu mượn bài hát quen thuộc.
- Màn chant tô sáng dòng đang đọc (karaoke).

## 0.1.0 · 12/12/2026
- M1 Lõi (m01-v1.0): phần móng lưu dữ liệu trên máy, chuyển màn hình, cài đặt, công tắc tính năng, nâng cấp dữ liệu không mất, kênh báo sự kiện.

## Bản thử /beta/ · 13/12/2026 (chờ duyệt)
- M2 Âm thanh, M3 Giọng nói, M4 Gói nội dung, M5 Thiết lập + PIN, M6 Bộ trò chơi, M7 Hồ sơ con, M8 Bản đồ + thưởng, M9 Mầm non (chủ đề Animals), M10 Unit tiếng Anh (Lớp 3 Unit 16 My pets), M11 Toán tiếng Anh (6 bài mẫu Mầm non → lớp 5), M12 Sổ từ vựng (ôn ngắt quãng), M13 Sổ liên lạc (báo cáo, cài đặt, sao lưu), M14 ghép thành app hoàn chỉnh ở /beta/.
- Mầm non đủ 12 chủ đề Thông tư 50 (sinh từ `tools/gen/preschool/topics.txt` bằng `tools/gen/preschool.py`), mỗi chủ đề có bài 4 bước + 4 bài nghe (chant, từ, vận động, truyện).
- Toán tiếng Anh đủ 69 chủ đề Mầm non → lớp 5 (63 bài mới sinh từ `tools/gen/math/<lớp>.txt` bằng `tools/gen/math.py`).
- Mọi lớp đều vào học được: bản đồ không còn đảo "đang ngủ" (lớp của con chỉ đánh dấu); danh sách Unit có thanh chọn Lớp 1–5 (⭐ = lớp của con), lớp trên nhắc "học vượt, có thể hơi khó".
