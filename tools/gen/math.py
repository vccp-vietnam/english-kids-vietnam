"""
Sinh bài Toán tiếng Anh (Mảng C, kiểu Lesson7) từ tools/gen/math/<lớp>.txt.
Chạy: python3 tools/gen/math.py → content/math/<pack>/{pack,lesson}.json + app/modules/m11-math/packs.gen.ts (gắn pack vào chủ đề).
Bám phạm vi kiến thức bài Toán Kết nối tri thức; lời, đề, hội thoại tự soạn.
Định dạng một bài:
  ## Tên chủ đề tiếng Anh (khớp CURRICULUM) | emoji | slug
  W: thuật ngữ=nghĩa=hình; ...             (4–6)
  M: hình/chữ bên trái=từ; ...             (nối, 3 cặp)
  C: chant / chant ...
  D: pu|sam: câu = nghĩa                    (nhiều dòng)
  P: mẫu câu | mẫu câu
  O: câu xếp
  F: lời đề | hình | câu có ___ | lựa chọn / ... | đáp án
  N: lời đề | hình | đáp án (số nguyên 0–9999)          (luyện tập, nhiều dòng)
  Q: lời đề | hình | lựa chọn / ... | đáp án             (luyện tập, nhiều dòng)
  Y: đề có lời văn = nghĩa = hình
  A: câu hỏi | đáp án số          hoặc   AQ: câu hỏi | lựa chọn / ... | đáp án
  S: câu nói = hình = cách nói khác / ...                (nói, 2 dòng)
  R: gợi ý cho bố mẹ
"""
import json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
GRADES = ['k', 'g1', 'g2', 'g3', 'g4', 'g5']
REGION = {'k': 'counting-cove', 'g1': 'number-garden', 'g2': 'clock-tower-town', 'g3': 'multiplication-mountain', 'g4': 'fraction-falls', 'g5': 'decimal-space-station'}


def opts(ch):
    """Tách phương án "a / b / c". Có dấu cách quanh "/" thì chỉ tách ở đó (giữ nguyên phân số 5/7, km/h)."""
    return [c.strip() for c in (re.split(r'\s+/\s+', ch) if ' / ' in ch else ch.split('/'))]


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:36] or 'x'


NUMW = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split()
ORD = {2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 12: 'twelfth', 100: 'hundredth'}


def frac(m):
    a, b = int(m.group(1)), int(m.group(2))
    if b not in ORD or a > 20:
        return f'{a} over {b}'
    w = ORD[b] + ('' if a == 1 else ('ves' if b == 2 else 's'))
    if b == 2 and a > 1:
        w = 'halves'
    return f'{NUMW[a]} {w}'


def speakable(t):
    """Câu cho máy đọc: đổi phân số, đơn vị, dấu toán thành chữ, bỏ emoji/ký hiệu máy không đọc được."""
    t = re.sub(r'\b(\d+)/(\d+)\b', frac, t)
    for a, b in (('cm³', ' cubic centimetres'), ('m³', ' cubic metres'), ('km/h', ' kilometres per hour'), ('cm²', ' square centimetres'), ('dm²', ' square decimetres'), ('m²', ' square metres'), ('°C', ' degrees Celsius'), ('°', ' degrees')):
        t = t.replace(a, b)
    t = re.sub(r'(\d) ?ml\b', r'\1 millilitres', t)
    t = re.sub(r'(\d) ?l\b', r'\1 litres', t)
    for a, b in (('−', ' minus '), ('×', ' times '), ('÷', ' divided by '), ('+', ' plus '), ('=', ' equals '), ('…', '...'), ('’', "'")):
        t = t.replace(a, b)
    t = re.sub(r'"[^"]*[^\x00-\x7f][^"]*"', 'this', t)      # nghĩa tiếng Việt trong ngoặc: máy Anh không đọc được
    t = ''.join(ch for ch in t if ord(ch) < 128)
    t = re.sub(r'\?[\s\d]+$', '?', t)                        # số liệu biểu đồ còn sót sau câu hỏi
    return re.sub(r'\s+', ' ', t).strip()


def parse(path):
    out, cur = [], None
    for raw in open(path, encoding='utf-8'):
        line = raw.rstrip('\n')
        if not line.strip() or line.startswith('#!'):
            continue
        if line.startswith('## '):
            t, e, sl = [x.strip() for x in line[3:].split('|')]
            cur = {'topic': t, 'emoji': e, 'slug': sl, 'D': [], 'F': [], 'N': [], 'Q': [], 'S': []}
            out.append(cur)
            continue
        k, _, v = line.partition(':')
        k, v = k.strip(), v.strip()
        if k in ('D', 'F', 'N', 'Q', 'S'):
            cur[k].append(v)
        else:
            cur[k] = v
    return out


# Chant/bài thơ: mỗi dòng đọc riêng, nghỉ giữa các dòng cho bé kịp đọc theo; lớp nhỏ chậm hơn.
CHANT_SPEED = {'k': 0.72, 'g1': 0.72, 'g2': 0.75, 'g3': 0.78, 'g4': 0.8, 'g5': 0.8}
CHANT_PAUSE = {'k': 0.8, 'g1': 0.8, 'g2': 0.75, 'g3': 0.7, 'g4': 0.6, 'g5': 0.6}

def build(g, u, vi):
    pid = f"m-{g}-{u['slug']}"
    tts = []

    def say(text, voice='sam', speed=0.85, name=None, pause=None):
        f = 'audio/' + (name or slug(text)) + '.mp3'
        text = '\n'.join(speakable(x) for x in text.split('\n'))
        if not text:
            raise SystemExit(f'{pid}: câu đọc rỗng ({name})')
        for t in tts:
            if t['file'] == f:
                if t['text'] != text:
                    raise SystemExit(f'{pid}: trùng tên audio {f}')
                return f
        tts.append({'file': f, 'text': text, 'voice': voice, 'speed': speed, **({'pause': pause} if pause else {})})
        return f

    W = []
    for it in u['W'].split(';'):
        w, v, im = [x.strip() for x in it.split('=')]
        W.append({'word': w, 'vi': v, 'img': im, 'audio': say(w, 'narrator', 0.8, 'w-' + slug(w))})
    terms = [{'id': f'fc-{i}', 'type': 'flashcard', 'word': w['word'], 'vi': w['vi'], 'img': w['img'], 'audio': w['audio']} for i, w in enumerate(W)]
    pairs = []
    for it in u['M'].split(';'):
        l, r = [x.strip() for x in it.rsplit('=', 1)]
        pairs.append({'left': {'text': l}, 'right': r})
    terms.append({'id': 'ma-1', 'type': 'match', 'prompt': 'Match.', 'promptVi': 'Nối cho đúng.', 'pairs': pairs})
    chant = [x.strip() for x in u['C'].split('/')]
    dialog = []
    for i, d in enumerate(u['D']):
        who, _, rest = d.partition(':')
        en, _, v = rest.partition('=')
        dialog.append({'who': who.strip(), 'text': en.strip(), 'vi': v.strip(), 'audio': say(en.strip(), who.strip(), 0.85, f'd{i + 1}')})
    talk = [{'id': 'or-1', 'type': 'order', 'prompt': 'Make the sentence.', 'promptVi': 'Xếp thành câu.', 'words': u['O'].split()}]
    for i, f in enumerate(u['F']):
        pr, im, sent, ch, ans = [x.strip() for x in f.split('|')]
        if not speakable(pr):
            pr = 'Choose the word.'
        a = {'id': f'fi-{i + 1}', 'type': 'fill', 'prompt': pr, 'promptVi': 'Chọn từ đúng.', 'sentence': sent, 'choices': opts(ch), 'answer': int(ans), 'audio': say(sent.replace('___', 'blank') if pr == 'Choose the word.' else pr, name=f'q-fi-{i + 1}')}
        if im:
            a['img'] = im
        talk.append(a)

    def num(i, pr, im, ans, pre):
        n = int(ans)
        assert 0 <= n <= 9999, f'{pid}: đáp án số {ans} ngoài 0–9999'
        a = {'id': f'{pre}-{i}', 'type': 'number', 'prompt': pr, 'answer': n, 'audio': say(pr, name=f'q-{pre}-{i}')}
        if im:
            a['img'] = im
        return a

    def choice(i, pr, im, ch, ans, pre):
        cs = opts(ch)
        assert 0 <= int(ans) < len(cs), pid
        a = {'id': f'{pre}-{i}', 'type': 'choice', 'prompt': pr, 'choices': [{'text': c} for c in cs], 'answer': int(ans), 'audio': say(pr, name=f'q-{pre}-{i}')}
        if im:
            a['img'] = im
        return a

    practice = [num(i + 1, *[x.strip() for x in n.split('|')], 'nu') for i, n in enumerate(u['N'])]
    practice += [choice(i + 1, *[x.strip() for x in q.split('|')], 'ch') for i, q in enumerate(u['Q'])]
    st, sv, si = [x.strip() for x in u['Y'].split(' = ', 2)]
    if 'AQ' in u:
        pr, ch, ans = [x.strip() for x in u['AQ'].split('|')]
        prob = choice(1, pr, '', ch, ans, 'pr')
    else:
        pr, ans = [x.strip() for x in u['A'].split('|')]
        prob = num(1, pr, '', ans, 'pr')
    speak = []
    for i, s in enumerate(u['S']):
        parts = s.split(' = ')
        sy, im, acc = parts[0].strip(), ' = '.join(parts[1:-1]).strip(), parts[-1].strip()
        a = {'id': f'sp-{i + 1}', 'type': 'speak', 'img': im, 'say': sy, 'audio': say(sy, 'sam', 0.85, f's{i + 1}')}
        if acc:
            a['accept'] = [x.strip() for x in acc.split('/')]
        speak.append(a)
    steps = [
        {'kind': 'warmup', 'icon': '🎵', 'title': 'Chant', 'vi': 'Khởi động: chant toán', 'chant': {'audio': say('\n'.join(chant), 'narrator', CHANT_SPEED[g], 'chant', CHANT_PAUSE[g]), 'lines': chant}},
        {'kind': 'terms', 'icon': '📖', 'title': 'Math words', 'vi': 'Thuật ngữ', 'activities': terms},
        {'kind': 'patterns', 'icon': '💬', 'title': 'Talk', 'vi': 'Mẫu câu', 'dialogue': dialog, 'activities': talk},
        {'kind': 'practice', 'icon': '🎲', 'title': 'Play', 'vi': 'Luyện tập', 'activities': practice},
        {'kind': 'problem', 'icon': '🧩', 'title': 'Story', 'vi': 'Toán có lời văn', 'story': {'text': st, 'vi': sv, 'img': si, 'audio': say(st, 'narrator', 0.85, 'story')}, 'activities': [prob]},
        {'kind': 'speak', 'icon': '🎤', 'title': 'Say it', 'vi': 'Nói đáp án', 'activities': speak},
    ]
    lesson = {'id': pid, 'strand': 'C', 'grade': g, 'title': u['topic'], 'titleVi': vi, 'emoji': u['emoji'], 'region': REGION[g],
              'words': W, 'patterns': [x.strip() for x in u['P'].split('|')], 'review': u['R'], 'steps': steps}
    pack = {'id': pid, 'strand': 'C', 'level': g, 'title': u['topic'], 'titleVi': vi, 'version': '0.1.0', 'sources': ['vk-self-001', 'kokoro-82m'],
            'region': REGION[g], 'note': 'Toán tiếng Anh, bám phạm vi bài Toán Kết nối tri thức; lời và đề tự soạn.', 'tts': tts}
    out = os.path.join(ROOT, 'content', 'math', pid)
    os.makedirs(out, exist_ok=True)
    json.dump(pack, open(os.path.join(out, 'pack.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(lesson, open(os.path.join(out, 'lesson.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return pid, len(tts)


def build_test(g):
    """Đề kiểm tra Toán của một lớp: tools/gen/math-test/<lớp>.txt → content/math/m-<lớp>-test1/{exam,pack}.json."""
    pid = f'm-{g}-test1'
    parts, tts = [], []
    for line in open(os.path.join(os.path.dirname(__file__), 'math-test', g + '.txt'), encoding='utf-8'):
        line = line.strip()
        if not line or line.startswith('#!'):
            continue
        if line.startswith('## '):
            key, icon, title, vi = [x.strip() for x in line[3:].split('|')]
            parts.append({'key': key, 'icon': icon, 'title': title, 'vi': vi, 'activities': []})
            continue
        kind, _, v = line.partition(':')
        pr, im, *rest = [x.strip() for x in v.split('|')]
        n = sum(len(p['activities']) for p in parts) + 1
        f = f'audio/q{n}.mp3'
        tts.append({'file': f, 'text': speakable(pr), 'voice': 'narrator', 'speed': 0.8})
        a = {'id': f't-q{n}', 'prompt': pr, 'audio': f}
        if kind == 'N':
            a.update(type='number', answer=int(rest[0]))
        else:
            cs, ans = opts(rest[0]), int(rest[1])
            assert len(set(cs)) == 3 and 0 <= ans < 3, f'{pid} câu {n}: cần 3 lựa chọn khác nhau, đáp án 0–2'
            a.update(type='choice', choices=[{'text': c} for c in cs], answer=ans)
        if im:
            a['img'] = im
        parts[-1]['activities'].append(a)
    title, vi = f'Grade {g[1]} Math Test', f'Kiểm tra Toán lớp {g[1]}'
    exam = {'id': pid, 'grade': g, 'strand': 'C', 'title': title, 'titleVi': vi, 'parts': parts}
    pack = {'id': pid, 'strand': 'C', 'level': g, 'title': title, 'titleVi': vi, 'version': '0.1.0', 'sources': ['vk-self-001', 'kokoro-82m'],
            'region': REGION[g], 'note': 'Đề kiểm tra Toán tiếng Anh, tự soạn (không chép sách).', 'tts': tts}
    out = os.path.join(ROOT, 'content', 'math', pid)
    os.makedirs(out, exist_ok=True)
    for name, x in (('exam.json', exam), ('pack.json', pack)):
        json.dump(x, open(os.path.join(out, name), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


def curriculum_vi():
    """Tên tiếng Việt của chủ đề lấy từ curriculum.ts."""
    src = open(os.path.join(ROOT, 'app', 'modules', 'm11-math', 'curriculum.ts'), encoding='utf-8').read()
    out = {}
    g = None
    for line in src.splitlines():
        m = re.match(r"\s*(k|g\d): \[", line)
        if m:
            g = m.group(1)
        for en, vi in re.findall(r"T\('\w+', ['\"](.+?)['\"], '(.+?)'", line):
            out[(g, en)] = vi
    return out


def main():
    vis = curriculum_vi()
    packs, total = {}, 0
    for g in GRADES:
        p = os.path.join(os.path.dirname(__file__), 'math', g + '.txt')
        if not os.path.exists(p):
            continue
        for u in parse(p):
            key = (g, u['topic'])
            if key not in vis:
                raise SystemExit(f'Chủ đề "{u["topic"]}" ({g}) không có trong curriculum.ts')
            pid, n = build(g, u, vis[key])
            total += n
            packs.setdefault(g, {})[u['topic']] = pid
        print(g, len(packs.get(g, {})), 'bài')
    ts = ('/** Sinh tự động bởi tools/gen/math.py — đừng sửa tay. Gói bài của từng chủ đề (lớp → tên chủ đề → gói). */\n'
          'export const MATH_PACKS: Record<string, Record<string, string>> = ' + json.dumps(packs, ensure_ascii=False, indent=1) + ';\n')
    open(os.path.join(ROOT, 'app', 'modules', 'm11-math', 'packs.gen.ts'), 'w', encoding='utf-8').write(ts)
    print('tổng tts', total)
    for f in sorted(os.listdir(os.path.join(os.path.dirname(__file__), 'math-test'))):
        build_test(f[:-4])
        print('đề kiểm tra Toán', f[:-4])


if __name__ == '__main__':
    main()
