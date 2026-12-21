"""Vẽ tranh minh họa bằng Cloudflare Workers AI (lượt miễn phí, cần CLOUDFLARE_API_TOKEN và CLOUDFLARE_ACCOUNT_ID). Chạy trên GitHub Actions vì máy Claude bị chặn mạng.
Dùng: python tools/art/pics.py [tools/art/pics.json] [--force p03.webp,p05.webp]  (bỏ qua tranh đã có)."""
import base64, io, json, os, sys, time, urllib.request
from PIL import Image

cfg = json.load(open(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'tools/art/pics.json'))
force = set(sys.argv[sys.argv.index('--force') + 1].split(',')) if '--force' in sys.argv else set()
os.makedirs(cfg['dir'], exist_ok=True)
TOKEN = (os.environ.get('CLOUDFLARE_API_TOKEN') or sys.exit('Chưa có CLOUDFLARE_API_TOKEN trong GitHub Secrets')).strip()
ACCOUNT = (os.environ.get('CLOUDFLARE_ACCOUNT_ID') or sys.exit('Chưa có CLOUDFLARE_ACCOUNT_ID trong GitHub Secrets')).strip()
BASE = f'https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/ai/run/'
H = {'Authorization': 'Bearer ' + TOKEN, 'Content-Type': 'application/json'}
MODELS = ['@cf/black-forest-labs/flux-1-schnell', '@cf/stabilityai/stable-diffusion-xl-base-1.0']
dead = set()

def call(model, prompt, seed):
    body = {'prompt': prompt[:2000], 'seed': seed, **({'steps': 6} if 'flux' in model else {'width': 1024, 'height': 768})}
    resp = urllib.request.urlopen(urllib.request.Request(BASE + model, json.dumps(body).encode(), H), timeout=180).read()
    if resp[:1] == b'{':
        return base64.b64decode(json.loads(resp)['result']['image'])
    return resp  # SDXL trả thẳng ảnh

def fetch(prompt, seed):
    last = None
    for model in MODELS:
        if model in dead:
            continue
        for i in range(2):
            try:
                data = call(model, prompt, seed + i)
                Image.open(io.BytesIO(data)).verify()
                print('  mô hình', model, flush=True)
                return data
            except Exception as e:
                last = f'{model}: {e} ' + (e.read().decode()[:250].replace("\n", " ") if hasattr(e, 'read') else '')
                print('  lỗi', last, flush=True)
                if getattr(e, 'code', 0) in (400, 401, 403, 404):
                    dead.add(model)
                    break
                time.sleep(10)
    sys.exit('Không mô hình nào vẽ được: ' + str(last))

def to_43(img):
    w, h = img.size
    nh = round(w * 3 / 4)
    if nh < h:
        top = (h - nh) // 2
        img = img.crop((0, top, w, top + nh))
    return img.resize((1024, 768))

fail = 0
for n, p in enumerate(cfg['pics']):
    path = os.path.join(cfg['dir'], p['file'])
    if os.path.exists(path) and p['file'] not in force:
        continue
    seed = p.get('seed', 1000 + n * 7) + (int(time.time()) % 1000 if p['file'] in force else 0)
    print('Vẽ', p['file'], flush=True)
    try:
        img = Image.open(io.BytesIO(fetch(cfg['style'] + ' ' + p['prompt'], seed))).convert('RGB')
        to_43(img).save(path, 'WEBP', quality=82)
    except Exception as e:
        fail += 1
        print('KHÔNG VẼ ĐƯỢC', p['file'], e)
    time.sleep(3)
sys.exit(1 if fail else 0)
