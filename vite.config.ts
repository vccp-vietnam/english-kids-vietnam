import { defineConfig, type Plugin } from 'vite';
import preact from '@preact/preset-vite';
import { brand } from './tools/brand.mjs';
import { security } from './tools/security.mjs';
import { resolve, join, extname } from 'node:path';
import { readFileSync, readdirSync, existsSync, cpSync, createReadStream } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const root = import.meta.dirname;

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

// Mỗi thư mục lab/mNN là một trang thử.
const labs = Object.fromEntries(
  readdirSync(join(root, 'lab'))
    .filter((d) => /^m\d\d$/.test(d))
    .map((d) => [d, resolve(root, 'lab', d, 'index.html')]),
);

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [preact(), content(), brand(), security({ root, base: process.env.VITE_BASE ?? '/' })],
  define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(pkg.version) },
  build: { sourcemap: false, rollupOptions: { input: { main: resolve(root, 'index.html'), ...labs } } },
  test: { environment: 'happy-dom', include: ['tests/**/*.test.ts'] },
} as any);
