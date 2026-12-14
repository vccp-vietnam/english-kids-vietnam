# Kiểm thử theo vai (Playwright) – VietKids English

Bộ script đóng vai người dùng (bố mẹ, bé Mầm non → lớp 5) bấm thử app đã build.

1. Build và phục vụ: `npm run build` → chép `dist/` vào `/tmp/site/english-kids-vietnam/` → `python3 -m http.server 8765 -d /tmp/site`.
2. Chạy: `mkdir -p /tmp/qa/shots && node tools/qa/e2e/s1.cjs` (ảnh chụp vào `/tmp/qa/shots`).
   Đổi địa chỉ (vd. bản thử /beta/): `QA_URL=http://localhost:8765/english-kids-vietnam/beta/`.
- `lib.cjs`: `setup()` thiết lập PIN 1234 + hồ sơ bé + xếp lớp, `autoplay()` tự làm bài.
- `flow.cjs`: luồng trọn vẹn (thiết lập → bản đồ → Toán → Sổ liên lạc → chuyển máy bằng QR).
- `r*.cjs`, `s*.cjs`, `v*.cjs`: từng kịch bản theo vai (đợt kiểm thử 13/12).
- `audit.py`: soát nội dung (file thiếu, đáp án, emoji trùng); `spell.py`: soát chính tả.
