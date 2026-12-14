# M7 · Hồ sơ con — `m07-v0.1` (đã duyệt 14/12, có trên bản chính)

Thêm/sửa/xóa hồ sơ, màn "Who's playing today?" (mỗi con một đảo bay), bài chơi xếp trình độ.
Cần: M1, M4, M6. Trang thử: `/beta/lab/m07/` · Mã: `app/modules/m07-profiles/` · Thử tự động: `tests/m07-profiles.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `listChildren()`, `getChild(id)`, `addChild({name, avatar, grade})`, `updateChild(id, patch)`, `removeChild(id)` | Tối đa 6 hồ sơ. Xóa hồ sơ xóa luôn tiến độ, sổ từ, thưởng của con đó |
| `selectChild(id)`, `currentChildId()`, `currentChild()` | Con đang học (nhớ trên máy) |
| `placeFrom(lớp, đúngỞLớp[], đúngỞLớpDưới[])`, `savePlacement(id, mức)`, `PLACEMENT` | 2 câu ở lớp của con + 2 câu lớp dưới |
| `Child = {id, name, avatar, grade, level, placedAt, color, createdAt}` | `grade` = lớp thật; `level` = mức học trong app |
| `GRADES`, `GRADE_VI`, `GRADE_EN`, `GRADE_LAND`, `AVATARS`, `ISLAND_COLORS` | |
| Giao diện: `<ProfilePicker onPick onParent? onAdd?>`, `<ProfileEditor child? onDone onCancel?>`, `<Placement child onDone>`, `<Island color>` | |
| Sự kiện: `child:changed {id, what}`, `child:selected {id}` | |

## Quy tắc
- Chỉ lưu tên gọi (tối đa 20 ký tự), nhân vật emoji, lớp, mức học. Không ảnh thật, không ngày sinh, không họ tên đầy đủ.
- Xếp trình độ: đúng ≥ 1/2 câu lớp mình → học đúng lớp; không thì lớp dưới (nếu câu lớp dưới làm được), không nữa thì hai bậc dưới. Mầm non không xếp. Phụ huynh đổi mức bất cứ lúc nào.
- Câu xếp trình độ dùng emoji, không cần tải gói.

## Cách thử trên điện thoại
1. "Thêm con" → nhập tên, chọn nhân vật, chọn lớp → Tạo → làm 4 câu → kết quả mức học.
2. Làm sai hết → app gợi ý học mức thấp hơn, có câu giải thích cho bố mẹ.
3. Quay lại màn chọn: mỗi con một đảo bay, có tên vùng đất theo mức học.
4. "Sửa …": đổi tên, nhân vật, mức; "Xóa hồ sơ" phải bấm 2 lần.
