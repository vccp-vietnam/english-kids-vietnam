"""Sinh danh mục bài học gọn cho trang gia sư Thầy Mía (claude.ai): python3 tools/gen/ai_index.py > out.json"""
import json, glob, os, sys
out = []
def W(ws): return [[w.get('word') or w.get('en'), w.get('vi', '')] for w in ws][:14]
for area in ('preschool', 'english', 'math'):
    for f in sorted(glob.glob(f'content/{area}/*/lesson.json')):
        pid = os.path.basename(os.path.dirname(f))
        if pid.endswith('-demo'): continue
        d = json.load(open(f))
        g = d.get('grade') or 'k'
        ws = d.get('words') or []
        wf = os.path.join(os.path.dirname(f), 'words.json')
        if not ws and os.path.exists(wf): ws = json.load(open(wf))
        out.append({'id': pid, 'a': area[0], 'g': g, 't': d['title'], 'v': d.get('titleVi', ''), 'e': d.get('emoji', ''),
                    'w': W(ws), 'p': d.get('patterns', [])[:4]})
for f in sorted(glob.glob('content/library/*/story.json')):
    d = json.load(open(f))
    txt = ' '.join(l.get('en', '') for p in d.get('pages', []) for l in p.get('lines', []))[:700]
    out.append({'id': d['pack'], 'a': 's', 'g': d.get('level', 'k'), 't': d['title'], 'v': d.get('titleVi', ''), 'e': d.get('emoji', ''),
                'w': W(d.get('words', [])), 'p': [], 'x': txt, 'm': (d.get('moral') or {}).get('en', '')})
json.dump(out, sys.stdout, ensure_ascii=False, separators=(',', ':'))
