/**
 * Bản tặng trường: mở app bằng link ?truong=nguyen-tuan thì trang chủ và Giới thiệu có tên, logo, tranh của trường.
 * Link chung không hiện gì của trường. Bài học và dữ liệu dùng chung một app.
 */
const base = import.meta.env.BASE_URL;

export const school = new URLSearchParams(location.search).get('truong') === 'nguyen-tuan'
  ? { name: 'Trường TH&THCS Nguyễn Tuân', logo: `${base}img/truong/nguyen-tuan/logo.webp`, art: `${base}img/truong/nguyen-tuan/tranh.webp` }
  : null;

// Cài ra màn hình chính từ link của trường thì lần mở sau vẫn là bản của trường (start_url có ?truong=).
if (school) document.querySelector('link[rel="manifest"]')?.setAttribute('href', `${base}manifest-nguyen-tuan.webmanifest`);
