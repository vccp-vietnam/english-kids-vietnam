"""Vẽ tranh minh họa bằng Gemini (lượt miễn phí, cần GEMINI_API_KEY). Chạy trên GitHub Actions vì máy Claude bị chặn mạng.
Dùng: python tools/art/pics.py [tools/art/pics.json] [--force p03.webp,p05.webp]  (bỏ qua tranh đã có)."""
import base64, io, json, os, sys, time, urllib.request
from PIL import Image

cfg = json.load(open(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'tools/art/pics.json'))
force = set(sys.argv[sys.argv.index('--force') + 1].split(',')) if '--force' in sys.argv else set()
os.makedirs(cfg['dir'], exist_ok=True)
MODEL = os.environ.get('GEMINI_IMAGE_MODEL', 'gemini-2.5-flash-image')
KEY = (os.environ.get('GEMINI_API_KEY') or sys.exit('Chưa có khóa GEMINI_API_KEY trong GitHub Secrets')).strip().strip('"\'')

def fetch(prompt, seed):
    url = f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent'
    body = json.dumps({'contents': [{'parts': [{'text': 'Draw a picture. ' + prompt}]}],
                       'generationConfig': {'responseModalities': ['IMAGE'], 'seed': seed}}).encode()
    last = None
    for i in range(4):
        try:
            req = urllib.request.Request(url, body, {'Content-Type': 'application/json', 'x-goog-api-key': KEY})
            r = json.load(urllib.request.urlopen(req, timeout=120))
            for part in r['candidates'][0]['content']['parts']:
                d = part.get('inlineData') or part.get('inline_data')
                if d:
                    data = base64.b64decode(d['data'])
                    Image.open(io.BytesIO(data)).verify()
                    return data
            last = 'không có ảnh trong kết quả: ' + json.dumps(r)[:300]
        except Exception as e:
            last = str(e) + (' ' + e.read().decode()[:300] if hasattr(e, 'read') else '')
        print('  lỗi', last, flush=True)
        if 'API_KEY_INVALID' in last:
            sys.exit('Khóa GEMINI_API_KEY sai, dừng (độ dài khóa: %d)' % len(KEY))
        time.sleep(15 * (i + 1))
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
