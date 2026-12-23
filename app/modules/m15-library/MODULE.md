# M15 · Thư viện truyện (đảo Story Tree) — `m15-v0.1` (đã duyệt 14/12, có trên bản chính)

Truyện cổ tích, ngụ ngôn kinh điển (Aesop, Grimm, Andersen, Perrault, dân gian Anh/Nga/Mỹ/Việt Nam) VietKids English tự viết lại lời tiếng Anh theo cấp độ Mầm non → lớp 5, bám từ vựng Global Success. Mỗi câu một giọng đọc chậm, tô sáng câu và từng từ, chạm câu nào nghe câu đó, có bài học rút ra và 3 câu hỏi sau truyện.
Cần: M2, M4, M6, M7, M12 (M8 nghe `story:read`). Màn: `/#/library`, `/#/library/<id>` · Mã: `app/modules/m15-library/` · Thử tự động: `tests/m15-library.test.ts`

## Bộ sách trên kệ (mỗi cấp xếp theo thứ tự này)
- 📗 **First reader** — sách tập đọc VietKids English tự sáng tác (học cách làm của sách phân cấp, không chép): mỗi trang 1 câu mẫu lặp đổi 1 từ, trang cuối bất ngờ, tranh to, chữ to nhất (Mầm non 36px). Có bậc đọc Step 1/2/3 trong mỗi cấp. 13 cuốn Mầm non – lớp 2.
- 🔬 **Science** — truyện khoa học VietKids English tự sáng tác (32 truyện, Mầm non – lớp 5; đợt 4 thêm giác quan, cái bóng, bốn mùa, côn trùng, gió, nhóm thức ăn, rắn-lỏng-khí, loài ong, vi trùng, Trái Đất quay, điện, biển sâu, quang hợp, trọng lực): ngày đêm, nổi chìm, nóng lạnh, cây cần gì, vòng đời gà và bướm, nhà của con vật, vòng tuần hoàn của nước, nam châm, Hệ Mặt Trời, cơ thể, khủng long, núi lửa, cầu vồng, chuỗi thức ăn, trăng, tái chế, âm thanh. Lớp 3–5 ít trang tranh, nhiều chữ hơn.
- 🌿 **Nature** (8) và 🌏 **Social** (8) — thiên nhiên, xã hội (nghề nghiệp, chợ, Tết, bản đồ, Việt Nam, thế giới, di sản). 🏫 **School life**, 🐾 **Animal tales** — truyện dài lớp 3–5. Nguồn có "English Nature/Social/School/Animal/Adventure".
- Nhân vật (14/12, anh dặn đừng chỉ Pu và Lucky): Minh 👦, Lan 👧, em An 🧒, Mia 👧🏼 (bạn từ Úc), Leo 👦🏾, cô Hoa 👩‍🏫, ông Ba 👴, bà Tư 👵, dì tiến sĩ Kim 👩‍🔬. Lời nhân vật mới do người kể đọc ("..." said Lan). Pu và Lucky chỉ xuất hiện thỉnh thoảng.
- 🌱 **Good habits** — truyện nề nếp, đạo đức VietKids English tự sáng tác, Pu và Lucky + bạn bè (chào hỏi, đánh răng, rửa tay, ăn rau, xin lỗi, lời kỳ diệu, chia sẻ, dọn đồ chơi, xếp hàng, trung thực, giúp việc nhà, an toàn giao thông, bạn mới, kiên trì, trả của rơi). 15 truyện Mầm non – lớp 3.
- 🦊 Fable · 🏰 Fairy tale · 🌏 Folk tale · 🇻🇳 Viet Nam — truyện kinh điển kể lại (thêm đợt 3: Cô bé quàng khăn đỏ, Hansel và Gretel, Jack và cây đậu thần, Bạch Tuyết, Người đẹp ngủ trong rừng, Mèo đi hia, Rapunzel — theo bản gốc Grimm/Perrault/Jacobs, không dùng chi tiết riêng của phim).
- 🧭 **Adventure** — kể lại ngắn gọn tiểu thuyết đã hết bản quyền, lớp 4–5: Hai vạn dặm dưới đáy biển, Đảo giấu vàng, Rô-bin-xơn, Gu-li-vơ, 80 ngày vòng quanh thế giới, A-li-xơ, Phù thủy xứ Oz (giày bạc theo sách, không theo phim).
- 📅 **Story of the day** đầu kệ (`storyOfDay`): mỗi ngày một truyện đúng cấp của con, ưu tiên truyện chưa đọc.

## Nội dung
- Viết truyện trong `tools/gen/library/stories.txt` (định dạng ở đầu file), chạy `python3 tools/gen/library.py` → `content/library/<id>/{pack,story}.json` (gói `lib-<id>`) + `app/modules/m15-library/stories.gen.ts` (danh mục kệ sách).
- Mỗi câu khai trong `tts` của pack.json → workflow "Sinh giọng đọc" (Kokoro) tạo `audio/lNN.mp3`. Câu trùng (điệp khúc) dùng chung file. Lời nhân vật: giọng Pu / Lucky (`pu` / `sam`), còn lại người kể (`narrator`). Tốc độ: Mầm non 0.74 → lớp 5 0.86.
- Mầm non – lớp 3 dùng thì hiện tại; lớp 4–5 thì quá khứ. Câu hỏi Mầm non – lớp 2 chọn hình (emoji), lớp 3–5 chọn câu.
- Chỉ dùng cốt truyện thuộc phạm vi công cộng; không chép lời bản dịch / phim (không dùng chi tiết riêng của Disney). Tên riêng Việt ép âm trong `NAMES` của library.py.

## Tranh và chữ
- Tranh: `scene.tsx` vẽ SVG cảnh nền (thêm school, town, bath, kitchen, beach, zoo); `@pu`, `@lucky` = tranh linh vật thật (`S:` / `P: [cảnh]` trong stories.txt) + emoji nhân vật xếp tự động (`layoutArt`): hậu tố `+` to, `-` nhỏ; `^` bay trên trời; `~` bong bóng cảm xúc trên đầu hình trước.
- Cỡ chữ theo cấp: Mầm non 30px, lớp 1 28, lớp 2 25, lớp 3 22, lớp 4 20, lớp 5 19.

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `<Library child onBack onOpen(id)>` | Kệ sách theo cấp độ, mặc định cấp của con (★), truyện đã đọc viền vàng + sao |
| `<StoryReader child storyId onExit onMore?>` | Bìa → các trang → trang kết (bài học) → câu hỏi (M6 Runner) → kết quả |
| `loadStory(id)`, `STORIES`, `flatten(story)`, `wordAt(câu, giây, độ dài)`, `validateStory(story)` | |

## Quy tắc
- Cả truyện là một hàng phát M2 (tên truyện → từng câu → bài học): tắt màn hình vẫn nghe tiếp, màn hình khóa có nút; đếm phút nghe. Rời truyện thì dừng.
- Đang đọc: trang tự lật theo giọng; chạm câu = đọc từ câu đó; ❮ ❯ khi đang dừng chỉ lật trang. Nút Aa ẩn chữ (chỉ nghe + nhìn hình), 🇻🇳 hiện nghĩa, 🐢 chậm thêm (0.85×).
- Xong câu hỏi: `finishLesson` (M6, mã bài = mã gói `lib-<id>`) → sao, Sổ liên lạc ghi "Thư viện · tên truyện"; lần đầu báo `story:read` (huy hiệu Mọt sách); từ mới của truyện vào Sổ từ vựng.
- Câu chưa có giọng: hiện chữ, M2 tự bỏ qua sau 1,5 giây, có dòng báo nhẹ.

## Cách thử trên điện thoại
1. Bản đồ → đảo Story Tree → tab cấp độ của con có ★ → chạm một truyện → "▶ Read to me": nghe từng câu, chữ sáng dần theo giọng, trang tự lật.
2. Bấm ⏸, lật ❮ ❯, chạm một câu bất kỳ → đọc từ câu đó. Thử Aa, 🇻🇳, 🐢.
3. Tắt màn hình giữa truyện → vẫn nghe tiếp; màn hình khóa có tên truyện.
4. Hết truyện → trang "The End" có bài học → "Quiz time!" → 3 câu → sao → kệ sách hiện sao, Sổ từ vựng có từ mới.

## Tranh màu nước theo trang (23/12)
- Mỗi trang truyện có thể có `img` (file webp 640×480 trong `img/` của gói truyện); có thì reader hiện tranh đó thay cho cảnh ghép từ emoji (`art`).
- Sinh bằng `tools/art/story.py` (lời nhắc từng trang ở `tools/art/sp/*.json`, `story-prompts.json`), vẽ bằng workflow "Vẽ tranh". `python3 tools/art/story.py apply` gắn `img` vào `story.json`: PHẢI chạy lại sau mỗi lần `tools/gen/library.py` sinh lại truyện (library.py ghi đè story.json).
- Gói truyện nặng: giữ tranh nhỏ (640×480), vì cả bản chính và bản thử đăng chung dưới 1 GB.
