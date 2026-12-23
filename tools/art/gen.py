"""Tranh Unit tiếng Anh lớp G (1–5): (1) `python3 tools/art/gen.py G cfg` sinh tools/art/pics-gG.json từ gG-prompts.json;
(2) `python3 tools/art/gen.py G patch` gắn tranh đã vẽ xong vào gG.txt (chỉ Unit có đủ tranh) rồi chạy lại bộ sinh bài."""
import glob, json, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
G = sys.argv[1]
SPEC = os.path.join(ROOT, f'tools/gen/english/g{G}.txt')
P = json.load(open(os.path.join(ROOT, f'tools/art/g{G}-prompts.json')))
STYLE = json.load(open(os.path.join(ROOT, 'tools/art/pics.json')))['style']

NOTEXT = ' Clean illustration with plain unmarked surfaces.'

def clean(t):
    t = re.sub(r'\b(?:with )?no (?:signs?|signboards?|labels?|posters?)\b[,.]?', '', t, flags=re.I)
    t = re.sub(r'\b(?:signs?|signboards?|(?:black|white|score)?boards?|posters?|menus?|labels?|calendars?|clocks?|banners?)\b', 'plain wall', t, flags=re.I)
    t = re.sub(r'\b(?:picture |story |school )?books?\b', 'toy box', t, flags=re.I)
    return re.sub(r'\s+', ' ', t).replace(' ,', ',').replace(' .', '.')

def pack_dir(n):
    return glob.glob(os.path.join(ROOT, f'content/english/g{G}-u{n}-*'))[0]

def names(u):
    return ([('T', 't.webp')] if 'T' in u else []) + [('D' + k, f'd{int(k):02d}.webp') for k in sorted(u['D'], key=int)]

if sys.argv[2] == 'cfg':
    pics = []
    for n in sorted(P, key=int):
        d = os.path.relpath(pack_dir(n), ROOT) + '/img'
        for key, f in names(P[n]):
            pics.append({'dir': d, 'file': f, 'prompt': clean(P[n]['T'] if key == 'T' else P[n]['D'][key[1:]]) + NOTEXT})
    json.dump({'dir': 'content/english', 'style': STYLE, 'pics': pics}, open(os.path.join(ROOT, f'tools/art/pics-g{G}.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(pics), 'tranh')
else:
    lines = open(SPEC, encoding='utf8').read().split('\n')
    unit = None; d_i = 0; done = []
    for n in sorted(P, key=int):
        ready = bool(names(P[n])) and all(os.path.exists(os.path.join(pack_dir(n), 'img', f)) for _, f in names(P[n]))
        if not ready:
            continue
        d_i = 0; cur = None
        for i, l in enumerate(lines):
            m = re.match(r'## (\d+) \|', l)
            if m:
                cur = int(m.group(1)); d_i = 0; continue
            if cur != int(n):
                continue
            if l.startswith('T: ') and 'T' in P[n]:
                lines[i] = re.sub(r' = [^=]*$', ' = img/t.webp', l)
            elif l.startswith('D: '):
                if str(d_i) in P[n]['D']:
                    lines[i] = re.sub(r' = [^=]*$', f' = img/d{d_i:02d}.webp', l)
                d_i += 1
        done.append(n)
    open(SPEC, 'w', encoding='utf8').write('\n'.join(lines))
    print(f'lớp {G}: đã gắn tranh cho Unit', done)
    subprocess.run([sys.executable, '-P', os.path.join(ROOT, 'tools/gen/english.py')], check=True, stdout=subprocess.DEVNULL)
