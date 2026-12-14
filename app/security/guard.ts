/**
 * Lớp bảo vệ chạy đầu tiên (A3 · chặn mã lạ).
 * 1. Chống nhúng: trang khác không được đặt app vào khung (iframe) để lừa trẻ bấm.
 *    (frame-ancestors không có tác dụng trong thẻ meta, GitHub Pages không đặt được header, nên làm bằng JS.)
 * 2. Ghi nhận vi phạm chính sách bảo mật (CSP) ra console để kiểm thử thấy ngay.
 */
if (window.top !== window.self) {
  document.documentElement.style.display = 'none';
  try {
    window.top!.location.href = window.self.location.href;
  } catch {
    /* Trang ngoài chặn chuyển hướng: app vẫn ẩn, không hiện gì trong khung. */
  }
  throw new Error('VietKids English không chạy trong khung của trang khác.');
}

document.addEventListener('securitypolicyviolation', (e) => {
  console.warn('[VietKids bảo mật] chặn', e.violatedDirective, e.blockedURI || '(mã nội tuyến)');
});
