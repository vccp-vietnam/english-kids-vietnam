/**
 * Plugin build: dấu bản quyền + dấu ấn ẩn trên bản phát hành (BAN-QUYEN.md).
 * - Mọi file JS/CSS đầu ra mở đầu bằng dòng bản quyền /*! … *\/ (được giữ lại sau khi nén).
 * - Sửa mã ở generateBundle (trước khi ghi file), để bước tính mã băm SRI/precache ở closeBundle
 *   (tools/security.mjs) đọc đúng nội dung cuối cùng.
 * Mã đã được nén + đổi tên biến (minify mặc định của Vite) và không xuất sourcemap.
 */
const SIG = 'VKE-2026-TSP';
export const BANNER = `/*! VietKids English © 2026 Trần Sỹ Phúc · ${SIG} · Dành tặng miễn phí các em học sinh Việt Nam. Được bảo hộ theo Luật Sở hữu trí tuệ Việt Nam; sao chép, kinh doanh trái phép sẽ bị xử lý theo pháp luật. Mã: PolyForm Noncommercial 1.0.0 · Nội dung: CC BY-NC-SA 4.0 · Bản gốc: https://vietkids-english.github.io/english-kids-vietnam/ */\n`;

export const brand = () => ({
  name: 'vietkids-brand',
  apply: 'build',
  enforce: 'post',
  generateBundle(_opts, bundle) {
    for (const f of Object.values(bundle)) {
      if (f.type === 'chunk' && !f.code.startsWith('/*! VietKids')) f.code = BANNER + f.code;
      else if (f.type === 'asset' && f.fileName.endsWith('.css') && typeof f.source === 'string' && !f.source.startsWith('/*! VietKids')) f.source = BANNER + f.source;
    }
  },
});
