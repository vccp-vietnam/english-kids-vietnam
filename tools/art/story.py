"""Tranh minh họa Thư viện truyện: mỗi trang một tranh màu nước vẽ theo lời tiếng Anh của trang.
  python3 tools/art/story.py cfg [id1,id2,...]   → sinh tools/art/pics-x-story.json (tranh lưu content/library/<id>/img/sNN.webp)
  python3 tools/art/story.py apply                → gắn "img" vào trang của truyện có đủ tranh (chạy lại sau khi library.py sinh lại story.json)"""
import glob, json, os, re, sys

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
LIB = os.path.join(ROOT, 'content/library')
STYLE = "Children's picture book illustration, soft watercolor and ink, warm sunny light, gentle pastel colors, cute friendly style, no text, no letters, landscape 4:3."
TAIL = ' Clean illustration with plain unmarked surfaces.'

def stories(ids=None):
    for f in sorted(glob.glob(os.path.join(LIB, '*/story.json'))):
        d = os.path.dirname(f)
        if ids and os.path.basename(d) not in ids:
            continue
        yield d, f

def prompt(pg):
    # Flux vẽ chữ giả khi lời có thoại hoặc dấu than: chỉ lấy lời người kể, bỏ thoại, dấu than và từ gợi chữ.
    ls = [l for l in pg['lines'] if l.get('who') == 'narrator'] or pg['lines']
    en = ' '.join(l['en'] for l in ls)
    en = re.sub(r'["“”][^"“”]*["“”]', '', en).replace('!', '.').replace('?', '.')
    en = re.sub(r'\b(sign|board|clock|book|letter|word|name|label|note|menu|calendar|map|poster)s?\b', 'thing', en, flags=re.I)
    return 'Children illustration of this scene, characters only, no speech bubbles: ' + en[:380] + TAIL

if sys.argv[1] == 'cfg':
    ids = sys.argv[2].split(',') if len(sys.argv) > 2 else None
    pics = []
    for d, f in stories(ids):
        s = json.load(open(f, encoding='utf8'))
        for i, pg in enumerate(s['pages']):
            pics.append({'dir': os.path.relpath(d, ROOT) + '/img', 'file': f't{i:02d}.webp', 'prompt': prompt(pg)})
    json.dump({'dir': 'content/library', 'style': STYLE, 'pics': pics}, open(os.path.join(ROOT, 'tools/art/pics-x-story.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(pics), 'tranh truyện')
else:
    done = []
    for d, f in stories():
        s = json.load(open(f, encoding='utf8'))
        files = [f't{i:02d}.webp' for i in range(len(s['pages']))]
        if not all(os.path.exists(os.path.join(d, 'img', n)) for n in files):
            continue
        for pg, n in zip(s['pages'], files):
            pg['img'] = 'img/' + n
        with open(f, 'w', encoding='utf8') as fh:
            json.dump(s, fh, ensure_ascii=False, indent=1)
        done.append(os.path.basename(d))
    print('đã gắn tranh cho', len(done), 'truyện')
