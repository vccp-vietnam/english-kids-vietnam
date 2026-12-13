# M11 · Toán tiếng Anh (Mảng C) — `m11-v0.1` (chờ duyệt)

Đảo Toán 6 vùng, Mầm non → lớp 5, mỗi vùng một bài mẫu. Bài chạy bằng **trình 7 bước của M10** (`LessonPlayer`), nội dung là gói M4 (`content/math/`).
Cần: M1, M2, M4, M6, M7, M10. Trang thử: `/beta/lab/m11/` · Mã: `app/modules/m11-math/` · Thử tự động: `tests/m11-math.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `REGIONS` | 6 vùng: Counting Cove (MN), Number Garden (L1), Clock Tower Town (L2), Multiplication Mountain (L3), Fraction Falls (L4), Decimal Space Station (L5); mỗi vùng có danh sách bài `{pack, id, title, vi}` |
| `regionFor(grade)` | Vùng gợi ý cho mức của con |
| `<MathIsland child onOpen(packId) onBack>` | Mọi vùng đều mở; vùng của con có "Start here!"; sao từng bài |

## Bài mẫu (bám mạch bài Toán Kết nối tri thức, lời và đề tự soạn)
| Cấp | Bài | Gói |
|---|---|---|
| Mầm non | Count to 5 – đếm đến 5 | `m-k-count5` |
| Lớp 1 | Adding within 10 – cộng trong phạm vi 10 | `m-g1-add10` |
| Lớp 2 | Telling the time – giờ đúng, giờ rưỡi | `m-g2-time` |
| Lớp 3 | Times table of 3 – bảng nhân 3 | `m-g3-times3` |
| Lớp 4 | Fractions – phân số, tử số, mẫu số | `m-g4-fractions` |
| Lớp 5 | Decimals: tenths – số thập phân (lưu ý 0.5 viết dấu chấm) | `m-g5-decimals` |

Mỗi bài 6 bước + phiếu: 🎵 Chant → 📖 Math words → 💬 Talk (hội thoại + nhập vai) → 🎲 Play → 🧩 Story (toán có lời văn) → 🎤 Say it → 🎁 Phiếu kết quả.
Hình phân số/thập phân là SVG sinh bằng script (thư mục `img/` của gói); đồng hồ dùng emoji 🕐–🕧.

## Thêm bài mới
Tạo gói `content/math/m-<cấp>-<tên>/` (pack.json có `region`, lesson.json dạng `Lesson7` với `strand: "C"`), rồi thêm vào `lessons` của vùng trong `REGIONS`.

## Cách thử trên điện thoại
1. Đổi lớp ở thanh trên → "Start here!" chuyển vùng.
2. Vào từng bài, làm 6 bước; bước Story nghe đề rồi giải; Say it nói đáp án (micro) hoặc nhại theo.
