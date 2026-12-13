# M13 · Sổ liên lạc — `m13-v0.1` (chờ duyệt)

Khu phụ huynh (mở sau cổng PIN của M5), nền sáng, tiếng Việt: theo dõi từng con, báo cáo tuần, báo cáo quá trình, gợi ý cho bố mẹ, cài đặt, đổi PIN, sao lưu file, "Có gì mới".
Cần: M1, M5, M6, M7, M8, M12. Trang thử: `/beta/lab/m13/` (PIN thử 1234) · Mã: `app/modules/m13-parent/` · Thử tự động: `tests/m13-parent.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `startLog()` | Gọi một lần khi mở app. Nghe `study:done` (phút + bài theo mảng) và `listen:minutes` → kho `dailyLog` |
| `logDay(childId, fn, ngày)` | Ghi lần lượt, không đè nhau |
| `weekReport(childId, ngàyCuối)` → `{days[7], total, study, listen, lessons, activeDays, avgScore}` | |
| `skills(progress[])` → Nghe / Nói / Đọc–nhận biết / Toán (0..1) | Gom điểm từng bước bài (`SKILL_STEPS`) |
| `weakLessons(progress[])`, `tips(tuần, kỹNăng, sốTừĐếnHạn)`, `lessonName(id)` | |
| `makeBackup()`, `downloadBackup()`, `restoreFromText(text)`, `daysSince(iso)` | File `vietkids-sao-luu-YYYYMMDD.json`; trên điện thoại mở bảng Chia sẻ (Zalo, Drive…) |
| `WHATS_NEW`, `hasNews(seen)` | Chấm cam ở tab "Có gì mới" đến khi bố mẹ mở xem |
| Giao diện: `<ParentBook onExit day?>`, `<ChildReport child day?>` | |

## Quy tắc
- Không gửi dữ liệu ra ngoài: mọi báo cáo tính trong máy.
- Khôi phục = thay toàn bộ dữ liệu, phải bấm nút xác nhận riêng.
- Đổi PIN / câu hỏi bảo mật / mã khôi phục mới đều cần PIN hiện tại.
- Giới hạn thời gian mỗi ngày: lưu ở `settings.screenLimitMin`; M14 nhắc con nghỉ khi hết giờ.

## Cách thử trên điện thoại
1. Ô 1 "Giả lập 1 tuần học" → tab Các con: số phút, biểu đồ 7 ngày theo màu mảng, kỹ năng, bài cần ôn, gợi ý.
2. Cài đặt: sửa/thêm hồ sơ, bật tắt micro, giới hạn giờ, đổi PIN (PIN cũ 1234).
3. Sao lưu: tải file → xóa dữ liệu trang (hoặc máy khác) → chọn file → khôi phục.
