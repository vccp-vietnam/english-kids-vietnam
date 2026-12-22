#!/usr/bin/env python3
"""Thầy Mía 2.0: dịch file soạn tay tools/gen/tutor/<unit>.txt → content/tutor/<unit>/{tutor,pack}.json, báo lỗi cấu trúc.
Chạy: python3 tools/gen/tutor_unit.py g5-u5 [g5-u6 …] (bỏ trống = mọi Unit). Cách viết: xem tools/gen/tutor/g5-u5.txt."""
import glob, json, os, re, sys

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
KEYS = 'id say vi emoji cat kw c cVi q qVi yes yesVi no noVi what whatVi'.split()
VI = re.compile('[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]', re.I)
COMMON = json.load(open(os.path.join(ROOT, 'content/tutor/g5-u4/tutor.json')))['faq'][:5] + [
    {'q': ['when is your birthday'], 'a': 'My birthday is the first day we talk. Today is a good day!|Sinh nhật thầy là ngày đầu tiên mình nói chuyện. Hôm nay cũng là ngày vui!'},
    {'q': ['can you see me', 'do you see me'], 'a': 'No, I cannot see you. I only hear your words.|Không, thầy không nhìn thấy em. Thầy chỉ nghe lời em nói.'},
    {'q': ['where are you', 'where do you live'], 'a': 'I live inside this app. It is a small home!|Thầy sống trong app này. Ngôi nhà nhỏ xíu!'},
    {'q': ['what do you like', 'what do you like doing'], 'a': 'I like good questions, like yours!|Thầy thích những câu hỏi hay, như câu của em!'}]


def build(unit):
    errs = []
    def err(m): errs.append(f'{unit}: {m}')
    def line(s):
        p = [x.strip() for x in s.split('|')]
        if len(p) != 2 or not all(p): err(f'cần "tiếng Anh|tiếng Việt": {s}'); p = (p + ['?', '?'])[:2]
        if VI.search(p[0]): err(f'tiếng Việt lẫn vào phần tiếng Anh: {p[0]}')
        return {'en': p[0], 'vi': p[1]}
    head, sec, cur = {}, {}, None
    for raw in open(os.path.join(ROOT, f'tools/gen/tutor/{unit}.txt'), encoding='utf8'):
        l = raw.rstrip('\n')
        if not l.strip() or l.startswith('#'): continue
        if re.fullmatch(r'\[\w+\]', l): cur = sec.setdefault(l[1:-1], []); continue
        if cur is None: k, v = l.split(':', 1); head[k.strip()] = v.strip()
        else: cur.append(l)
    lid = os.path.basename(glob.glob(os.path.join(ROOT, f'content/english/{unit}-*'))[0])
    lesson = json.load(open(os.path.join(ROOT, f'content/english/{lid}/lesson.json')))

    acts = []
    for l in sec['words']:
        f = [x.strip() for x in l.split('|')]
        if len(f) != 16: err(f'từ cần 16 cột, đang có {len(f)}: {l[:60]}'); continue
        a = dict(zip(KEYS, f)); a['kw'] = [k.strip() for k in a['kw'].split(';') if k.strip()]
        for k in ('q', 'yes', 'no'):
            if not a[k]: a.pop(k); a.pop(k + 'Vi')
        if 'q' in a and not ('yes' in a and 'no' in a): err(f'{a["id"]}: có câu hỏi thì phải có đáp yes và no')
        for k in ('say', 'vi', 'emoji', 'cat', 'c', 'cVi', 'what', 'whatVi'):
            if not a[k]: err(f'{a["id"]}: thiếu {k}')
        acts.append(a)
    ids = [a['id'] for a in acts]
    if len(set(ids)) != len(ids): err('trùng id từ')
    if {'friends', 'pets', 'housework'} & set(ids): err('không dùng id friends/pets/housework')

    beats = []
    for l in sec['beats']:
        if l.startswith('@'):
            b = {'id': l[1:].split()[0], 'q': []}
            if ' sub' in l: b['sub'] = True
            if ' past' in l: b['past'] = True
            beats.append(b); continue
        b = beats[-1]
        if l.startswith('- '):
            f = [x.strip() for x in l[2:].split('|')]
            if len(f) not in (6, 7): err(f'{b["id"]}: hướng trả lời cần 6–7 cột: {l}'); continue
            o = {**line(f'{f[0]}|{f[1]}'), 'emoji': f[2], 'kw': [k.strip() for k in f[3].split(';') if k.strip()], 'r': line(f'{f[4]}|{f[5]}')}
            if len(f) == 7 and f[6]: o['next'] = f[6]
            b.setdefault('opts', []).append(o); continue
        k, v = [x.strip() for x in l.split(':', 1)]
        if k == 'q': b['q'].append(line(v))
        elif k in ('you', 'any'): b[k] = line(v)
        elif k == 'open': b[k] = [x.strip().lower() for x in v.split(';') if x.strip()]
        elif k in ('hint', 'cat', 'say'): b[k] = v
        else: err(f'dòng lạ: {l}')
    by = {b['id']: b for b in beats}
    called = set()
    for b in beats:
        if not b['q'] or 'any' not in b: err(f'{b["id"]}: thiếu q hoặc any')
        if ('cat' in b) == ('opts' in b): err(f'{b["id"]}: phải có đúng một trong hai: cat hoặc các hướng "- "')
        if 'cat' in b and ('{a}' not in b.get('say', '') or sum(a['cat'] == b['cat'] for a in acts) < 3): err(f'{b["id"]}: thiếu say có {{a}} hoặc nhóm dưới 3 từ')
        for o in b.get('opts', []):
            if 'next' in o:
                called.add(o['next'])
                if not by.get(o['next'], {}).get('sub'): err(f'{b["id"]}: next "{o["next"]}" phải là câu có chữ sub')
    main = [b for b in beats if not b.get('sub')]
    if not 7 <= len(main) <= 10: err(f'cần 7–10 câu hỏi chính, đang có {len(main)}')
    for b in beats:
        if b.get('sub') and b['id'] not in called: err(f'{b["id"]}: câu sub không ai gọi')

    faq, askme = list(COMMON), []
    for l in sec['faq']:
        f = [x.strip() for x in l.split('|')]
        if len(f) not in (3, 4): err(f'faq cần 3–4 cột: {l}'); continue
        faq.append({'q': [re.sub(r"[^a-z0-9 ]", '', q.strip().lower()) for q in f[0].split(';')], 'a': f'{f[1]}|{f[2]}'}); line(f'{f[1]}|{f[2]}')
        if len(f) == 4 and f[3]: askme.append(f[3])
    if len(askme) < 3: err('cần ít nhất 3 câu gợi ý hỏi thầy (cột 4 của faq)')

    riddles = []
    for l in sec['riddles']:
        f = l.split('|')
        if len(f) != 4 or any(x.count('=') != 1 for x in f[1:]): err(f'câu đố cần id|gợi ý=nghĩa|gợi ý=nghĩa|gợi ý=nghĩa: {l}'); continue
        if f[0] not in ids: err(f'câu đố: không có từ {f[0]}'); continue
        say = next(a['say'] for a in acts if a['id'] == f[0]).lower()
        for x in f[1:]:
            if re.search(rf'\b{re.escape(re.sub("^(a|an|the) ", "", say))}\b', x.lower()): err(f'câu đố {f[0]}: gợi ý lộ đáp án')
        riddles.append({'a': f[0], 'clues': [line(x.replace('=', '|')) for x in f[1:]]})
    if len(riddles) < 10 or len({r['a'] for r in riddles}) != len(riddles): err(f'cần từ 10 câu đố, đáp án không trùng ({len(riddles)})')

    st = sec['story']; t = line(st[0]); pages, order = {}, []
    for l in st[1:]:
        if l.startswith('@'):
            pid, img = l[1:].split(None, 1); p = pages[pid] = {'img': img.strip(), 'lines': []}; order.append(pid)
        elif l.startswith('? '): p['q'] = line(l[2:]); p['opts'] = []
        elif l.startswith('> '):
            f = [x.strip() for x in l[2:].split('|')]
            if len(f) != 5: err(f'lựa chọn truyện cần 5 cột: {l}'); continue
            p['opts'].append({**line(f'{f[0]}|{f[1]}'), 'emoji': f[2], 'kw': [k.strip() for k in f[3].split(';')], 'to': f[4]})
        elif l.startswith('! '): p['end'] = line(l[2:])
        else: p['lines'].append(line(l))
    seen, go = set(), [order[0]]
    while go:
        x = go.pop()
        if x in seen: continue
        if x not in pages: err(f'truyện: không có trang {x}'); continue
        seen.add(x); go += [o['to'] for o in pages[x].get('opts', [])]
    if seen != set(pages): err(f'truyện: trang không tới được {set(pages) - seen}')
    for i, p in pages.items():
        if ('end' in p) == ('opts' in p) or ('opts' in p and len(p['opts']) != 2) or not p['lines']: err(f'truyện trang {i}: cần lời, và 2 lựa chọn hoặc kết')
    if len(pages) < 9: err(f'truyện cần từ 9 trang ({len(pages)})')

    lines = lesson['steps'][0]['chant']['lines']; song = sec['song']
    if len(song) != len(lines): err(f'bài hát cần {len(lines)} dòng dịch')
    n = re.search(r'u(\d+)', unit)[1]; g = unit[1]
    d = {'id': unit, 'lesson': lid, 'title': lesson['title'], 'titleVi': lesson['titleVi'], 'topic': head['topic'].split('|')[0].strip(), 'topicVi': head['topic'].split('|')[1].strip(),
         'unitActs': ids, 'acts': acts, 'cats': {}, 'beats': beats, 'askme': askme, 'faq': faq,
         'riddleText': {'ask': line(head['riddle']), 'chip': head['chip'], 'hint': head['chip'].replace('{a}', '___')},
         'riddles': riddles, 'song': {'mp3': 'audio/chant.mp3', 'lines': [{'en': a, 'vi': b} for a, b in zip(lines, song)]},
         'story': {'title': t['en'], 'titleVi': t['vi'], 'start': order[0], 'pages': pages}}
    if '{a}' not in head['chip']: err('chip phải có {a}')
    d['noFix'] = ['once'] + [x.strip() for x in head.get('nofix', '').split(',') if x.strip()]
    if sec.get('fix'):
        d['fix'] = [dict(zip(('key', 're', 'to', 'tip'), [x.strip() for x in l.split(' ~ ')])) for l in sec['fix']]
    if errs: return errs
    out = os.path.join(ROOT, f'content/tutor/{unit}'); os.makedirs(out, exist_ok=True)
    w = lambda f, o: open(os.path.join(out, f), 'w', encoding='utf8').write(json.dumps(o, ensure_ascii=False, indent=1) + '\n')
    w('tutor.json', d)
    w('pack.json', {'id': f'tutor-{unit}', 'strand': 'B', 'level': unit[:2], 'title': f'Mr. Mia · Unit {n} · {lesson["title"]}', 'titleVi': f'Thầy Mía · Lớp {g} Unit {n} · {lesson["titleVi"]}',
                    'version': '0.1.0', 'sources': ['vk-self-001'], 'note': 'Hội thoại rẽ nhánh, đố vui, truyện chọn nhánh và hát theo cho Thầy Mía 2.0 (chạy trong máy). Tự soạn.'})
    print(f'{unit}: {len(acts)} từ, {len(beats)} câu hỏi, {len(riddles)} câu đố, {len(pages)} trang truyện')
    return []


units = sys.argv[1:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(ROOT, 'tools/gen/tutor/g*.txt')))
bad = [e for u in units for e in build(u)]
if not bad:
    import tutor_voice; tutor_voice.main()
print('\n'.join(bad)); sys.exit(bool(bad))
