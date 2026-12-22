# Bộ kiểm thử mới (cổng chất lượng) – VietKids English

Cổng kiểm thử nghiêm khắc: chạy một lệnh, ra phiếu chấm PASS/FAIL kèm mức độ (nặng/vừa/nhẹ).

## Chạy

```bash
node tools/qa/gate/run.cjs                 # tự build (npm run build) rồi phục vụ dist/ cục bộ
QA_SKIP_BUILD=1 node tools/qa/gate/run.cjs # dùng dist/ có sẵn, bỏ qua bước build
QA_URL=https://… node tools/qa/gate/run.cjs # thử bản đã triển khai
```

Chạy khoảng 5–7 phút (phần B chiếm gần hết). Kết quả trong `tools/qa/gate/out/`: `report.html` (có ảnh thu nhỏ), `report.md`, `screenshots/`. Mã thoát 0 = ĐẠT, 1 = KHÔNG ĐẠT.
Cần Playwright + Chromium có sẵn (không chạy `playwright install`). Thư mục `out/` đã nằm trong `.gitignore`.

## Bốn phần

- **A. Nội dung** (`content-audit.cjs`): đếm Unit/từ vựng/bước theo cấp; kiểm phonics (Mầm non, lớp 1–2), bài viết/đánh vần, bài đọc hiểu lớp 2–5, số bước và từ tối thiểu; liệt kê truyện có từ chỉ màu để người xem tranh.
- **B. Vai** (`flows.cjs`): bé 5 tuổi, bé lớp 3, bố mẹ ở 360×640 và 390×844: tràn ngang, cỡ chữ, cỡ nút, nav lặp, micro ở bước nói, lỗi console, nút chết, độ trễ, số lần bấm.
- **C. Trình duyệt** (`variants.cjs`): Chrome Android, iPhone Safari (giả lập UA bằng Chromium, chưa có WebKit thật), Zalo (UA thêm "Zalo").
- **D. Phiếu chấm** (`report.cjs`): ĐẠT chỉ khi 0 FAIL nặng và ≤ 3 FAIL vừa.

## Thêm / siết quy tắc

- Sửa số, danh sách từ khoá trong `rules.json` (vd. `minStepsPerUnit`, `minWordsPerUnit`, `writingActivityTypes`, `readingStepKinds`, `ui.minTapPx`, `ui.maxTapsToLesson`). Không cần sửa code.
- Quy tắc nội dung mới: thêm một lệnh `add(id, tên, mức, đạt?, chi tiết)` trong `content-audit.cjs`.
- Quy tắc giao diện mới: thêm đo đạc vào hàm `measure()` và một dòng `viol(...)` trong `audit()` (`lib.cjs`), rồi `declare(...)` trong `flows.cjs` để mục hiện cả khi PASS.
- Lỗi console tới máy chủ ngoài (do mạng thử nghiệm chặn) được bỏ qua theo `ignoreConsoleRegex`.
