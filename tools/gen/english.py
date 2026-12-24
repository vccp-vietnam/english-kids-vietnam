"""
Sinh bài Unit tiếng Anh (Mảng B, kiểu Lesson7) từ file đặc tả gọn tools/gen/english/gN.txt.
Chạy: python3 tools/gen/english.py  → ghi content/english/<pack>/{pack,lesson}.json + app/modules/m10-unit/units.gen.ts
Lời, hội thoại, chant, bài tập đều tự soạn (không chép sách); chỉ bám tên Unit và từ vựng cơ bản.

Định dạng một Unit (mỗi dòng một khóa):
  ## n | Title | Tên tiếng Việt | emoji | slug        (slug "-" = Unit chưa làm; "keep:<pack>" = giữ gói cũ)
  W: word=nghĩa=emoji; ...          từ vựng (6–8 từ)
  P: mẫu câu 1 | mẫu câu 2
  C: dòng chant / dòng chant / ...
  D: pu|sam: câu = nghĩa [= hình]    hội thoại (nhiều dòng D, hình minh họa tùy chọn)
  T: câu dẫn tình huống = nghĩa = hình   (tùy chọn) mở đầu hội thoại
  K: id=Name=Tên Việt=emoji; ...         (tùy chọn) nhóm từ; W có trường thứ 4 = id nhóm → sơ đồ tư duy theo nhóm
  CI: hình dòng 1 / hình dòng 2 / ...    (tùy chọn) hình cho từng dòng chant
  MP: lời đề | nghĩa | emoji người nói | emoji giỏ   (tùy chọn) khung cảnh trò Đi chợ, vd "Pack your bag! | Soạn cặp nào! | 👩‍🏫 | 🎒"
  M: hàng trên quầy (phẩy) | câu đơn = món+món ; câu đơn = món   (nhiều dòng M = nhiều quầy; mỗi món phải là một từ trong W)
  Q: lời đề | ngăn 1 / ngăn 2 | hình:ngăn, ...   (chỉ bài có T) trò chơi phân loại
  O: câu xếp 1 | câu xếp 2          (tùy chọn; lớp 1–2 nên dùng L thay vì O/F vì trẻ chưa đọc)
  L: câu nghe | hình đúng | hình sai / hình sai                   (nghe câu chọn hình, nhiều dòng L)
  F: hình | câu có ___ | lựa chọn / lựa chọn | số thứ tự đáp án   (nhiều dòng F)
  H: tên bước | ghi chú cho bố mẹ | nhóm:từ:emoji, ...            (phát âm, 2 nhóm âm)
  S: pu|sam: câu = lời nhắc tiếng Việt = hình                      (nói, nhiều dòng S)
  G: câu hỏi | hình | lựa chọn / lựa chọn | đáp án                (trò chơi, nhiều dòng G)
  R: gợi ý ôn ở nhà cho bố mẹ
"""
import json, os, random, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SPEC = os.path.join(os.path.dirname(__file__), 'english')
GRADES = ['g1', 'g2', 'g3', 'g4', 'g5']
# Tên nước: hỏi "Find Japan!", không có "the"
NO_THE = {'Viet Nam', 'Japan', 'Thailand', 'China', 'Korea', 'America', 'Australia', 'Canada', 'France', 'Italy'}
# Chỗ đặt vật trong từng cảnh Tìm hình (khung 360×430), khớp với hình nền ở app/modules/m06-games/find.tsx
_SHELVES = [(60, 82), (180, 82), (300, 82), (60, 192), (180, 192), (300, 192), (60, 310), (180, 310), (300, 310), (180, 390)]
FIND_SLOTS = {
    'room': _SHELVES, 'shop': _SHELVES,
    'park': [(70, 62), (280, 66), (60, 172), (180, 160), (300, 172), (70, 268), (190, 272), (305, 268), (110, 375), (255, 375)],
    'lake': [(70, 60), (280, 68), (60, 170), (180, 160), (300, 170), (75, 282), (195, 300), (300, 278), (100, 390), (260, 390)],
    'street': [(300, 55), (60, 168), (180, 164), (300, 168), (75, 272), (200, 272), (312, 282), (60, 380), (180, 384), (300, 380)],
}
# Chant/bài thơ: mỗi dòng đọc riêng, nghỉ giữa các dòng cho bé kịp đọc theo; lớp nhỏ chậm hơn.
CHANT_SPEED = {'k': 0.72, 'g1': 0.72, 'g2': 0.75, 'g3': 0.78, 'g4': 0.8, 'g5': 0.8}
CHANT_PAUSE = {'k': 0.8, 'g1': 0.8, 'g2': 0.75, 'g3': 0.7, 'g4': 0.6, 'g5': 0.6}

# Âm phonics (ký hiệu IPA ở dòng H) → cách máy đọc âm đó (ký hiệu Kokoro/misaki). Ký hiệu IPA trên màn hình theo giọng Anh-Mỹ cho khớp tiếng (ɑ, oʊ, i, u, ɝ).
# Phụ âm bật (b, d, g...) thêm /ə/ rất ngắn để nghe được; âm kéo dài (m, s, f...) đọc kéo.
SOUND = {'b': 'bə', 'd': 'də', 'g': 'ɡə', 'p': 'pə', 't': 'tə', 'k': 'kə', 'dʒ': 'ʤə', 'tʃ': 'ʧə', 'h': 'hə',
         'w': 'wə', 'j': 'jə', 'r': 'ɹə', 'kw': 'kwə', 'ks': 'ks', 'm': 'mm', 'n': 'nn', 'l': 'll', 's': 'ss',
         'z': 'zz', 'f': 'ff', 'v': 'vv', 'ʃ': 'ʃʃ', 'æ': 'æ', 'ɛ': 'ɛ', 'ɪ': 'ɪ', 'ɑ': 'ɑ', 'ʌ': 'ʌ',
         'eɪ': 'A', 'aɪ': 'I', 'i': 'i', 'u': 'u'}


def unit_sound(h):
    """'Âm /b/ – chữ b | ...' → ('b', 'bə'); chỉ các bài một âm – một chữ."""
    m = re.match(r'Âm /([^/]+)/ – chữ (\w+)', h)
    return (m.group(2), SOUND[m.group(1)]) if m and m.group(1) in SOUND else None


def sound_line(line, snd):
    """Trong chant, chữ cái đứng riêng ('B, b, ball!') đọc thành ÂM, không đọc tên chữ cái."""
    if not snd:
        return line
    letters, ph = snd
    alt = re.escape(letters) + ('|' + re.escape(letters[0]) if len(letters) > 1 else '')
    return re.sub(r'\b(%s)\b(?=[,!.])' % alt, lambda m: f'[{m.group(1)}](/{ph}/)', line, flags=re.I)


def sound_key(snd):
    """Âm của Unit → tên file trong ngân hàng âm phonics (tools/phonics_cut.py); None = âm dài, máy đọc đúng tên chữ."""
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
    from phonics_unit import SOUND_MAP
    return SOUND_MAP.get((snd[0].lower(), snd[1])) if snd else None


def lead_sound(lines, snd):
    """Dòng chant mở đầu bằng chữ cái đứng riêng ('B, b, bag…'): bỏ phần chữ khỏi lời máy đọc, ghi (số dòng, số lần) để ghép âm sạch vào."""
    letters = snd[0]
    alt = re.escape(letters) + ('|' + re.escape(letters[0]) if len(letters) > 1 else '')
    out, idx = [], []
    for i, ln in enumerate(lines):
        m = re.match(r'^((?:(?:%s)\s*[,.!]\s*)+)' % alt, ln, re.I)
        if m:
            idx.append([i, len(re.findall(r'(?:%s)' % alt, m.group(1), re.I))])
            ln = ln[m.end():]
        out.append(ln)
    return out, idx


# Hai từ có hình cùng hợp với tiếng vừa nghe: không để chung một câu nghe chọn hình
CLASH = [{'goodbye', 'bye'}, {'driver', 'ambulance'}, {'gray hair', 'Grandpa'}, {'confetti', 'party'}, {'relaxing', 'easy'}, {'humid', 'puddle'}]

NOTE = ('Bám tên Unit và từ vựng cơ bản của Tiếng Anh {g} Global Success; lời, hội thoại, chant, bài tập tự soạn '
        '(không chép sách). Từ vựng, mẫu câu cần đối chiếu sách.')


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:36] or 'x'


def parse(path):
    units, cur = [], None
    for raw in open(path, encoding='utf-8'):
        line = raw.rstrip('\n')
        if not line.strip() or line.startswith('#!'):
            continue
        if line.startswith('## '):
            n, title, vi, emoji, sl = [x.strip() for x in line[3:].split('|')]
            cur = {'n': int(n), 'title': title, 'vi': vi, 'emoji': emoji, 'slug': sl, 'D': [], 'F': [], 'S': [], 'G': [], 'L': [], 'Q': [], 'M': [], 'RQ': [], 'LQ': [], 'SW': [], 'SO': [], 'GF': [], 'GO': []}
            units.append(cur)
            continue
        k, _, v = line.partition(':')
        k, v = k.strip(), v.strip()
        if k in ('D', 'F', 'S', 'G', 'L', 'Q', 'M', 'RQ', 'LQ', 'SW', 'SO', 'GF', 'GO'):
            cur[k].append(v)
        else:
            cur[k] = v
    return units


def open_speaking(u, say):
    """SO: câu hỏi | nghĩa | khung ___ | ý 1, ý 2, ... → bé tự trả lời (không đọc mẫu trước)."""
    acts = []
    for i, f in enumerate(u.get('SO', [])):
        ask, vi, frame, opts = [x.strip() for x in f.split('|')]
        opts = [x.strip() for x in opts.split(',')]
        full = [frame.replace('___', o) for o in opts]
        acts.append({'id': f'so-{i + 1}', 'type': 'speak', 'prompt': ask, 'promptVi': vi, 'say': full[0], 'accept': full[1:],
                     'frame': frame, 'bank': opts, 'audio': say(ask, speed=0.8, name=f'o{i + 1}')})
    return acts


def listening(u, say):
    """LD: tên bài | hình | w: câu = nghĩa | m: câu = nghĩa | ... (w giọng nữ, m giọng nam); LQ: như RQ."""
    if not u.get('LD'):
        return []
    title, img, *lines = [x.strip() for x in u['LD'].split('|')]
    S = []
    for i, s in enumerate(lines):
        who, _, rest = s.partition(':')
        en, _, vi = [x.strip() for x in rest.partition('=')]
        S.append({'text': en, 'vi': vi, 'audio': say(en, voice='sam' if who.strip() == 'w' else 'pu', speed=0.8, name=f'n{i + 1}')})
    acts = [{'id': 'ld-1', 'type': 'read', 'hidden': True, 'prompt': 'Listen to the talk.', 'promptVi': 'Nghe đoạn nói chuyện (có thể nghe nhiều lần), rồi trả lời câu hỏi.',
             'title': title, 'img': img, 'sentences': S}]
    for i, q in enumerate(u['LQ']):
        ask, ask_vi, ch, ans = [x.strip() for x in q.split('|')]
        acts.append({'id': f'lq-{i + 1}', 'type': 'choice', 'prompt': ask, 'promptVi': ask_vi, 'audio': say(ask, speed=0.8, name=f'lq{i + 1}'),
                     'again': [s['audio'] for s in S], 'choices': [{'text': c.strip()} for c in ch.split('/')], 'answer': int(ans)})
    return [{'kind': 'listening', 'icon': '🎧', 'title': 'Listening', 'vi': 'Nghe đoạn dài', 'activities': acts}]


def grammar(u, say):
    """GR: tên bài | hình | quy tắc (tiếng Việt) | câu = nghĩa | ...; GF: câu ___ | a / b / c | đáp án; GO: câu để xếp từ. Chỉ Unit có khai."""
    if not u.get('GR'):
        return []
    title, img, rule, *ex = [x.strip() for x in u['GR'].split('|')]
    S = []
    for i, s in enumerate(ex):
        en, _, vi = [x.strip() for x in s.partition('=')]
        S.append({'text': en, 'vi': vi, 'audio': say(en, speed=0.75, name=f'gr{i + 1}')})
    acts = [{'id': 'gr-1', 'type': 'read', 'promptVi': rule, 'title': title, 'img': img, 'sentences': S}]
    for i, f in enumerate(u['GF']):
        sent, ch, ans = [x.strip() for x in f.split('|')]
        acts.append({'id': f'gf-{i + 1}', 'type': 'fill', 'prompt': 'Choose the word.', 'promptVi': 'Chọn từ đúng.', 'sentence': sent,
                     'choices': [c.strip() for c in ch.split('/')], 'answer': int(ans)})
    for i, s in enumerate(u['GO']):
        acts.append({'id': f'go-{i + 1}', 'type': 'order', 'prompt': 'Put the words in order.', 'promptVi': 'Xếp từ thành câu.', 'words': s.split()})
    return [{'kind': 'grammar', 'icon': '🧩', 'title': 'Grammar', 'vi': 'Ngữ pháp', 'activities': acts}]


def reading_writing(u, say, words):
    """Bước Đọc hiểu (RD: tên bài | hình | câu = nghĩa | ...; RQ: câu hỏi | nghĩa câu hỏi | lựa chọn / ... | đáp án)
    và bước Viết (WL: từ ghép chữ; WT: từ nghe rồi gõ; WF: câu khung ___ > từ; ...). Unit không khai thì không có."""
    steps = []
    pic = {w['word']: w['img'] for w in words}
    mean = {w['word']: w['vi'] for w in words}
    if u.get('RD'):
        title, img, *sents = [x.strip() for x in u['RD'].split('|')]
        S = []
        for i, s in enumerate(sents):
            en, _, vi = [x.strip() for x in s.partition('=')]
            S.append({'text': en, 'vi': vi, 'audio': say(en, speed=0.75, name=f'r{i + 1}')})
        acts = [{'id': 'rd-1', 'type': 'read', 'prompt': 'Listen and read.', 'promptVi': 'Nghe và đọc. Chạm vào câu để nghe lại, xem nghĩa.', 'title': title, 'img': img, 'sentences': S}]
        acts += [{'id': f'ra-{i + 1}', 'type': 'speak', 'silent': True, 'prompt': 'Read aloud.', 'promptVi': 'Con tự đọc to câu này.', 'say': s['text'], 'audio': s['audio']} for i, s in enumerate(S)]
        text = ' '.join(s['text'] for s in S)
        for i, q in enumerate(u.get('RQ', [])):
            ask, ask_vi, ch, ans = [x.strip() for x in q.split('|')]
            acts.append({'id': f'rq-{i + 1}', 'type': 'choice', 'prompt': ask, 'promptVi': ask_vi, 'audio': say(ask, speed=0.8, name=f'q{i + 1}'), 'passage': text,
                         'choices': [{'text': c.strip()} for c in ch.split('/')], 'answer': int(ans)})
        steps.append({'kind': 'reading', 'icon': '📖', 'title': 'Reading', 'vi': 'Đọc hiểu', 'activities': acts})
    acts = []
    for mode, key in (('letters', 'WL'), ('type', 'WT')):
        for w in [x.strip() for x in u.get(key, '').split(',') if x.strip()]:
            acts.append({'id': f'w{mode[0]}-{slug(w)}', 'type': 'write', 'mode': mode, 'word': w, 'vi': mean[w], 'img': pic[w], 'audio': 'audio/w-' + slug(w) + '.mp3',
                         **({'prompt': 'Spell the word.', 'promptVi': 'Nghe rồi ghép chữ thành từ.'} if mode == 'letters'
                            else {'prompt': 'Listen and type.', 'promptVi': 'Nghe rồi gõ từ.'})})
    for i, f in enumerate([x.strip() for x in u.get('WF', '').split(';') if x.strip()]):
        frame, w = [x.strip() for x in f.split('>')]
        acts.append({'id': f'wf-{i + 1}', 'type': 'write', 'mode': 'type', 'word': w, 'vi': mean[w], 'img': pic[w], 'frame': frame,
                     'prompt': 'Look and write.', 'promptVi': 'Nhìn hình, viết từ còn thiếu.'})
    # SW: câu khung ___ | nghĩa | ý 1, ý 2, ... → bé tự viết câu của mình bằng một trong các ý
    for i, f in enumerate(u.get('SW', [])):
        frame, vi, opts = [x.strip() for x in f.split('|')]
        opts = [x.strip() for x in opts.split(',')]
        acts.append({'id': f'ws-{i + 1}', 'type': 'write', 'mode': 'type', 'word': opts[0], 'vi': vi, 'frame': frame, 'accept': opts,
                     'prompt': 'Write about you.', 'promptVi': 'Viết câu về chính con, chọn một ý bên dưới.'})
    if acts:
        steps.append({'kind': 'writing', 'icon': '✏️', 'title': 'Writing', 'vi': 'Tập viết', 'activities': acts})
    return steps


def find_game(u, pid, words, say):
    """FD: trò Tìm hình. "con@x,y,cỡ; ..." (cảnh vườn thú, đặt tay) hoặc "cảnh; từ từ ..." (7 từ trở lên, xếp vào chỗ sẵn của cảnh; từ ghép nối bằng _)."""
    by = {w['word']: w for w in words}
    fd = u['FD']
    if '@' in fd:
        scene, places = 'zoo', [(w, [int(v) for v in pos.split(',')]) for w, pos in (i.strip().split('@') for i in fd.split(';'))]
    else:
        scene, names = [x.strip() for x in fd.split(';', 1)]
        ws = names.split()
        if not 7 <= len(ws) <= len(FIND_SLOTS[scene]):
            raise SystemExit(f'{pid}: FD cảnh {scene} cần 7–{len(FIND_SLOTS[scene])} từ')
        places = [(w.replace('_', ' '), [x, y, 62]) for w, (x, y) in zip(ws, FIND_SLOTS[scene])]
    items = []
    for w, (x, y, size) in places:
        text = f'Find {w}!' if w in NO_THE else f'Find the {w}!'
        src = by[w]
        items.append({'word': w, 'img': src['img'], 'audio': src['audio'], 'x': x, 'y': y, 'size': size,
                      'ask': {'text': text, 'audio': say(text, name=slug(text))}})
    return {'id': 'find-1', 'type': 'find', 'scene': scene, 'rounds': 5, 'items': items}


def add_to_kept(pid, u):
    """Gói soạn tay (keep:): chỉ chèn thêm Nghe đoạn dài, Đọc hiểu, Tập viết, nói mở và từ bổ sung (W), giữ nguyên phần còn lại."""
    d = os.path.join(ROOT, 'content', 'english', pid)
    read = lambda f: json.load(open(os.path.join(d, f), encoding='utf-8'))
    lesson, pack = read('lesson.json'), read('pack.json')
    tts = [t for t in pack['tts'] if not re.match(r'audio/(([rqno]|lq)\d+|find-.*)\.mp3$', t['file'])]

    def say(text, voice='narrator', speed=0.85, name=None):
        f = 'audio/' + name + '.mp3'
        tts.append({'file': f, 'text': text, 'voice': voice, 'speed': speed})
        return f
    steps = [s for s in lesson['steps'] if s['kind'] not in ('listening', 'reading', 'writing')]
    extra = [[x.strip() for x in i.split('=')] for i in u.get('W', '').split(';') if i.strip()]
    if extra:  # từ bổ sung theo sách: thêm vào danh sách từ và một bài nối
        names = [e[0] for e in extra]
        lesson['words'] = [w for w in lesson['words'] if w['word'] not in names]
        first = lesson['words'][0]
        tts = [t for t in tts if t['file'] not in {'audio/w-' + slug(n) + '.mp3' for n in names}]
        new = [{'word': w, 'vi': vi, 'img': e, 'audio': say(w, speed=0.8, name='w-' + slug(w)), 'tags': ['sgk']} for w, vi, e, *_ in extra]
        lesson['words'] += new
        vocab = next(s for s in steps if s['kind'] == 'vocab')
        vocab['activities'] = [a for a in vocab['activities'] if a['id'] != 'ma-sgk1'] + [
            {'id': 'ma-sgk1', 'type': 'match', 'prompt': 'Match.', 'promptVi': 'Nối hình với từ.',
             'pairs': [{'left': {'img': w['img']}, 'right': w['word'], 'audio': w['audio']} for w in (new + [first])[:4]]}]
    speak = next(s for s in steps if s['kind'] == 'speak')
    speak['activities'] = [a for a in speak['activities'] if not a['id'].startswith('so-')] + open_speaking(u, say)
    at = next(i for i, s in enumerate(steps) if s['kind'] == 'game')
    steps[at:at] = listening(u, say) + reading_writing(u, say, lesson['words'])
    if u.get('FD'):
        game = next(s for s in steps if s['kind'] == 'game')
        game['activities'] = [find_game(u, pid, lesson['words'], say)] + [a for a in game['activities'] if a['id'] != 'find-1']
    lesson['steps'], pack['tts'] = steps, tts
    for f, x in (('pack.json', pack), ('lesson.json', lesson)):
        json.dump(x, open(os.path.join(d, f), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


def build(g, u):
    pid = f"{g}-u{u['n']}-{u['slug']}"
    rnd = random.Random(pid)
    tts = []

    def say(text, voice='narrator', speed=0.85, name=None, pause=None):
        f = 'audio/' + (name or slug(text)) + '.mp3'
        for t in tts:
            if t['file'] == f:
                if t['text'] != text:
                    raise SystemExit(f'{pid}: trùng tên audio {f}')
                return f
        tts.append({'file': f, 'text': text, 'voice': voice, 'speed': speed, **({'pause': pause} if pause else {})})
        return f

    W = []
    for item in u['W'].split(';'):
        parts = [x.strip() for x in item.split('=')]
        w, vi, e = parts[:3]
        W.append({'word': w, 'vi': vi, 'img': e, 'audio': say(w, speed=0.8, name='w-' + slug(w)), 'tags': [parts[3]] if len(parts) > 3 else []})
    GROUPS = []
    for item in u.get('K', '').split(';'):  # K: id=Name=Tên Việt=emoji; ... (nhóm từ theo chủ đề nhỏ)
        if item.strip():
            gid, gn, gvi, ge = [x.strip() for x in item.split('=')]
            GROUPS.append({'id': gid, 'name': gn, 'vi': gvi, 'img': ge, 'audio': say(gn, speed=0.8, name='k-' + slug(gn))})
    E = {w['word']: w['img'] for w in W}
    A = {w['word']: w['audio'] for w in W}
    BYWORD = {w['word']: w for w in W}

    def listen(i, w, pool):
        others = [x for x in pool if x != w]
        rnd.shuffle(others)
        others = [x for x in others if {x, w} not in CLASH]
        opts = others[:2] + [w]
        rnd.shuffle(opts)
        return {'id': f'li-{i}', 'type': 'listen', 'prompt': 'Listen and choose.', 'promptVi': 'Nghe và chọn hình đúng.',
                'audio': 'audio/w-' + slug(w) + '.mp3', 'choices': [{'img': E[o]} for o in opts], 'answer': opts.index(w)}

    names = [w['word'] for w in W]
    if GROUPS:  # nhiều từ theo nhóm: sơ đồ tư duy là phần giới thiệu, sau đó mỗi nhóm một bài nối + một bài nghe (không thẻ từ lặp lại)
        vocab = []
        for gi, gr in enumerate(GROUPS):
            gw = [w['word'] for w in W if gr['id'] in w['tags']]
            # Nhóm "sgk" (từ bổ sung theo sách): từ nào cũng phải được luyện, nên chia đủ các bài nối 4 cặp
            chunks = [gw[:4]]
            if gr['id'] in ('sgk', 'ext'):  # ext: từ mở rộng Movers/Flyers
                chunks = [gw[i:i + 4] for i in range(0, len(gw), 4)]
                if len(chunks) > 1 and len(chunks[-1]) < 2:
                    last = chunks.pop()
                    chunks[-1] += last
            for ci, ch in enumerate(chunks):
                if len(ch) > 1:
                    vocab.append({'id': f'ma-{gr["id"]}' + (str(ci + 1) if ci else ''), 'type': 'match', 'prompt': 'Match.', 'promptVi': 'Nối hình với từ.',
                                  'pairs': [{'left': {'img': E[w]}, 'right': w, 'audio': A[w]} for w in ch]})
        for gr in GROUPS:
            gw = [w['word'] for w in W if gr['id'] in w['tags']]
            vocab.append(listen(gr['id'], gw[4 + rnd.randrange(len(gw) - 4)] if len(gw) > 4 else gw[-1], names))
    else:
      vocab = [{'id': 'fc-' + slug(w['word']), 'type': 'flashcard', 'word': w['word'], 'vi': w['vi'], 'img': w['img'], 'audio': w['audio']} for w in W]
    if not GROUPS:
        vocab.append({'id': 'ma-1', 'type': 'match', 'prompt': 'Match.', 'promptVi': 'Nối hình với từ.',
                      'pairs': [{'left': {'img': E[w]}, 'right': w, 'audio': A[w]} for w in names[:4]]})
        if len(names) > 8:  # nhiều từ: thêm một bài nối và hai bài nghe
            vocab.append({'id': 'ma-1b', 'type': 'match', 'prompt': 'Match.', 'promptVi': 'Nối hình với từ.',
                          'pairs': [{'left': {'img': E[w]}, 'right': w, 'audio': A[w]} for w in names[4:8]]})
        if len(names) > 8:
            vocab += [listen(1, names[8], names), listen(2, names[len(names) - 1], names)]
        else:
            vocab += [listen(1, names[4 % len(names)], names), listen(2, names[5 % len(names)], names)]

    if not GROUPS:  # từ bổ sung theo sách (nhãn sgk): thêm bài nối để từ nào cũng được luyện
        more = [w['word'] for w in W if 'sgk' in w['tags']]
        if more:
            if len(more) % 4 == 1:  # bài nối cần ít nhất 2 cặp: lấy thêm một từ cũ cho đủ
                more.append(names[0])
            for ci in range(0, len(more), 4):
                vocab.append({'id': f'ma-sgk{ci // 4 + 1}', 'type': 'match', 'prompt': 'Match.', 'promptVi': 'Nối hình với từ.',
                              'pairs': [{'left': {'img': E[w]}, 'right': w, 'audio': A[w]} for w in more[ci:ci + 4]]})

    chant = [x.strip() for x in u['C'].split('/')]
    dialog = []
    for i, d in enumerate(u['D']):
        who, _, rest = d.partition(':')
        en, _, vi = rest.partition('=')
        vi, _, img = vi.partition('=')  # tùy chọn: = hình minh họa câu thoại
        who, en = who.strip(), en.strip()
        dialog.append({'who': who, 'text': en, 'vi': vi.strip(), **({'img': img.strip()} if img.strip() else {}), 'audio': say(en, voice=who, name=f'd{i + 1}')})
    scene = None
    if u.get('T'):  # T: câu dẫn tình huống = nghĩa = hình
        t_en, t_vi, t_img = [x.strip() for x in u['T'].split('=')]
        scene = {'text': t_en, 'vi': t_vi, 'img': t_img, 'audio': say(t_en, voice='narrator', speed=0.8, name='scene')}
    talk = []
    for i, l in enumerate(u['L']):
        sent, right, wrong = [x.strip() for x in l.split('|')]
        opts = [right] + [w.strip() for w in wrong.split('/')]
        rnd.shuffle(opts)
        talk.append({'id': f'ls-{i + 1}', 'type': 'listen', 'prompt': 'Listen and choose.', 'promptVi': 'Nghe câu rồi chọn hình đúng.',
                     'audio': say(sent, voice='sam' if i % 2 else 'pu', name=f'l{i + 1}'), 'choices': [{'img': o} for o in opts], 'answer': opts.index(right)})
    for i, s in enumerate([x.strip() for x in u.get('O', '').split('|') if x.strip()]):
        talk.append({'id': f'or-{i + 1}', 'type': 'order', 'prompt': 'Put the words in order.', 'promptVi': 'Xếp từ thành câu.', 'words': s.split()})
    for i, f in enumerate(u['F']):
        img, sent, ch, ans = [x.strip() for x in f.split('|')]
        talk.append({'id': f'fi-{i + 1}', 'type': 'fill', 'prompt': 'Choose the word.', 'promptVi': 'Chọn từ đúng.', 'img': img,
                     'sentence': sent, 'choices': [c.strip() for c in ch.split('/')], 'answer': int(ans)})

    ptitle, pnote, plist = [x.strip() for x in u['H'].split('|')]
    snd = unit_sound(ptitle)
    if snd and sound_key(snd):  # âm riêng ghép sạch sau (tools/phonics_unit.py): lời máy đọc không có chữ cái đứng riêng
        clean, idx = lead_sound(chant, snd)
        if any('](/' in sound_line(x, snd) for x in clean):  # còn chữ cái giữa dòng: giữ cách cũ
            clean, idx = None, None
    else:
        clean, idx = None, None
    if clean is not None:
        chant_audio = say('\n'.join(clean), speed=CHANT_SPEED[g], name='chant', pause=CHANT_PAUSE[g])
        if idx: next(t for t in tts if t['file'] == chant_audio).update(sound=sound_key(snd), soundLines=idx)
    else:
        chant_audio = say('\n'.join(sound_line(x, snd) for x in chant), speed=CHANT_SPEED[g], name='chant', pause=CHANT_PAUSE[g])
    groups = {}
    for it in plist.split(','):
        grp, w, e = [x.strip() for x in it.split(':')]
        groups.setdefault(grp, []).append((w, e))
    keys = list(groups)
    phon = []
    k = 0
    for gi, key in enumerate(keys):
        other = keys[(gi + 1) % len(keys)]
        pick = groups[key][1:3] if (u.get('T') and gi and len(groups[key]) >= 3) else groups[key][:2]
        for wi, (w, e) in enumerate(pick):
            k += 1
            o = groups[other][wi % len(groups[other])]
            opts = [(w, e), o]
            rnd.shuffle(opts)
            phon.append({'id': f'ph-{k}', 'type': 'listen', 'prompt': 'Listen and choose.', 'promptVi': 'Nghe và chọn từ đúng.',
                         'audio': say(w, speed=0.75, name='p-' + slug(w)), 'choices': [{'img': x[1], 'text': x[0]} for x in opts],
                         'answer': opts.index((w, e))})
    for key in keys:
        w, e = groups[key][-1]
        k += 1
        skey = sound_key(snd)
        if snd and key == keys[0] and skey:  # âm riêng của Unit: ghép âm sạch bằng tools/phonics_unit.py (máy đọc ký hiệu âm lẻ sai)
            model = say(w + '.', speed=0.72, name='ps-' + slug(w), pause=0.45)
            next(t for t in tts if t['file'] == model)['sound'] = skey
        elif snd and key == keys[0]:
            model = say(f'[{snd[0]}](/{snd[1]}/).\n[{snd[0]}](/{snd[1]}/).\n{w}.', speed=0.72, name='ps-' + slug(w), pause=0.45)
        else:
            model = say(w, speed=0.75, name='p-' + slug(w))
        phon.append({'id': f'ph-{k}', 'type': 'speak', 'prompt': 'Listen and say.', 'promptVi': 'Nghe rồi nói theo.', 'img': e,
                     'audio': model, 'say': w})

    speak = []
    for i, s in enumerate(u['S']):
        who, _, rest = s.partition(':')
        en, vi, img = [x.strip() for x in rest.split('=')]
        speak.append({'id': f'sp-{i + 1}', 'type': 'speak', 'img': img, 'audio': say(en, voice='narrator', name=f's{i + 1}'), 'say': en, 'promptVi': vi})

    game = []
    for i, m in enumerate(u['M']):  # M: hàng trên quầy, cách nhau dấu phẩy | câu đơn = món+món ; câu đơn = món (trò đi chợ)
        stall_s, _, orders_s = m.partition('|')
        stall = [x.strip() for x in stall_s.split(',') if x.strip()]
        orders = []
        for j, od in enumerate(orders_s.split(';')):
            sent, _, want = od.partition('=')
            orders.append({'say': sent.strip(), 'audio': say(sent.strip(), voice='pu' if (i + j) % 2 == 0 else 'sam', name=f'm{i + 1}o{j + 1}'), 'want': [x.strip() for x in want.split('+')]})
        mp = [x.strip() for x in u.get('MP', "Let's go shopping! | Nghe đơn hàng, chạm đúng hàng bỏ vào giỏ. | 🧑‍🌾 | 🧺").split('|')]
        game.append({'id': f'sh-{i + 1}', 'type': 'shop', 'prompt': mp[0], 'promptVi': mp[1], 'seller': mp[2], 'basket': mp[3],
                     'stall': [{'word': w, 'img': E[w], 'audio': A[w]} for w in stall], 'orders': orders})
    for i, q in enumerate(u['Q'] if (u.get('T') and not u['M']) else []):  # Q: lời đề | ngăn 1 / ngăn 2 | hình:ngăn, ... (phân loại)
        qq, bins, its = [x.strip() for x in q.split('|')]
        game.append({'id': f'so-{i + 1}', 'type': 'sort', 'prompt': qq, 'promptVi': 'Chạm hình rồi chạm đúng ngăn.', 'audio': say(qq, voice='pu' if i % 2 == 0 else 'sam', name=f'q{i + 1}'),
                     'bins': [b.strip() for b in bins.split('/')], 'items': [{'img': x.split(':')[0].strip(), 'bin': int(x.split(':')[1])} for x in its.split(',')]})
    for i, q in enumerate([] if u['M'] else u['G']):
        qq0, img0, ch0, ans0 = [x.strip() for x in q.split('|')]
        if u.get('T') and not any(re.search(r'[A-Za-z]', c) for c in ch0.split('/')):  # bài dày: lựa chọn toàn hình → nghe câu rồi chọn hình
            qq, img, ch, ans = qq0, img0, ch0, ans0
            opts = [c.strip() for c in ch.split('/')]
            game.append({'id': f'ga-{i + 1}', 'type': 'listen', 'prompt': 'Listen and choose.', 'promptVi': 'Nghe câu rồi chọn hình đúng.',
                         'audio': say(qq, voice='pu' if i % 2 == 0 else 'sam', name=f'g{i + 1}'), 'choices': [{'img': o} for o in opts], 'answer': int(ans)})
            continue
        qq, img, ch, ans = [x.strip() for x in q.split('|')]
        a = {'id': f'ga-{i + 1}', 'type': 'choice', 'prompt': qq, 'promptVi': 'Nghe, nhìn hình rồi chọn.',
             'audio': say(qq, voice='pu' if i % 2 == 0 else 'sam', name=f'g{i + 1}'), 'img': img,
             'choices': [{'text': c.strip()} for c in ch.split('/')], 'answer': int(ans)}
        if not img:
            del a['img']
        game.append(a)
    rest = names[8:] + names[:max(0, 4 - len(names[8:]))] if len(names) > 8 else names[4:] + names[:max(0, 4 - len(names[4:]))]
    if not u.get('T'):  # bài dày (có tình huống) bỏ nối + nghe lặp lại ở cuối, trò chơi chỉ dùng câu hỏi mới
      game.append({'id': 'ma-2', 'type': 'match', 'prompt': 'Match.', 'promptVi': 'Nối hình với từ.', 'pairs': [{'left': {'img': E[w]}, 'right': w, 'audio': A[w]} for w in rest[:4]]})
      game.append(listen(3, names[rnd.randrange(len(names))], names))

    speak += open_speaking(u, say)
    if u.get('FD'):
        game.insert(0, find_game(u, pid, W, say))
    steps = [
        {'kind': 'warmup', 'icon': '🎵', 'title': 'Chant', 'vi': 'Khởi động: hát nói',
         'chant': {'audio': chant_audio, 'lines': chant, **({'imgs': [x.strip() for x in u['CI'].split('/')]} if u.get('CI') else {})}},
        {'kind': 'vocab', 'icon': '🃏', 'title': 'Words', 'vi': 'Từ vựng', 'activities': vocab},
        {'kind': 'patterns', 'icon': '💬', 'title': 'Talk', 'vi': 'Mẫu câu', **({'scene': scene} if scene else {}), 'dialogue': dialog, 'activities': talk},
        {'kind': 'phonics', 'icon': '🔤', 'title': 'Sounds', 'vi': ptitle, 'note': pnote, 'activities': phon},
        {'kind': 'speak', 'icon': '🎤', 'title': 'Speak', 'vi': 'Thử thách nói', 'activities': speak},
        *grammar(u, say),
        *listening(u, say),
        *reading_writing(u, say, W),
        {'kind': 'game', 'icon': '🎲', 'title': 'Game', 'vi': 'Trò chơi ôn tập', 'activities': game},
    ]
    lesson = {'id': f"{g}-u{u['n']}", 'strand': 'B', 'grade': g, 'unit': u['n'], 'title': u['title'], 'titleVi': u['vi'], 'emoji': u['emoji'],
              'words': W, **({'groups': GROUPS} if GROUPS else {}), 'patterns': [x.strip() for x in u['P'].split('|')], 'review': u['R'], 'steps': steps}
    gnum = g[1]
    pack = {'id': pid, 'strand': 'B', 'level': g, 'title': f"Unit {u['n']} · {u['title']}", 'titleVi': f"Lớp {gnum} · Unit {u['n']} · {u['vi']}",
            'version': '0.1.0', 'sources': ['vk-self-001', 'kokoro-82m'], 'note': NOTE.format(g=gnum), 'tts': tts}
    out = os.path.join(ROOT, 'content', 'english', pid)
    os.makedirs(out, exist_ok=True)
    json.dump(pack, open(os.path.join(out, 'pack.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(lesson, open(os.path.join(out, 'lesson.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return pid, len(tts)


def main():
    index, total = {}, 0
    for g in GRADES:
        p = os.path.join(SPEC, g + '.txt')
        if not os.path.exists(p):
            continue
        rows = []
        for u in parse(p):
            pack = None
            if u['slug'].startswith('keep:'):
                pack = u['slug'][5:]
                if any(u.get(k) for k in ('RD', 'WL', 'LD', 'SO', 'W', 'FD')):
                    add_to_kept(pack, u)
            elif u['slug'] != '-' and 'W' in u:
                pack, n = build(g, u)
                total += n
            rows.append({'n': u['n'], 'title': u['title'], 'vi': u['vi'], 'emoji': u['emoji'], **({'pack': pack} if pack else {})})
        index[g] = rows
        print(g, sum(1 for r in rows if 'pack' in r), '/', len(rows), 'Unit có bài')
    ts = ('/** Sinh tự động bởi tools/gen/english.py — đừng sửa tay. Danh sách Unit Global Success từng lớp; `pack` = đã có bài. */\n'
          'export const UNIT_DATA: Record<string, { n: number; title: string; vi: string; emoji: string; pack?: string }[]> = '
          + json.dumps(index, ensure_ascii=False, indent=1) + ';\n')
    open(os.path.join(ROOT, 'app', 'modules', 'm10-unit', 'units.gen.ts'), 'w', encoding='utf-8').write(ts)
    print('tổng câu tts', total)
    # Bộ sinh chỉ xuất emoji: gắn lại tranh màu nước, nếu không sẽ mất tranh của cả app.
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'art', 'emoji.py'), 'apply', 'content/english/*'], check=True)


if __name__ == '__main__':
    main()
