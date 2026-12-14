# M8 · Bản đồ + phần thưởng — `m08-v0.1` (đã duyệt 14/12, có trên bản chính)

Bản đồ phiêu lưu 8 đảo bay (nền vẽ theo thiết kế Cổng 2), sao, huy hiệu, chuỗi ngày, phút nghe, bảng vinh danh (tắt sẵn).
Cần: M1, M7. Trang thử: `/beta/lab/m08/` · Mã: `app/modules/m08-map/`, nền `public/img/map/world.svg` (sinh bằng `tools/art/map.py`) · Thử tự động: `tests/m08-rewards.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `startRewards()` | Gọi một lần khi mở app. Nghe `lesson:done`, `listen:minutes`, `story:read` |
| `getRewards(childId)` → `{stars, lessonsDone, mathDone, listenMin, stories, streak, bestStreak, lastDay, badges[]}` | Kho `rewards` của M1, mỗi con một dòng |
| `update(childId, fn, day?)`, `bumpStreak(r, day)`, `newBadges(r)`, `today()` | Ghi lần lượt, không đè nhau |
| `BADGES` | Bước đầu tiên, Đôi tai vàng (60 phút nghe), Mọt sách (10 truyện), Nhà toán học nhí (5 bài Toán), Chăm chỉ (7 ngày liền), Nhà sưu tầm sao (50 sao) |
| `ISLANDS`, `PATH`, `islandState(đảo, mức, thưViệnBật)` → `here / open / misty / soon` | Đảo có `route` để M14 nối màn |
| Giao diện: `<WorldMap child onIsland onSwitch?>`, `<BadgeSheet>`, `<BadgeCelebration childId>` | |
| Sự kiện: `reward:badge {childId, badge}`, `reward:changed {childId}`, khai báo sẵn `story:read` cho Thư viện | |

## Quy tắc
- Chặng mở tự do + gợi ý: đảo của con có vòng vàng và "Start here!"; đảo cao hơn phủ sương + quả cầu "?", chạm vào thì gợi ý quay về đảo của con nhưng vẫn "Peek inside" được. Đảo Toán luôn mở. Thư viện theo cờ `library`.
- Đường đi phát sáng tới đảo của con.
- Bảng vinh danh chỉ hiện khi phụ huynh bật (`settings.leaderboard`), chỉ so các con trong nhà.

## Cách thử trên điện thoại
1. Chọn con, đổi mức lớp → vòng vàng, "Start here!", sương và đường sáng đổi theo.
2. Chạm đảo phủ sương → bảng gợi ý; chạm đảo mở → dòng báo vào màn nào.
3. Ô 2 bấm các nút → ⭐ 🔥 🏅 tăng; lần đầu có màn "New badge!".
4. Chạm ⭐ → kho báu: huy hiệu đã có sáng, chưa có mờ kèm cách đạt. Bật Bảng vinh danh ở ô 3 → có bảng xếp hạng các con.
