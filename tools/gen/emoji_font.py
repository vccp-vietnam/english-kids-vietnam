#!/usr/bin/env python3
"""Rút gọn phông Noto Color Emoji còn các emoji đời mới (từ Emoji 12, 2019) mà app đang dùng, cho máy Android cũ.
Chạy lại khi tests/emoji-font.test.ts báo thiếu:
  pip install fonttools brotli && npm pack @fontsource/noto-color-emoji && tar xzf *.tgz
  python3 tools/gen/emoji_font.py package/files/noto-color-emoji-emoji-400-normal.woff2
Ghi: app/ui/emoji.woff2, app/ui/emoji.css"""
import glob, os, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
# Khoảng mã giống hàm isNew trong tests/emoji-font.test.ts
NEW = [(0x1F6D5, 0x1F6DF), (0x1F6FA, 0x1F6FF), (0x1F7E0, 0x1F7F0), (0x1F90C, 0x1F90F), (0x1F93F, 0x1F93F), (0x1F971, 0x1F972), (0x1F977, 0x1F979),
       (0x1F97B, 0x1F97B), (0x1F9A3, 0x1F9AF), (0x1F9BA, 0x1F9BF), (0x1F9C3, 0x1F9CF), (0x1FA70, 0x1FAFF)]

used = set()
for pat in ('content/**/*.json', 'app/**/*.ts', 'app/**/*.tsx'):
    for f in glob.glob(os.path.join(ROOT, pat), recursive=True):
        used |= {ord(c) for c in open(f, encoding='utf-8').read() if any(a <= ord(c) <= b for a, b in NEW)}
out = os.path.join(ROOT, 'app', 'ui', 'emoji.woff2')
subprocess.run(['pyftsubset', sys.argv[1], '--unicodes=' + ','.join(f'{c:X}' for c in sorted(used)), '--flavor=woff2',
                '--drop-tables+=SVG ', '--name-IDs=*', '--output-file=' + out], check=True)
rng = ', '.join(f'U+{c:X}' for c in sorted(used))
open(os.path.join(ROOT, 'app', 'ui', 'emoji.css'), 'w', encoding='utf-8').write(f"""/* Sinh bằng tools/gen/emoji_font.py, đừng sửa tay. Emoji đời mới cho máy Android cũ (Noto Color Emoji, SIL OFL 1.1). */
@font-face {{
  font-family: 'VK Emoji';
  src: url('./emoji.woff2') format('woff2') tech(color-COLRv1);
  font-display: swap;
  unicode-range: {rng};
}}
/* Chỉ Android: iPhone và máy tính giữ hình emoji của máy */
:root.android {{
  --font-title: 'VK Emoji', 'Baloo 2', system-ui, sans-serif;
  --font-body: 'VK Emoji', 'Nunito', system-ui, sans-serif;
}}
/* Nút không khai phông thì không thừa hưởng phông của trang */
:where(.android) button {{ font-family: 'VK Emoji', system-ui, sans-serif; }}
.android .reader .scene text {{ font-family: 'VK Emoji', 'Noto Color Emoji', sans-serif; }}
""")
print(len(used), 'emoji,', os.path.getsize(out), 'byte')
