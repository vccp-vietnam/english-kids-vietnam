"""Vẽ thử tranh trang chủ bằng FLUX.2 dev (Cloudflare). Chỉ để chọn mẫu, chưa đưa vào app."""
import base64, io, json, os, time, requests
from PIL import Image

U = f"https://api.cloudflare.com/client/v4/accounts/{os.environ['CLOUDFLARE_ACCOUNT_ID'].strip()}/ai/run/@cf/black-forest-labs/flux-2-dev"
H = {'Authorization': 'Bearer ' + os.environ['CLOUDFLARE_API_TOKEN'].strip()}
P = json.load(open('art.json'))
os.makedirs('out', exist_ok=True)
for p in P['pics']:
    path = f"out/{p['id']}.webp"
    if os.path.exists(path):
        continue
    files = {'prompt': (None, P[p.get('style', 'style')] + ' ' + p['prompt']), 'width': (None, '768'), 'height': (None, '1344'), 'steps': (None, '25')}
    for n, r in enumerate(p.get('refs', [])):
        b = io.BytesIO()
        im = Image.open(f'refs/{r}.webp').convert('RGB')
        im.thumbnail((500, 500))
        im.save(b, 'PNG')
        files[f'input_image_{n}'] = (f'{r}.png', b.getvalue(), 'image/png')
    for _ in range(3):
        r = requests.post(U, headers=H, files=files, timeout=300)
        if r.ok:
            Image.open(io.BytesIO(base64.b64decode(r.json()['result']['image']))).convert('RGB').save(path, 'WEBP', quality=92)
            print('xong', p['id'], flush=True)
            break
        print('lỗi', p['id'], r.status_code, r.text[:300], flush=True)
        time.sleep(8)
