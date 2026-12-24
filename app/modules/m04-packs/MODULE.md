# M4 · Gói nội dung — `m04-v0.1` (đã duyệt 14/12, có trên bản chính)

Đọc danh sách gói và manifest, đọc file trong gói, "Tải trước" cả gói để học không mạng, xóa gói, xem dung lượng. Kèm công cụ kiểm tra bản quyền + đóng gói chạy trước mỗi lần build.
Cần: M1. Mã: `app/modules/m04-packs/`, `public/sw.js`, `tools/pack.mjs` · Thử tự động: `tests/m04-pack-tool.test.ts`

## Gói nội dung
- Mỗi thư mục trong `content/` có `pack.json` là một gói: `{id, strand A|B|C, level k|g1..g5, title, titleVi, version, sources[]}` + các file JSON, hình, MP3.
- `tools/pack.mjs` (tự chạy trước `build`/`dev`) sinh `manifest.json` (danh sách file, dung lượng, mã kiểm tra) và `content/index.json`. Dừng build nếu: thiếu trường, nguồn không có trong `content/sources.csv`, giấy phép ngoài danh sách (self, public-domain, cc0, cc-by, cc-by-sa, apache-2.0, suno-pro), có NC, JSON hỏng, từ trỏ tới hình/âm thanh không có.

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `listPacks(fresh?)` → `PackInfo[]` | Không mạng: chỉ trả các gói đã tải (không nhớ lại, có mạng là thấy đủ) |
| `loadManifest(pack)`, `readJson(pack, file)`, `fileUrl(pack, file)` | `fileUrl` dùng cho img/audio, không mạng vẫn lấy được nếu đã tải |
| `status(pack)` → `none \| ready \| update` | |
| `download(pack, onProgress?, signal?)` | Tải đủ mới đánh dấu đã tải; file đã đúng mã thì bỏ qua (đứt mạng tải tiếp). Báo `pack:installed` |
| `prefetch(ids)` | Tải lần lượt, âm thầm (cờ `autoSave`); mất mạng thì có mạng lại tải tiếp |
| `remove(pack)` | Báo `pack:removed` |
| `listInstalled()`, `storage()`, `fmtBytes()` | |
| `registerOffline()` | Bật service worker theo phần app (bản thử chỉ quản /beta/) |

## Quy tắc
- Cờ `britSpell`: `readJson` đổi chữ bài học sang kiểu Anh (`spelling.ts`), trừ truyện. File bài và giọng đọc không đổi.
- Trạng thái gói đã tải lưu ngay trong Cache Storage (`vk-packs-v1`, bản thử `vk-beta-packs-v1`), không thêm kho vào M1.
- Service worker: gói = lấy bộ nhớ đệm trước (trả đúng đoạn 206 cho Safari phát MP3); khung app = mạng trước, mất mạng dùng bản đã lưu.
- Gói trong trang thử là gói giả (hình tự vẽ, tiếng chuông thay giọng đọc).

## Cách thử trên điện thoại
1. Bấm "Tải trước" gói Con vật → thanh tiến độ chạy → "Đã tải".
2. Bấm "Mở gói" → 4 thẻ con vật, chạm thẻ có tiếng.
3. Bật chế độ máy bay → tải lại trang → ô 3 báo "Không có mạng" → Mở gói Con vật vẫn hiện hình, có tiếng; Mở gói Đếm đến 10 (chưa tải) báo lỗi nhẹ nhàng.
4. Tắt máy bay, "Xóa khỏi máy" → trạng thái về "Chưa tải".
