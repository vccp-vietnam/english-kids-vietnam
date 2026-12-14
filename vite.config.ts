import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { brand } from './tools/brand.mjs';
import { resolve, join, extname } from 'node:path';
import { readFileSync, readdirSync, existsSync, cpSync, createReadStream, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const root = import.meta.dirname;

/** Chính sách bảo mật: chặn mọi kết nối ra ngoài trang app (chỉ thêm khi build). */
const csp = (): Plugin => ({
  name: 'vietkids-csp',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace(
      '<head>',
      `<head>\n    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self' https://script.google.com https://script.googleusercontent.com; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'">`,
    ),
});

/** Thư mục content/ (gói nội dung) được phục vụ khi chạy thử và chép vào bản build. */
const TYPES: Record<string, string> = { '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.csv': 'text/csv' };
const content = (): Plugin => ({
  name: 'vietkids-content',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const m = /\/content\/(.+?)(\?|$)/.exec(req.url ?? '');
      const file = m && join(root, 'content', decodeURIComponent(m[1]));
      if (!file || !file.startsWith(join(root, 'content')) || !existsSync(file)) return next();
      res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
      createReadStream(file).pipe(res);
    });
  },
  closeBundle() {
    cpSync(join(root, 'content'), join(root, 'dist', 'content'), { recursive: true, filter: (s) => !s.endsWith('pack.json') });
  },
});

/** Bản thử /beta/ cài ra màn hình với tên riêng để không lẫn với bản chính. */
const manifest = (): Plugin => ({
  name: 'vietkids-manifest',
  apply: 'build',
  closeBundle() {
    const f = join(root, 'dist', 'manifest.webmanifest');
    if (!existsSync(f) || !/\/beta\/?$/.test(process.env.VITE_BASE ?? '')) return;
    const m = JSON.parse(readFileSync(f, 'utf8'));
    m.name = 'VietKids English Beta'; m.short_name = 'VietKids English β';
    writeFileSync(f, JSON.stringify(m));
  },
});

/** Danh sách file khung app để service worker lưu sẵn ngay lần mở đầu (mở lại khi mất mạng vẫn chạy). */
const precache = (): Plugin => ({
  name: 'vietkids-precache',
  apply: 'build',
  closeBundle() {
    const dist = join(root, 'dist');
    const walk = (d: string): string[] => readdirSync(join(dist, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
    const files = ['', 'index.html', 'manifest.webmanifest', ...walk('assets'), ...walk('img'), ...walk('media/test').filter((f) => /sfx-/.test(f))];
    writeFileSync(join(dist, 'precache.json'), JSON.stringify({ v: Date.now(), files: files.map((f) => f.split('\\').join('/')) }));
  },
});

// Mỗi thư mục lab/mNN là một trang thử.
const labs = Object.fromEntries(
  readdirSync(join(root, 'lab'))
    .filter((d) => /^m\d\d$/.test(d))
    .map((d) => [d, resolve(root, 'lab', d, 'index.html')]),
);

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [preact(), csp(), content(), manifest(), precache(), brand()],
  define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(pkg.version) },
  build: { sourcemap: false, rollupOptions: { input: { main: resolve(root, 'index.html'), ...labs } } },
  test: { environment: 'happy-dom', include: ['tests/**/*.test.ts'] },
} as any);
