# M2 · Âm thanh — `m02-v0.1` (đã duyệt 14/12, có trên bản chính)

Phát bài nghe, danh sách phát, phát nền khi tắt màn hình, nút trên màn hình khóa, tiếng động, đếm phút nghe.
Cần: M1. Trang thử: `/beta/lab/m02/` · Mã: `app/modules/m02-audio/` · Thử tự động: `tests/m02-audio.test.ts`

## Danh sách hàm cố định
| Hàm | Ghi chú |
|---|---|
| `setQueue(tracks, start?, autoplay?)` | `Track = {id, title, src, artist?, artwork?}`. Gọi từ một lần chạm (iPhone chặn tự phát) |
| `play()`, `pause()`, `toggle()`, `stop()`, `next()`, `prev()`, `playAt(i)`, `seek(giây)` | `prev()` giữa bài thì về đầu bài |
| `setRepeat('off'\|'all'\|'one')`, `setShuffle(bool)`, `setVolume(0..1)`, `setRate(0.75..1.25)` | Tốc độ chậm cho bé nhỏ |
| `getState()`, `onState(fn)` | `{queue, index, track, playing, loading, position, duration, repeat, shuffle, volume, rate, error}` |
| `playClip(src)` → Promise | Đọc một từ / lời đề: nhạc đang phát vặn nhỏ rồi trả lại, không mất danh sách |
| `registerSfx({tên: src})`, `sfx(tên)`, `setSfxEnabled(bool)` | Tiếng động; chạm nhanh nhiều lần vẫn kêu đủ |
| `setListener(mãCon)` | Mỗi phút nghe thật báo `listen:minutes {childId, minutes: 1}` |

## Quy tắc
- Một thẻ audio duy nhất cho danh sách phát (để phát nền + màn hình khóa hoạt động), một thẻ riêng cho đọc chen.
- Bài lỗi: báo `error` rồi tự sang bài sau 1,5 giây.
- Cờ `backgroundAudio` tắt: dừng khi tắt màn hình / chuyển app.
- Âm thanh trong trang thử là nhạc chuông tự tạo, chưa phải giọng Kokoro (sinh giọng chạy trên GitHub Actions, làm cùng nội dung).

## Cách thử trên điện thoại
1. Bấm ▶ → nghe nhạc, thanh thời gian chạy. Bấm ⏭ ⏮, chọn bài trong danh sách.
2. Tắt màn hình → nhạc vẫn phát; màn hình khóa có tên bài, nút phát/dừng/chuyển bài.
3. Bài "Bài lỗi" → hiện cảnh báo và tự chuyển bài.
4. Lặp 1 bài / lặp cả danh sách / trộn bài / tốc độ 0.75× đều đúng.
5. Bấm nhanh các nút tiếng động; khi nhạc đang phát bấm "Đọc chen" → nhạc nhỏ lại rồi to lại.
6. Tắt "Phát nền" → tắt màn hình thì nhạc dừng. Nghe đủ 1 phút → ô đếm tăng.
