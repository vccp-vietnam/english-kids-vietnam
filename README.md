# VietKids English

PWA học tiếng Anh và Toán tiếng Anh cho trẻ 5–11 tuổi (Mầm non theo Thông tư 50, Global Success lớp 1–5, Toán theo Kết nối tri thức). Miễn phí, không tài khoản, dữ liệu chỉ lưu trên máy.

- Bản chính: https://vccp-vietnam.github.io/english-kids-vietnam/ (nhánh `main`)
- Bản thử: https://vccp-vietnam.github.io/english-kids-vietnam/beta/ (nhánh `staging`)

Làm từng module M1–M14, mỗi module có trang thử ở `/beta/lab/mNN/` (danh sách: `/beta/#/labs`) và một file `MODULE.md`. App ghép hoàn chỉnh (M14) mở ở `/beta/`.

| Module | Trạng thái | Tài liệu |
|---|---|---|
| M1 Lõi | m01-v1.0, đã duyệt, đóng băng | [app/core/MODULE.md](app/core/MODULE.md) |
| M2 Âm thanh | m02-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m02-audio/MODULE.md) |
| M3 Giọng nói | m03-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m03-speech/MODULE.md) |
| M4 Gói nội dung | m04-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m04-packs/MODULE.md) |
| M5 Thiết lập + PIN | m05-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m05-setup/MODULE.md) |
| M6 Bộ trò chơi | m06-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m06-games/MODULE.md) |
| M7 Hồ sơ con | m07-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m07-profiles/MODULE.md) |
| M8 Bản đồ + thưởng | m08-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m08-map/MODULE.md) |
| M9 Mầm non | m09-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m09-kinder/MODULE.md) |
| M10 Unit tiếng Anh | m10-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m10-unit/MODULE.md) |
| M11 Toán tiếng Anh | m11-v0.2, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m11-math/MODULE.md) |
| M12 Sổ từ vựng | m12-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m12-vocab/MODULE.md) |
| M13 Sổ liên lạc | m13-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m13-parent/MODULE.md) |
| M15 Thư viện truyện | m15-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/modules/m15-library/MODULE.md) |
| M14 Ghép thành app | m14-v0.1, đã duyệt 14/12, có trên bản chính | [MODULE.md](app/shell/MODULE.md) |

```
npm ci && npm test && npm run dev
```
