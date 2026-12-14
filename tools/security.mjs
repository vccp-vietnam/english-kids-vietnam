/**
 * A3 · Chặn mã lạ chạy trong app (chạy khi build, sau khi Vite ghi xong dist/).
 * Làm tuần tự trong một bước để mã băm luôn khớp file cuối cùng:
 *   1. Bản thử /beta/ đổi tên app khi cài ra màn hình.
 *   2. Mỗi trang HTML: chèn chính sách CSP (thẻ meta), bản đồ import có mã băm SRI cho MỌI file JS,
 *      và integrity cho script/style/modulepreload. File bị sửa dù một byte → trình duyệt từ chối chạy.
 *   3. precache.json: danh sách file khung app + mã băm SHA-256 để service worker kiểm tra bản cập nhật.
 */
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';

const sri = (buf) => 'sha384-' + createHash('sha384').update(buf).digest('base64');
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** Chính sách: chỉ chạy mã của chính app; chỉ kết nối tới app + máy nhận Góp ý (Google Apps Script). */
export function cspFor(importMapHash) {
  return [
    "default-src 'self'",
    `script-src 'self' '${importMapHash}'`,
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "font-src 'self'",
    "connect-src 'self' https://script.google.com https://script.googleusercontent.com",
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "require-trusted-types-for 'script'",
    "trusted-types vk-sw",
    'upgrade-insecure-requests',
  ].join('; ');
}

export function security({ root, base }) {
  const dist = join(root, 'dist');
  const walk = (d) =>
    existsSync(join(dist, d))
      ? readdirSync(join(dist, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name).split('\\').join('/')]))
      : [];

  function betaManifest() {
    const f = join(dist, 'manifest.webmanifest');
    if (!existsSync(f) || !/\/beta\/?$/.test(base)) return;
    const m = JSON.parse(readFileSync(f, 'utf8'));
    m.name = 'VietKids English Beta';
    m.short_name = 'VietKids English β';
    writeFileSync(f, JSON.stringify(m));
  }

  function secureHtml() {
    const assets = walk('assets');
    const integrity = Object.fromEntries(assets.map((a) => [base + a, sri(readFileSync(join(dist, a)))]));
    const js = Object.fromEntries(Object.entries(integrity).filter(([u]) => u.endsWith('.js')));
    const importMap = JSON.stringify({ integrity: js });
    const mapHash = 'sha256-' + createHash('sha256').update(importMap).digest('base64');
    const csp = cspFor(mapHash);
    for (const page of walk('').filter((f) => f.endsWith('.html') && !f.startsWith('content/'))) {
      const file = join(dist, page);
      let html = readFileSync(file, 'utf8');
      if (/http-equiv="Content-Security-Policy"/.test(html)) throw new Error(`${page}: đã có CSP, không chèn lần hai`);
      if (/<script(?![^>]*\bsrc=)[^>]*>/.test(html)) throw new Error(`${page}: có mã nội tuyến, CSP sẽ chặn`);
      // integrity cho script/link trỏ tới assets/
      html = html.replace(/<(script|link)\b([^>]*?)\b(src|href)="([^"]+)"([^>]*)>/g, (all, tag, pre, attr, url, post) => {
        const key = new URL(url, 'http://x' + base + page).pathname;
        if (!integrity[key] || /\bintegrity=/.test(all)) return all;
        if (tag === 'link' && !/rel="(stylesheet|modulepreload)"/.test(all)) return all;
        return `<${tag}${pre}${attr}="${url}" integrity="${integrity[key]}"${post}>`;
      });
      html = html.replace(
        '<head>',
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}">\n    <script type="importmap">${importMap}</script>`,
      );
      writeFileSync(file, html);
    }
  }

  function precache() {
    const files = ['index.html', 'manifest.webmanifest', ...walk('assets'), ...walk('img'), ...walk('media/test').filter((f) => /sfx-/.test(f))];
    const hashes = Object.fromEntries(files.map((f) => [f, sha256(readFileSync(join(dist, f)))]));
    writeFileSync(join(dist, 'precache.json'), JSON.stringify({ v: Date.now(), files: ['', ...files], sha256: hashes }));
  }

  return {
    name: 'vietkids-security',
    apply: 'build',
    closeBundle() {
      betaManifest();
      secureHtml();
      precache();
    },
  };
}
