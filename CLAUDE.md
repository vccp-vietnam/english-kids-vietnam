# CLAUDE.md

Phần 1 là thông tin riêng của dự án VietKids English. Phần 2 là quy tắc chung khi viết code. Nếu hai phần khác nhau, theo phần 1.

# Phần 1. Dự án VietKids English

## Cách làm việc với chủ dự án

- Chủ dự án là anh Phúc. Trả lời bằng tiếng Việt, câu ngắn, từ dễ hiểu. Nói kết quả trước, chi tiết kỹ thuật sau.
- Chú thích trong code, tài liệu, CHANGELOG và lời ghi commit viết bằng tiếng Việt.
- Hỏi trước khi: đưa lên nhánh `main`, xóa dữ liệu hoặc nội dung bài học, đổi tính năng đã duyệt, thêm thư viện mới, dùng dịch vụ mất tiền.
- Báo đúng sự thật: chưa chạy thử thì nói chưa chạy thử.

## App là gì

PWA miễn phí dạy tiếng Anh và Toán tiếng Anh cho trẻ 5–11 tuổi: Mầm non, tiếng Anh lớp 1–5 theo Global Success, Toán theo Kết nối tri thức. Không tài khoản, không máy chủ, dữ liệu học chỉ lưu trên máy của gia đình.

Công nghệ: Preact, TypeScript, Vite, IndexedDB (`idb`), Vitest. Đăng trên GitHub Pages.

## Lệnh

```
npm ci              # cài thư viện
npm run dev         # chạy thử trên máy
npm test            # thử tự động
npm run typecheck   # kiểm tra kiểu
npm run build       # đóng gói nội dung rồi build
node tools/qa/gate/run.cjs   # cổng chất lượng, 5–7 phút, cần Playwright + Chromium
```

Trước khi báo xong: `npm test`, `npm run typecheck` và `npm run build` đều phải đạt. Sửa giao diện hoặc bài học thì chạy thêm cổng chất lượng.

## Nhánh và đăng bản

- `staging` → bản thử `/beta/`. Mọi thay đổi vào đây trước.
- `main` → bản chính, trẻ em đang dùng thật. Chỉ gộp khi anh Phúc duyệt.
- Từ 25/12 bản thử tạm tắt để dành chỗ cho Thư viện. Cần thử thì đổi `BAN_THU` thành `'bat'` trong `.github/workflows/deploy.yml` (nhánh `main`), thử xong đổi lại `'tat'`.
- Khi bản thử bật, mỗi lần đăng đều build cả hai nhánh. Một nhánh hỏng thì cả hai bản không đăng được.
- Tính năng chưa duyệt đặt sau một cờ trong `app/core/flags.ts` (`on: false, betaOn: true`). Khi lên bản chính, nhớ bật cờ.
- Thay đổi người dùng thấy được thì ghi vào đầu `CHANGELOG.md`.

## Thư mục

| Thư mục | Chứa gì |
|---|---|
| `app/core/` | Lõi: dữ liệu, cài đặt, cờ, điều hướng, sự kiện |
| `app/modules/mNN-…/` | Từng tính năng |
| `app/shell/` | Ghép các module thành app |
| `app/ui/` | CSS dùng chung |
| `content/` | Bài học, truyện, hình, âm thanh |
| `tools/gen/` | Công cụ sinh bài học |
| `tools/qa/` | Kiểm thử chất lượng |
| `tests/` | Thử tự động |

Đọc `MODULE.md` của module trước khi sửa module đó, và cập nhật file này nếu cách hoạt động thay đổi.

## Quy tắc bắt buộc

**Dữ liệu của trẻ**
- Chỉ lõi được chạm IndexedDB. Module khác gọi hàm từ `app/core`.
- Đổi cách lưu: thêm một bước vào cuối `MIGRATIONS` trong `app/core/migrate.ts`. Không sửa bước cũ, không xóa dữ liệu.
- Không thêm theo dõi, quảng cáo hay gửi dữ liệu ra ngoài. Không nới lỏng CSP trong `tools/security.mjs`.

**Lõi đã đóng băng**
- Không đổi danh sách hàm trong `app/core/MODULE.md` khi anh Phúc chưa duyệt.

**Nội dung bài học**
- Không sửa tay file `*.gen.ts`. Sửa nguồn trong `tools/gen/` rồi chạy lại công cụ.
- `manifest.json` và `content/index.json` do `tools/pack.mjs` sinh ra, không đưa vào git.
- Nguồn hình, âm thanh, bài mới phải có trong `content/sources.csv` với giấy phép được phép. Không dùng nguồn có giấy phép NC.
- Không chép nội dung sách giáo khoa. Chỉ nêu tên sách để đối chiếu.
- Giọng đọc MP3 do GitHub Actions sinh khi `pack.json` trên `staging` thay đổi.

**Giao diện cho trẻ**
- Ưu tiên điện thoại: thử ở 360×640 và 390×844, không tràn ngang.
- Chữ từ 14px, nút bấm từ 44px.
- Phải chạy được khi mất mạng.

**Bản quyền**
- Giữ dòng © Trần Sỹ Phúc, `LICENSE`, `LICENSE-CONTENT.txt` và `BAN-QUYEN.md`.
- Repo này công khai: không đưa mật khẩu, mã khóa hay thông tin riêng của gia đình vào.

---

# Phần 2. Quy tắc chung khi viết code

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.
