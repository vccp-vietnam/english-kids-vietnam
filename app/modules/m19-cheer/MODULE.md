# M19 · Chào, khen giọng, thưởng (v0.1)

- **Khen (6):** `cheerRight()` khi đúng (vỗ tay WebAudio + ~10 câu ngẫu nhiên không lặp liền nhau; đúng liên tiếp 3 → "You're a star!"); `cheerWrong()` khi sai: chỉ giọng nhẹ "Try again!", KHÔNG bíp chê.
- **Chào (5):** `<Hello>` hiện 1 lần mỗi lần mở app ở bản đồ: Good morning/afternoon/evening + tên + Today is <thứ> + Unit đang dở + nút "Let's go!". Vắng ≥3 ngày: "Welcome back! I missed you!".
- **Thưởng (15):** `<Reward>`: hộp quà (sticker sưu tầm, 32 cái, kho `rewards` khóa `sticker:<childId>`), pháo hoa, vòng nguyệt quế, cúp, sao bay, mưa kẹo, bóng bay; random không trùng lần trước. Xong cả bài: `big` (cúp/vòng nguyệt quế + nhạc chiến thắng).
- **Giọng:** MP3 Kokoro ở `content/ui/praise/audio/` (sinh bởi workflow "Sinh giọng đọc" từ `pack.json`, tạo bằng `node tools/gen/ui_praise.mjs`). Chưa có MP3 thì dùng giọng máy en-US. Tên bé luôn đọc bằng giọng máy.
