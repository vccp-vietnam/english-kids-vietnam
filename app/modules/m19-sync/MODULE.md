# M19 · Mã gia đình (đồng bộ tiến độ giữa trình duyệt/máy) — m19-v0.1

Vấn đề: mỗi trình duyệt (Chrome, Brave, Safari, trình duyệt trong Zalo/Facebook…) có kho dữ liệu riêng, nên cùng một bé mở ở hai nơi thành hai hồ sơ. Biểu tượng ngoài màn hình dùng chung kho với trình duyệt đã tạo ra nó.

Hai lớp giải pháp:
1. **Gom về một chỗ** (app/shell/open-browser.tsx): trình duyệt nhúng chưa có dữ liệu → màn "Mở bằng Chrome/Safari" (Android `intent://…package=com.android.chrome`, iPhone `x-safari-https://…`, 3 bước bấm ⋯, nhắc chạm biểu tượng Pu). Đã có dữ liệu → dải nhắc trên cùng. Tab trình duyệt mà máy đã có biểu tượng → `<IconTip>`.
2. **Mã gia đình** (module này): đồng bộ hai chiều qua Apps Script của chủ app.

## Mã và bảo mật
- Mã `VK-XXXX-XXXX-XXXX`: 12 ký tự từ 31 chữ/số dễ đọc (bỏ 0/O/1/I/L) ≈ 59 bit. `normCode()` nhận chữ thường, khoảng trắng, thiếu gạch.
- Máy chủ chỉ nhận `idOf(code)` = SHA-256("vietkids-family:"+mã) (40 hex) và gói `seal()` của M13 (nén + AES-GCM, khóa PBKDF2 100k từ mã). Chủ bảng tính không đọc được. PIN vốn chỉ là băm PBKDF2.
- Mã lưu ở localStorage `vk[-beta]-sync` ({code, rev, at, err}); chỉ hiện trong Sổ liên lạc (sau PIN). "Xóa dữ liệu khỏi máy này" tắt luôn đồng bộ.

## Đồng bộ (sync.ts)
- `syncNow()`: pull → `mergeDumps(local, remote)` → ghi máy này nếu khác (`db.restoreAll(…, 'sync')` + `loadSettings(true)`) → push nếu máy chủ thiếu, kèm `base` = phiên bản đã thấy. Máy chủ trả `conflict` + bản mới nhất → gộp lại, tối đa 4 vòng.
- Tự chạy: 1,5 s sau khi mở app; 15 s sau mỗi thay đổi (lesson/step/reward/gifts/story/listen/settings), 5 s sau khi đổi hồ sơ con; khi quay lại app (> 60 s); khi ẩn app nếu còn thay đổi chưa gửi.
- `createFamily()` (Sổ liên lạc → Mã gia đình), `joinFamily(code)` (#/join, #/join/<mã>, nút ở màn Giới thiệu và màn Mở bằng Chrome). Máy đã có dữ liệu thì #/join cần PIN.

## Hòa trộn (merge.ts, hàm thuần, có test)
- progress: sao/điểm/số lần/từng bước lấy cao hơn; firstDoneAt sớm hơn, lastDoneAt muộn hơn.
- rewards (M8): số đếm lấy cao hơn, huy hiệu gộp, chuỗi ngày theo lastDay muộn hơn.
- gift:<id> (M17): earned cao hơn, đã tiêu (earned−gems) cao hơn, ngọc = earned − tiêu; quà gộp; quà thật đã trao thì bỏ khỏi chờ trao.
- vocab: bản ôn sau cùng; dailyLog: phút từng mảng cao hơn, danh sách bài dài hơn, truyện gộp.
- children: bản sửa sau cùng (`updatedAt` mới thêm ở M7); settings: `updatedAt` mới thêm ở Lõi; parent: PIN theo `updatedAt`, trạng thái khóa tạm giữ của máy này. meta giữ của máy này.
- Xóa hồ sơ con → "bia mộ" `_sync-gone` trong kho rewards, mọi nơi bỏ hồ sơ đó.
- Lần đầu nhập mã: `unifyChildren()` coi hồ sơ CÙNG TÊN hai nơi là một bé.
- Giới hạn: học cùng lúc ở hai nơi khi mất mạng thì số đếm lấy bên cao hơn (không cộng dồn).

## Máy chủ
tools/insights/Code.gs bản 3 (cùng URL `INSIGHTS_URL`): `kind: "sync"`, `op: pull|push`. Trang "Đồng bộ": [mã băm, phiên bản, cập nhật, độ dài, dữ liệu chia ô 45.000 ký tự]. Gói tối đa 1,5 triệu ký tự. Trả JSON (ContentService, CORS mở). Thử: tests/m19-sync.test.ts chạy chính Code.gs trên Apps Script giả (tests/gas-fake.ts).
