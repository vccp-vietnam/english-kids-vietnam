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
MODELS = ['@cf/black-forest-labs/flux-1-schnell']
dead = set()

class QuotaOut(Exception):
    pass

def call(model, prompt, seed):
    body = {'prompt': prompt[:2000], 'steps': 4}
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
                if getattr(e, 'code', 0) == 429 or 'neurons' in last.lower() or '4006' in last:
                    raise QuotaOut(last)
                if getattr(e, 'code', 0) in (401, 403, 404, 410):
                    dead.add(model)
                    break
                time.sleep(10)
    raise RuntimeError('Không mô hình nào vẽ được: ' + str(last))

def to_43(img):
    w, h = img.size
    nh = round(w * 3 / 4)
    if nh < h:
        top = (h - nh) // 2
        img = img.crop((0, top, w, top + nh))
    return img.resize((1024, 768))

REDO = 'tools/art/redo.txt'
redo = set(open(REDO).read().split()) if os.path.exists(REDO) else set()
SHARD = os.environ.get('SHARD')
si, sn = (int(x) for x in SHARD.split('/')) if SHARD else (0, 1)
fail = 0
made = 0
LIMIT = int(os.environ.get('PICS_MAX', '100000'))
for n, p in enumerate(cfg['pics']):
    if n % sn != si:
        continue
    path = os.path.join(p.get('dir', cfg['dir']), p['file'])
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if os.path.exists(path) and p['file'] not in force and path not in redo:
        continue
    seed = p.get('seed', 1000 + n * 7) + (int(time.time()) % 1000 if p['file'] in force else 0)
    if made >= LIMIT:
        print('Đủ số tranh cho một lượt, dừng')
        break
    print('Vẽ', p['file'], flush=True)
    try:
        img = Image.open(io.BytesIO(fetch(p.get('style', cfg['style']) + ' ' + p['prompt'], seed))).convert('RGB')
        if cfg.get('cutout'):
            from rembg import remove
            img = remove(img.resize((512, 512)))
            img = img.crop(img.getbbox() or (0, 0, 512, 512))
            img.thumbnail((384, 384))
            img.save(path, 'WEBP', quality=85)
        else:
            (to_43(img) if cfg.get('crop43', True) else img).save(path, 'WEBP', quality=82)
        made += 1
        redo.discard(path)
    except QuotaOut as e:
        print('HẾT HẠN MỨC MIỄN PHÍ HÔM NAY, dừng, mai vẽ tiếp:', e)
        break
    except Exception as e:
        fail += 1
        print('KHÔNG VẼ ĐƯỢC', path, '|', p['prompt'], '|', str(e)[:200])
    time.sleep(3)
if os.path.exists(REDO) and not SHARD:
    open(REDO, 'w').write('\n'.join(sorted(redo)) + ('\n' if redo else ''))
sys.exit(1 if fail else 0)
