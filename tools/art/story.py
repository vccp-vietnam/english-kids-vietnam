"""Tranh minh họa Thư viện truyện: mỗi trang một tranh màu nước vẽ theo lời tiếng Anh của trang.
  python3 tools/art/story.py cfg [id1,id2,...]   → sinh tools/art/pics-x-story.json (tranh lưu content/library/<id>/img/sNN.webp)
  python3 tools/art/story.py apply                → gắn "img" vào trang của truyện có đủ tranh (chạy lại sau khi library.py sinh lại story.json)"""
import glob, json, os, re, sys, unicodedata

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

FACE = {'😔': 'sad', '🤔': 'thoughtful', '😀': 'happy', '😊': 'happy', '😢': 'crying', '😠': 'angry', '😮': 'surprised', '😴': 'sleepy'}

def words(art):
    """Emoji của trang → tên vật bằng tiếng Anh. Flux vẽ chữ giả khi lời nhắc là câu văn, nên chỉ nêu cảnh và vật."""
    out = []
    for ch in art:
        if ord(ch) < 0x2000 or ch in '\u200d\ufe0f':
            continue
        n = unicodedata.name(ch, '').lower()
        if n.startswith('modifier') or 'zero width' in n:
            continue
        n = re.sub(r'\b(face|with|and|person|emoji)\b', '', n).strip()
        if ch in FACE:
            n = FACE[ch]
        if n and n not in out:
            out.append(n)
    return ', '.join(out)

def prompt(pg, title='', custom=None):
    if custom:
        return 'Picture book scene: ' + custom + ', no speech bubbles.' + TAIL
    what = words(pg['art'])
    return f"Picture book scene in a {pg['scene']} setting with {what}, characters doing a simple friendly action, no speech bubbles." + TAIL

if sys.argv[1] == 'cfg':
    ids = sys.argv[2].split(',') if len(sys.argv) > 2 else None
    pics = []
    cp = {}
    for pf in [os.path.join(ROOT, 'tools/art/story-prompts.json')] + sorted(glob.glob(os.path.join(ROOT, 'tools/art/sp/*.json'))):
        cp.update(json.load(open(pf)))
    for d, f in stories(ids):
        s = json.load(open(f, encoding='utf8'))
        for i, pg in enumerate(s['pages']):
            pics.append({'dir': os.path.relpath(d, ROOT) + '/img', 'file': f'v{i:02d}.webp', 'prompt': prompt(pg, s['title'], (cp.get(s['id']) or [None] * 99)[i])})
    json.dump({'dir': 'content/library', 'style': STYLE, 'pics': pics}, open(os.path.join(ROOT, 'tools/art/pics-x-story.json'), 'w'), ensure_ascii=False, indent=1)
    print(len(pics), 'tranh truyện')
else:
    done = []
    for d, f in stories():
        s = json.load(open(f, encoding='utf8'))
        files = [f'v{i:02d}.webp' for i in range(len(s['pages']))]
        if not all(os.path.exists(os.path.join(d, 'img', n)) for n in files):
            continue
        for pg, n in zip(s['pages'], files):
            pg['img'] = 'img/' + n
        with open(f, 'w', encoding='utf8') as fh:
            json.dump(s, fh, ensure_ascii=False, indent=1)
        done.append(os.path.basename(d))
    print('đã gắn tranh cho', len(done), 'truyện')
