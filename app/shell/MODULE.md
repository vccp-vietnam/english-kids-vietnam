# M14 · Ghép thành app — `m14-v0.1` (đã duyệt 14/12, có trên bản chính)

App hoàn chỉnh ở `/beta/` (bản chính `/` sau khi anh duyệt). Nối M1–M13 bằng đường dẫn `#/…`.
Mã: `app/shell/` (`app.tsx` điều hướng, `time.ts` giới hạn giờ) · Thử tự động: `tests/m14-shell.test.ts`

## Luồng màn hình
| Đường dẫn | Màn | Module |
|---|---|---|
| `#/` | Trang chủ (hiện mỗi lần mở app; link thẳng tới bài học thì vào bài): Bắt đầu học → thiết lập / bản đồ / chọn hồ sơ; Giới thiệu. Mã `home.tsx`, tranh `public/img/home.webp` | — |
| `?truong=nguyen-tuan` | Bản tặng trường (`school.ts`): trang chủ, Giới thiệu có logo, tên, tranh trường; cài ra màn hình chính dùng `manifest-nguyen-tuan.webmanifest` | — |
| `#/about` | Giới thiệu cho phụ huynh, giáo viên: bám chương trình Bộ GD&ĐT, chia sẻ app, nhận dữ liệu từ máy khác (link ở trang chủ và màn chọn hồ sơ) | — |
| `#/install` | Thêm ra màn hình chính: máy chưa cài thì sau mỗi lần tạo hồ sơ app hỏi "Tạo biểu tượng ngoài màn hình?" (`<AskInstall>`): Có → Android Chrome bật bảng cài, máy khác sang màn này; Không → vào bản đồ; Android Chrome có nút cài 1 chạm, iPhone hướng dẫn Safari → Chia sẻ → Thêm vào MH chính, Zalo/Facebook hướng dẫn mở bằng trình duyệt; mở lại được từ Sổ liên lạc → Cài đặt. Máy tính: hướng dẫn theo Chrome/Edge/Safari/Firefox (`desktopBrowser()`), kéo ổ khóa ra Desktop. Thẻ nhắc `<InstallNudge>` ở `#/who` và đáy `#/map` khi chưa cài; "Để sau" lưu `later:<thời điểm>`, nhắc lại sau `SNOOZE_DAYS`=3 ngày (`shouldNudge()`, thử ở `tests/install.test.ts`) | — |
| `#/setup` | Lần đầu: chào mừng → PIN → câu hỏi bảo mật → mã khôi phục → micro | M5 |
| `#/add` → `#/place/:id` | Tạo hồ sơ con → trò chơi xếp trình độ (từ con thứ 2 cần PIN) | M7 |
| `#/who` | "Who's playing today?" mỗi con một đảo; nút Sổ liên lạc | M7 |
| `#/map` | Bản đồ 8 đảo, sao/chuỗi/huy hiệu, nút 📒 Sổ từ vựng | M8 |
| `#/kinder`, `#/kinder/:gói/play\|listen` | Làng Mầm Non | M9 |
| `#/english/:lớp`, `#/lesson/:gói` | Danh sách Unit, bài 7 bước | M10 |
| `#/math` → `#/lesson/:gói` | Đảo Toán | M11 |
| `#/words`, `#/words/review` | Sổ từ vựng, lượt ôn hôm nay | M12 |
| `#/parent` | Cổng PIN → Sổ liên lạc (mở 30 phút) | M5, M13 |
| `#/library`, `#/library/:id` | Thư viện truyện | M15 |
| `#/share` | Chia sẻ app: mã QR (mức H, Pu ở giữa ~5%), sao chép link, Web Share API (link + ảnh `public/share/vietkids-english-qr.jpg`). Link ở Giới thiệu, Sổ liên lạc → Chia sẻ app. Luôn trỏ bản chính (`ORIGINAL`). Mã: `share.tsx`, thử `tests/share.test.ts`. Ảnh in/gửi: thư mục dự án design/qr | — |

## Khởi động
`initCore()` → âm hiệu ứng → `startRewards()` (M8), `startVocab()` (M12), `startLog()` (M13) → đăng ký chạy offline (M4, chỉ bản build).

## Giới hạn thời gian
Bố mẹ đặt ở Sổ liên lạc (15–60 phút/ngày). Đếm phút khi màn hình mở ở khu của con; hết giờ hiện "Time to rest!", bố mẹ nhập PIN cho thêm 15 phút.

## Cách thử trên điện thoại
Mở `/beta/` → thiết lập (PIN tự chọn) → tạo hồ sơ → chơi xếp trình độ → bản đồ → vào từng đảo. Thêm vào màn hình chính để chạy như app.

## Cài như app (PWA)
`public/manifest.webmanifest` + biểu tượng Pu (`public/img/icon-*.png`, `apple-touch-icon.png`, sinh bằng Playwright từ `pu.svg`). Bản `/beta/` tự đổi tên thành "VietKids English Beta" lúc build để không lẫn với bản chính. Mở từ màn hình chính chạy toàn màn hình, không thanh địa chỉ.

## Chặn trình duyệt nhúng (thêm 13/12)
Mỗi trình duyệt/ứng dụng có kho dữ liệu riêng, không máy chủ thì không gộp được. Vì vậy trên máy chưa có dữ liệu, nếu mở trong Zalo, Facebook, Messenger, Claude, TikTok… hoặc WebView (`isEmbedded()` trong `install.ts`), app không cho tạo dữ liệu mà hiện `<OpenInBrowser>`: Android tự mở bằng Chrome (`intent://…;package=com.android.chrome`), iPhone hướng dẫn mở Safari, có nút sao chép link. Nơi đã có dữ liệu thì để nguyên. Lỡ học ở hai trình duyệt: chuyển bằng mã sao lưu dạng chữ.

## Bản quyền + địa chỉ gốc (14/12)
- `copyright.tsx`: `isOriginal()` so mã băm tên máy chủ với danh sách cho phép (vccp-vietnam.github.io/english-kids-vietnam/ và tên mới vietkids-english.github.io/english-kids-vietnam/, localhost, 127.0.0.1). Sai địa chỉ thì `NotOriginalBanner` hiện băng đỏ "Bản gốc miễn phí tại …". **Đổi tên repo/tài khoản hay dùng tên miền riêng thì phải thêm vào `OK_HOSTS`/`OK_PATH`**, nếu không bản chính cũng hiện băng.
- Dấu ấn build: `tools/brand.mjs` (dòng /*! … VKE-2026-TSP */ đầu mọi file JS/CSS, sửa ở generateBundle để mã băm SRI tính đúng); `tools/pack.mjs` ghi `copyright` vào mọi manifest; SVG có chú thích ©. Giấy phép: LICENSE (code), LICENSE-CONTENT.txt (nội dung), BAN-QUYEN.md.

## Kiểm thử theo vai (14/12)
Bộ kiểm thử theo vai ở `tools/qa/gate/` (xem README trong đó): `node tools/qa/gate/run.cjs`; `QA_URL` đổi sang bản thử /beta/.
