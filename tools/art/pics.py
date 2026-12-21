"""Vẽ tranh minh họa bằng Pollinations (miễn phí, không cần khóa). Chạy trên GitHub Actions vì máy Claude bị chặn mạng.
Dùng: python tools/art/pics.py [tools/art/pics.json] [--force p03.webp,p05.webp]  (bỏ qua tranh đã có)."""
import io, json, os, sys, time, urllib.parse, urllib.request
from PIL import Image

cfg = json.load(open(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'tools/art/pics.json'))
force = set(sys.argv[sys.argv.index('--force') + 1].split(',')) if '--force' in sys.argv else set()
os.makedirs(cfg['dir'], exist_ok=True)
HOSTS = ['https://image.pollinations.ai/prompt/', 'https://gen.pollinations.ai/image/']

def fetch(prompt, seed):
    q = urllib.parse.quote(prompt)
    last = None
    for host in HOSTS:
        url = f'{host}{q}?width=1024&height=768&model=flux&nologo=true&seed={seed}'
        for i in range(3):
            try:
                req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
                data = urllib.request.urlopen(req, timeout=120).read()
                Image.open(io.BytesIO(data)).verify()
                return data
            except Exception as e:
                last = f'{host}: {e}'
                print('  lỗi', last, flush=True)
                time.sleep(8 * (i + 1))
    raise RuntimeError(last)

fail = 0
for n, p in enumerate(cfg['pics']):
    path = os.path.join(cfg['dir'], p['file'])
    if os.path.exists(path) and p['file'] not in force:
        continue
    seed = p.get('seed', 1000 + n * 7) + (int(time.time()) % 1000 if p['file'] in force else 0)
    print('Vẽ', p['file'], flush=True)
    try:
        img = Image.open(io.BytesIO(fetch(cfg['style'] + ' ' + p['prompt'], seed))).convert('RGB').resize((1024, 768))
        img.save(path, 'WEBP', quality=82)
    except Exception as e:
        fail += 1
        print('KHÔNG VẼ ĐƯỢC', p['file'], e)
    time.sleep(3)
sys.exit(1 if fail else 0)
