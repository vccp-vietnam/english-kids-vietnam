# M11 · Toán tiếng Anh (Mảng C) — `m11-v0.2` (đã duyệt 14/12, có trên bản chính)

Đảo Toán 6 vùng, Mầm non → lớp 5, mỗi vùng một bài mẫu. Bài chạy bằng **trình 7 bước của M10** (`LessonPlayer`), nội dung là gói M4 (`content/math/`).
Cần: M1, M2, M4, M6, M7, M10. Mã: `app/modules/m11-math/` · Thử tự động: `tests/m11-math.test.ts`

## Khung chương trình (v0.2, anh yêu cầu 13/12)
Dựng lại theo khung mạch chủ đề của bộ sách Toán – Tiếng Anh "I learn Maths" anh chọn: **Numbers · Calculations · Fractions & decimals · Shapes & patterns · Measures · Time · Position & movement · Graphs & data**. Mỗi lớp (Mầm non → lớp 5) có danh sách chủ đề theo từng mạch (`CURRICULUM` trong `curriculum.ts`); kiến thức từng chủ đề vẫn khớp bài Toán Kết nối tri thức trên lớp. Chỉ dùng khung chủ đề, không chép nội dung sách. Chủ đề chưa có bài hiện "soon".

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `REGIONS` | 6 vùng: Counting Cove (MN), Number Garden (L1), Clock Tower Town (L2), Multiplication Mountain (L3), Fraction Falls (L4), Decimal Space Station (L5); mỗi vùng có danh sách bài `{pack, id, title, vi}` |
| `regionFor(grade)` | Vùng gợi ý cho mức của con |
| `<MathIsland child onOpen(packId) onTest(lớp) onBack>` | Hàng 6 vùng (mỗi lớp một vùng, vùng của con viền vàng) → mạch chủ đề → bài; sao từng bài |
| `STRANDS`, `CURRICULUM`, `byStrand(lớp)`, `lessonsOf(lớp)` | Khung mạch chủ đề; thêm bài = gắn `pack` vào chủ đề |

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

## Nội dung đầy đủ (13/12)
Đủ 69 chủ đề (63 bài mới). Sinh từ `tools/gen/math/<lớp>.txt` bằng `python3 tools/gen/math.py` (ghi `content/math/m-*` + `packs.gen.ts`, tự gắn vào `CURRICULUM` theo tên chủ đề). Câu máy đọc tự đổi dấu toán, phân số, đơn vị thành chữ.

## Bài kiểm tra Toán (mẫu lớp 4)
Soạn ở `tools/gen/math-test/<lớp>.txt`, `math.py` sinh `content/math/m-<lớp>-test1/` (`exam.json`, `pack.json`). Chạy bằng `ExamPlayer` của M10 (đường dẫn `#/math-test/<lớp>`, lưu strand C). Thêm lớp thì ghi vào `MATH_TESTS`.
