"""Vẽ tranh minh họa bằng Gemini (lượt miễn phí, cần GEMINI_API_KEY). Chạy trên GitHub Actions vì máy Claude bị chặn mạng.
Dùng: python tools/art/pics.py [tools/art/pics.json] [--force p03.webp,p05.webp]  (bỏ qua tranh đã có)."""
import base64, io, json, os, sys, time, urllib.request
from PIL import Image

cfg = json.load(open(sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'tools/art/pics.json'))
force = set(sys.argv[sys.argv.index('--force') + 1].split(',')) if '--force' in sys.argv else set()
os.makedirs(cfg['dir'], exist_ok=True)
KEY = (os.environ.get('GEMINI_API_KEY') or sys.exit('Chưa có khóa GEMINI_API_KEY trong GitHub Secrets')).strip().strip('"\'')
BASE = 'https://generativelanguage.googleapis.com/v1beta/'
H = {'Content-Type': 'application/json', 'x-goog-api-key': KEY}
# Thử lần lượt các mô hình vẽ; mô hình nào hết hạn mức miễn phí (429) hoặc không có (404) thì bỏ qua, nhớ để khỏi thử lại.
MODELS = [m for m in os.environ.get('GEMINI_IMAGE_MODEL', 'gemini-2.5-flash-image,gemini-2.0-flash-preview-image-generation,gemini-2.0-flash-exp-image-generation,imagen-4.0-fast-generate-001,imagen-4.0-generate-001').split(',') if m]
dead = set()

def call(model, prompt, seed):
    if model.startswith('imagen'):
        body = {'instances': [{'prompt': prompt}], 'parameters': {'sampleCount': 1, 'aspectRatio': '4:3'}}
        r = json.load(urllib.request.urlopen(urllib.request.Request(f'{BASE}models/{model}:predict', json.dumps(body).encode(), H), timeout=120))
        return base64.b64decode(r['predictions'][0]['bytesBase64Encoded'])
    body = {'contents': [{'parts': [{'text': 'Draw a picture. ' + prompt}]}], 'generationConfig': {'responseModalities': ['TEXT', 'IMAGE']}}
    r = json.load(urllib.request.urlopen(urllib.request.Request(f'{BASE}models/{model}:generateContent', json.dumps(body).encode(), H), timeout=120))
    for part in r['candidates'][0]['content']['parts']:
        d = part.get('inlineData') or part.get('inline_data')
        if d:
            return base64.b64decode(d['data'])
    raise RuntimeError('không có ảnh: ' + json.dumps(r)[:300])

def fetch(prompt, seed):
    last = None
    for model in MODELS:
        if model in dead:
            continue
        try:
            data = call(model, prompt, seed)
            Image.open(io.BytesIO(data)).verify()
            print('  mô hình', model, flush=True)
            return data
        except Exception as e:
            last = f'{model}: {e} ' + (e.read().decode()[:200].replace("\n", " ") if hasattr(e, 'read') else '')
            print('  lỗi', last, flush=True)
            if 'API_KEY_INVALID' in last:
                sys.exit('Khóa GEMINI_API_KEY sai, dừng')
            if getattr(e, 'code', 0) in (404, 429, 403):
                dead.add(model)
    try:
        names = [m['name'] for m in json.load(urllib.request.urlopen(urllib.request.Request(BASE + 'models?pageSize=200', headers=H), timeout=60))['models'] if 'image' in m['name'] or 'imagen' in m['name']]
        print('Mô hình vẽ có trong tài khoản:', names, flush=True)
    except Exception as e:
        print('Không liệt kê được mô hình:', e)
    sys.exit('Không mô hình nào vẽ được: ' + str(last))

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
