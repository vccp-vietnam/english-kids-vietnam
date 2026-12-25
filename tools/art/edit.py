"""Sửa một chi tiết trên tranh có sẵn bằng FLUX.2 klein 4B (Cloudflare): gửi tranh làm hình 0 kèm lời "Edit image 0…".
Dùng: python tools/art/edit.py tools/art/edit-scarf.json  (kết quả: art/edit-out/<id>-<n>.webp, 640×480)."""
import base64, io, json, os, sys, time, requests
from PIL import Image
cfg = json.load(open(sys.argv[1]))
U = f"https://api.cloudflare.com/client/v4/accounts/{os.environ['CLOUDFLARE_ACCOUNT_ID'].strip()}/ai/run/@cf/black-forest-labs/flux-2-klein-4b"
H = {'Authorization': 'Bearer ' + (os.environ.get('CLOUDFLARE_API_TOKEN') or '').strip()}
SHARD = os.environ.get('SHARD')
si, sn = (int(x) for x in SHARD.split('/')) if SHARD else (0, 1)
os.makedirs('art/edit-out', exist_ok=True)
jobs = [(it, v) for it in cfg['items'] for v in range(1, cfg.get('n', 3) + 1)]
for k, (it, v) in enumerate(jobs):
    if k % sn != si:
        continue
    path = f"art/edit-out/{it['id']}-{v}.webp"
    if os.path.exists(path):
        continue
    b = io.BytesIO(); im = Image.open(it['src']).convert('RGB'); im.thumbnail((500, 500)); im.save(b, 'PNG')
    files = {'prompt': (None, cfg['prompt']), 'width': (None, '1024'), 'height': (None, '768'), 'input_image_0': ('0.png', b.getvalue(), 'image/png')}
    for a in range(3):
        r = requests.post(U, headers=H, files=files, timeout=120)
        if r.ok:
            Image.open(io.BytesIO(base64.b64decode(r.json()['result']['image']))).convert('RGB').resize((640, 480)).save(path, 'WEBP', quality=82)
            print('xong', path, flush=True); break
        print('lỗi', path, r.status_code, r.text[:200], flush=True); time.sleep(8)
