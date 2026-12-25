"""Vẽ sáu bạn lớp 3A8 bằng FLUX.2 klein 4B (Cloudflare), rồi dùng chính hình đó làm mẫu để vẽ cảnh: giữ nhân vật giống nhau."""
import base64, io, json, os, sys, time, requests
from PIL import Image
U = f"https://api.cloudflare.com/client/v4/accounts/{os.environ['CLOUDFLARE_ACCOUNT_ID'].strip()}/ai/run/@cf/black-forest-labs/flux-2-klein-4b"
H = {'Authorization': 'Bearer ' + os.environ['CLOUDFLARE_API_TOKEN'].strip()}
P = json.load(open('art.json')); os.makedirs('out/art', exist_ok=True)
for p in [dict(q, id=q['id'] + ('' if q.get('n', 1) == 1 else f'-{v}')) for q in P['pics'] for v in range(q.get('n', 1))]:
    path = f"out/art/{p['id']}.webp"
    if os.path.exists(path): continue
    if 'sheet' in p:  # ghép nhiều nhân vật vào một hình mẫu (mỗi lượt vẽ chỉ nhận tối đa 4 hình)
        W = Image.new('RGB', (340 * len(p['sheet']), 512), '#fbf5e6')
        for n, r in enumerate(p['sheet']): W.paste(Image.open(f'out/art/{r}.webp').convert('RGB').resize((512, 512)).crop((86, 0, 426, 512)), (340 * n, 0))
        W.save(path, 'WEBP', quality=92); continue
    files = {'prompt': (None, P['style'] + ' ' + p['prompt']), 'width': (None, str(p.get('w', 1024))), 'height': (None, str(p.get('h', 1024)))}
    for n, r in enumerate(p.get('refs', [])):
        b = io.BytesIO(); im = Image.open(f'out/art/{r}.webp').convert('RGB'); im.thumbnail((500, 500)); im.save(b, 'PNG')
        files[f"input_image_{n}"] = (f'{r}.png', b.getvalue(), 'image/png')
    for a in range(3):
        r = requests.post(U, headers=H, files=files, timeout=120)
        if r.ok:
            Image.open(io.BytesIO(base64.b64decode(r.json()['result']['image']))).convert('RGB').save(path, 'WEBP', quality=90); print('xong', p['id'], flush=True); break
        print('lỗi', p['id'], r.status_code, r.text[:300], flush=True); time.sleep(8)
