# M17 · Tủ quà (v0.1)

Con tích **💎 ngọc chăm chỉ** khi học, đổi quà trong **Tủ quà**, quà về **Tủ của con**.

- Kiếm ngọc: xong bước học mới +3; mỗi sao mới +10 (làm lại bài cũ không "cày" được); đọc xong truyện +10; nghe 10 phút +5; học mỗi ngày +20 × chuỗi ngày (3 ngày ×1.5, 7 ×2, 14 ×3).
- **Cấp chăm chỉ** tính theo SỐ NGÀY đã học: 0/3/7/14/30/60/100 ngày → Hạt mầm … Huyền thoại. Quà đẹp cần cả ngọc lẫn cấp, nên học dồn một ngày không với tới.
- 20 quà, 5 bậc (Đồng 30–60, Bạc 120–220, Vàng 350–600, Kim cương 900–1700, Huyền thoại 2500–5000; cấp 1→7). Quà chưa đủ cấp hiện "❔ Mystery gift".
- Bố mẹ (Sổ liên lạc → Tủ quà): thêm quà thật (giá ngọc + cấp), xem ngọc từng con, bấm "Đã trao" khi con đổi quà thật.
- Dữ liệu: kho `rewards`, bản ghi `gift:<childId>` và `_family-gifts` (có trong sao lưu/chuyển máy; xóa hồ sơ con thì xóa theo).
- Sự kiện nghe: lesson:done, step:done (M6, mới), story:read, listen:minutes, child:changed. Phát: gifts:changed.
- Route `/gifts`; nút 🎁 trên bản đồ (kèm số ngọc).
