"""Thay hình emoji một vật (🐱, 🍎…) bằng tranh màu nước tách nền.
  python3 tools/art/emoji.py cfg 'content/preschool/k-animals'   → sinh tools/art/pics-x-emoji.json (tranh lưu ở art/emoji/)
  python3 tools/art/emoji.py apply 'content/preschool/*'          → thay trong lesson/words/listening của các gói, chép tranh vào img/ của gói
Chạy lại `apply` sau mỗi lần bộ sinh bài viết lại lesson.json (bộ sinh vẫn xuất emoji)."""
import glob, json, os, re, shutil, sys, unicodedata

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
ART = os.path.join(ROOT, 'art/emoji')
FILES = ('lesson.json', 'words.json', 'listening.json')
VAL = re.compile(r'"(?:img|thing)": "([^"\\]{1,16})"')

def single(v):
    return len([c for c in v if c not in '\ufe0f\u200d']) == 1 and any(ord(c) > 0x2000 for c in v)

def hexname(v):
    return 'e-' + '-'.join(f'{ord(c):x}' for c in v if c != '\ufe0f') + '.webp'

def packs(pattern):
    return [d for d in sorted(glob.glob(os.path.join(ROOT, pattern))) if os.path.isdir(d)]

def packs_multi(patterns):
    return [d for p in patterns.split(',') for d in packs(p.strip())]

if sys.argv[1] == 'cfg':
    names, seen = {}, []
    for d in packs_multi(sys.argv[2]):
        for fn in FILES:
            f = os.path.join(d, fn)
            if not os.path.exists(f):
                continue
            s = open(f, encoding='utf8').read()
            for m in re.finditer(r'\{[^{}]*\}', s):
                o = m.group(0)
                mv = VAL.search(o)
                mw = re.search(r'"word": "([^"]+)"', o)
                if mv and single(mv.group(1)):
                    e = mv.group(1)
                    if e not in seen:
                        seen.append(e)
                    if mw and e not in names:
                        names[e] = mw.group(1)
    SKIP = re.compile(r'sign|mark|arrow|button|symbol|square|circle|keycap|flag|digit|plus|minus|multiplication|division|heavy|exclamation|question|triangle|diamond|tick|cross|speaker|speech|bullseye', re.I)
    pics = []
    for e in seen:
        if SKIP.search(unicodedata.name(e[0], '')):
            continue
        nm = names.get(e) or unicodedata.name(e[0], 'object').lower()
        pics.append({'dir': 'art/emoji', 'file': hexname(e), 'prompt': f'A single cute {nm}, whole object centered, simple friendly children\'s book style, on a plain pure white background, no shadow, nothing else in the picture.'})
    style = "Children's picture book illustration, soft watercolor and ink, gentle pastel colors, warm sunny light."
    json.dump({'dir': 'art/emoji', 'style': style, 'crop43': False, 'cutout': True, 'pics': pics}, open(os.path.join(ROOT, 'tools/art/pics-x-emoji.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(pics), 'hình vật')
else:
    rej = set(l.strip() for l in open(os.path.join(ROOT, 'tools/art/emoji-reject.txt'), encoding='utf8') if l.strip() and not l.startswith('#'))
    have = {}
    for f in glob.glob(os.path.join(ART, 'e-*.webp')):
        if os.path.basename(f) not in rej:  # hình bị soát loại thì giữ emoji
            have[os.path.basename(f)] = f
    changed = 0
    for d in packs_multi(sys.argv[2]):
        used = set()
        for fn in FILES:
            f = os.path.join(d, fn)
            if not os.path.exists(f):
                continue
            s = open(f, encoding='utf8').read()
            def sub(m):
                e = m.group(1)
                if single(e) and hexname(e) in have:
                    used.add(hexname(e))
                    return m.group(0).replace('"' + e + '"', '"img/' + hexname(e) + '"')
                return m.group(0)
            t = VAL.sub(sub, s)
            if t != s:
                open(f, 'w', encoding='utf8').write(t); changed += 1
        if used:
            os.makedirs(os.path.join(d, 'img'), exist_ok=True)
            for n in used:
                shutil.copy(have[n], os.path.join(d, 'img', n))
    print('đã sửa', changed, 'file')
