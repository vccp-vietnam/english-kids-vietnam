# M1 · Lõi — `m01-v1.0` (đã duyệt, đóng băng 12/12/2026)

Phần móng chạy ngầm cho mọi module. Không cần module nào trước.
Trang thử: `/beta/lab/m01/` · Mã: `app/core/` · Thử tự động: `tests/core.test.ts`

## Danh sách hàm cố định (module khác chỉ dùng `import … from 'app/core'`)

| Nhóm | Hàm | Ghi chú |
|---|---|---|
| Khởi động | `initCore()` → `{name, version, from, ran, beta, meta, persisted}` | Mở kho, chạy chuyển đổi dữ liệu, nạp cài đặt, ghi meta, bật điều hướng, xin giữ dữ liệu lâu dài |
| Dữ liệu | `db.get(kho, khóa?)`, `db.put(kho, giá trị)`, `db.del`, `db.all`, `db.byChild(progress\|vocab\|dailyLog, mãCon)`, `db.deleteChild`, `db.dumpAll`, `db.restoreAll`, `db.clearAll` | 8 kho: meta, parent, settings (một dòng); children, rewards (khóa mã con); progress, vocab, dailyLog (khóa [con, bài/từ/ngày]). Khôi phục chạy trong một giao dịch: lỗi thì không mất gì |
| Sự kiện | `emit(tên, dữ liệu)`, `on`, `once`, `onAny` | `lesson:done`, `word:learned`, `listen:minutes`, `settings:changed`, `flag:changed`, `route:changed`, `data:replaced`. Module sau thêm loại mới bằng cách mở rộng `interface CoreEvents` |
| Cài đặt | `getSettings()`, `getSetting(k)`, `updateSettings(patch)` | micConsent, leaderboard, screenLimitMin, favoriteTopics, lastBackupAt, whatsNewSeen, flags. Mặc định đều tắt |
| Cờ | `isOn(cờ)`, `setFlag(cờ, bật)`, `listFlags()` | aiTutor, speech, leaderboard, backgroundAudio, donate, library (bản thử bật sẵn) |
| Điều hướng | `addRoute(mẫu, dữLiệu, mãModule)`, `navigate(đường, replace?)`, `back()`, `current()`, `onRoute()`, `listRoutes()` | Dạng `#/math/:grade/:lesson`, hỗ trợ `*` và `?query`. Trùng đường dẫn giữa 2 module báo lỗi ngay |
| Preact | `useRoute`, `useSettings`, `useFlag`, `useEvent` (`app/core/preact`) | |
| Phiên bản | `APP_VERSION`, `CORE_VERSION` | |

## Quy tắc
- Đã đóng băng: muốn đổi danh sách hàm ở trên thì sửa tài liệu thiết kế, anh duyệt lại rồi mới sửa code.
- Chỉ Lõi chạm IndexedDB. Bản chính kho `vietkids`, bản thử kho `vietkids-beta`.
- Đổi cách lưu: thêm một bước vào cuối `MIGRATIONS` (app/core/migrate.ts), không sửa bước cũ, không xóa dữ liệu.
- Mã sao lưu từ bản app mới hơn bị từ chối (nhắc cập nhật app).
- Không gửi dữ liệu ra ngoài: CSP chỉ cho kết nối tới chính trang app; phông chữ đóng gói sẵn.
- Để sau: gộp dailyLog cũ hơn 1 năm (làm cùng M13); PIN thuộc M5, âm thanh M2, giọng nói M3.

## Cách thử trên điện thoại
1. Điều hướng: bấm 6 nút, ô màn hình đổi đúng; nút Back của máy quay lại màn trước; "Đường sai" hiện ❓.
2. Cài đặt: bật micro + giới hạn 30 phút → Tải lại trang → vẫn bật.
3. Cờ: bật "cô giáo AI" → có dấu ★ → tắt → mất ★.
4. Sự kiện: bấm 3 nút → mỗi lần một dòng mới trên cùng.
5. Dữ liệu: thêm 2 hồ sơ → Sao lưu ra file → Xóa sạch (bấm 2 lần) → Khôi phục từ file → số liệu quay lại.
6. Nâng cấp: chạy → thấy ✅ "Dữ liệu được chuyển, không mất".
