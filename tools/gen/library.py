"""
Sinh gói truyện cho Thư viện (M15) từ file đặc tả gọn tools/gen/library/stories.txt.
Chạy: python3 tools/gen/library.py  → ghi content/library/<id>/{pack,story}.json + app/modules/m15-library/stories.gen.ts
Truyện kinh điển thuộc phạm vi công cộng (Aesop, Grimm, Andersen, Perrault, dân gian); lời tiếng Anh do VietKids English tự viết lại.
Mỗi câu một file MP3 riêng (đọc chậm, tô sáng từng câu/từng từ, chạm câu nào nghe câu đó); câu trùng (điệp khúc) dùng chung file.
Định dạng: xem đầu file stories.txt.
"""
import json, os, random, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SPEC = os.path.join(os.path.dirname(__file__), 'library', 'stories.txt')
OUT = os.path.join(ROOT, 'content', 'library')
TS = os.path.join(ROOT, 'app', 'modules', 'm15-library', 'stories.gen.ts')
LEVELS = ['k', 'g1', 'g2', 'g3', 'g4', 'g5']
# Đọc chậm cho bé: lớp nhỏ chậm hơn (Kokoro: 1.0 = tốc độ thường).
SPEED = {'k': 0.74, 'g1': 0.76, 'g2': 0.78, 'g3': 0.8, 'g4': 0.84, 'g5': 0.86}
# Tên riêng tiếng Việt: ép máy đọc gần đúng (ký hiệu misaki, Anh-Mỹ).
NAMES = {'Mai An Tiem': 'mˈI ˈɑn tˈiəm', 'An Tiem': 'ˈɑn tˈiəm', 'King Hung': 'kˈɪŋ hˈʊŋ', 'Viet Nam': 'vjˈɛt nˈɑm', 'Lac Long Quan': 'lˈɑk lˈɔŋ kwˈɑn', 'Au Co': 'ˈW kˈʌ', 'Van Lang': 'vˈɑn lˈɑŋ', 'Giong': 'zˈɔŋ', 'Son Tinh': 'sˈʌn tˈɪŋ', 'Thuy Tinh': 'twˈi tˈɪŋ', 'My Nuong': 'mˈi nˈuəŋ', 'Lang Lieu': 'lˈɑŋ ljˈu', 'banh day': 'bˈæn zˈI', 'banh chung': 'bˈæn ʧˈʊŋ', 'Tam': 'tˈɑm', 'Cam': 'kˈɑm', 'Le Loi': 'lˈA lˈY', 'Thuan Thien': 'twˈɑn tjˈɛn', 'Ho Hoan Kiem': 'hˈO hwˈɑn kˈiəm', 'Ha Noi': 'hˈɑ nˈY', 'Minh': 'mˈɪŋ', 'Ha Long': 'hˈɑ lˈɔŋ', 'Hue': 'hwˈA', 'Thao': 'tˈW', 'Don Quixote': 'dˈɑn kihˈOti', 'Mowgli': 'mˈWɡli', 'Bagheera': 'bəɡˈɪɹə', 'Shere Khan': 'ʃˈɛɹ kˈɑn', 'Kaa': 'kˈɑ', 'Rocinante': 'ɹˌOsinˈɑnti', 'Geppetto': 'ʤəpˈɛtO', 'Polyphemus': 'pˌɑləfˈimʌs', 'Morgiana': 'mˌɔɹʤiˈɑnə', 'Anangu': 'ˈɑnɑŋu', 'Uluru': 'ˌuləɹˈu', 'Quang Binh': 'kwˈɑŋ bˈɪŋ', 'Ho Khanh': 'hˈO kˈɑŋ', 'Son Doong': 'sˈʌn dˈɔŋ', 'Galapago': 'ɡəlˈɑpəɡO', 'Sa Pa': 'sˈɑ pˈɑ', 'Cuc Phuong': 'kˈʊk fˈʊəŋ', 'Sklodowska': 'sklɔdˈɔfskə', 'Mahatma': 'məhˈɑtmə', 'Leonardo': 'lˌiənˈɑɹdO', 'Galilei': 'ɡˌæləlˈA', 'Stratford-upon-Avon': 'stɹˈætfəɹd əpˌɑn ˈAvən', 'Tich Chu': 'tˈɪk ʧˈu', 'Cuoi': 'kˈuəj', 'Bom': 'bˈəm', 'Thi La': 'tˈi lˈɑ', 'Thach Sanh': 'tˈɑk sˈɑŋ', 'Ly Thong': 'lˈi tˈɔŋ', 'Tien Dung': 'tjˈɛn zˈʊŋ', 'Chu Dong Tu': 'ʧˈu dˈɔŋ tˈu', 'Ba Be': 'bˈɑ bˈA', 'Co Loa': 'kˈO lwˈɑ', 'An Duong Vuong': 'ˈɑn zˈuəŋ vˈuəŋ', 'Luong The Vinh': 'lˈuəŋ tˈA vˈɪŋ', 'Yet Kieu': 'jˈɛt kjˈu', 'Ly Ong Trong': 'lˈi ˈɔŋ ʧˈɔŋ', 'Trang Quynh': 'ʧˈɑŋ kwˈɪŋ', 'Da Nang': 'dˈɑ nˈɑŋ', 'Tan': 'tˈʌn', 'Lang': 'lˈɑŋ', 'Dong': 'dˈɔŋ', 'Ly Thai Tong': 'lˈi tˈI tˈɔŋ', 'My Chau': 'mˈi ʧˈW', 'Trong Thuy': 'ʧˈɔŋ twˈi', 'Trieu Da': 'ʧˈiəw dˈɑ', 'Trung Trac': 'ʧˈʊŋ ʧˈɑk', 'Trung Nhi': 'ʧˈʊŋ ɲˈi', 'Me Linh': 'mˈA lˈɪŋ', 'Trieu Thi Trinh': 'ʧˈiəw tˈi ʧˈɪŋ', 'Thanh Hoa': 'tˈɑŋ hwˈɑ', 'Mac Dinh Chi': 'mˈɑk dˈɪŋ ʧˈi', 'Nguyen Hien': 'ŋwˈɪən hjˈɛn', 'Tran Quoc Toan': 'ʧˈɑn kwˈɔk twˈɑn', 'Quoc Toan': 'kwˈɔk twˈɑn', 'Ly Cong Uan': 'lˈi kˈɔŋ wˈɑn', 'Hoa Lu': 'hwˈɑ lˈu', 'Thang Long': 'tˈɑŋ lˈɔŋ', 'Dinh Bo Linh': 'dˈɪŋ bˈO lˈɪŋ', 'Dai Co Viet': 'dˈI kˈO vjˈɛt', 'Ninh Binh': 'nˈɪŋ bˈɪŋ', 'Trung': 'ʧˈʊŋ'}
VERSION = '0.1.0'
SCENES = {'field', 'forest', 'home', 'river', 'night', 'snow', 'sea', 'island', 'palace', 'hill', 'sky', 'school', 'town', 'bath', 'kitchen', 'beach', 'zoo', 'space', 'ocean', 'ship', 'desert', 'cave', 'farm'}
EMOJI = re.compile(r'^[^\w\s"\'.,!?]+$')


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:36] or 'x'


def speak_text(t):
    """Câu gửi máy đọc: tên riêng Việt Nam ép âm."""
    # Một lượt duy nhất, tên dài ưu tiên: tránh thay lồng nhau (vd. "Dong" bên trong "Chu Dong Tu").
    pat = '|'.join(re.escape(k) for k in sorted(NAMES, key=len, reverse=True))
    return re.sub(r'(?<![\w\[])(' + pat + r')(?![\w\]])', lambda m: f'[{m.group(1)}](/{NAMES[m.group(1)]}/)', t)


def split_en_vi(s, where):
    if ' = ' not in s:
        raise SystemExit(f'{where}: thiếu " = nghĩa": {s}')
    en, vi = s.split(' = ', 1)
    return en.strip(), vi.strip()


def choice(c):
    """'🌾 straw' → {img, text}; '🐭' → {img}; 'on a hill' → {text}."""
    c = c.strip()
    if EMOJI.match(c.replace(' ', '')):
        return {'img': c.replace(' ', '')}
    m = re.match(r'^([^\w\s"\'.,!?]+)\s+(.+)$', c)
    if m:
        return {'img': m.group(1), 'text': m.group(2)}
    return {'text': c}


def parse(path):
    stories, cur, page = [], None, None
    for n, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.rstrip('\n')
        where = f'stories.txt:{n}'
        if not line.strip() or line.startswith('#!'):
            continue
        if line.startswith('## '):
            f = [x.strip() for x in line[3:].split('|')]
            if len(f) not in (7, 8) or f[4] not in LEVELS:
                raise SystemExit(f'{where}: dòng tiêu đề cần 7 phần (+ bậc đọc tùy chọn), mức k/g1..g5')
            cur = {'id': f[0], 'title': f[1], 'titleVi': f[2], 'emoji': f[3], 'level': f[4], 'origin': f[5], 'originVi': f[6],
                   'step': int(f[7]) if len(f) == 8 else 0, 'moral': None, 'words': [], 'pages': [], 'quiz': []}
            stories.append(cur)
            page = None
            continue
        if cur is None:
            raise SystemExit(f'{where}: chưa có "## " mở truyện')
        key, _, val = line.partition(' ') if line.startswith('- ') else line.partition(': ')
        val = val.strip()
        if line.startswith('- '):
            if page is None:
                raise SystemExit(f'{where}: câu trước khi có "P:"')
            m = re.match(r'^(pu|sam):\s*(.+)$', val)
            who, body = (m.group(1), m.group(2)) if m else ('narrator', val)
            en, vi = split_en_vi(body, where)
            page['lines'].append({'who': who, 'en': en, 'vi': vi})
        elif key == 'S':
            if val not in SCENES:
                raise SystemExit(f'{where}: cảnh lạ {val}')
            cur['scene'] = val
        elif key == 'P':
            m = re.match(r'^\[(\w+)\]\s*(.*)$', val)
            scene, art = (m.group(1), m.group(2)) if m else (cur.get('scene', 'field'), val)
            if scene not in SCENES:
                raise SystemExit(f'{where}: cảnh lạ {scene}')
            for t in art.split():
                if t.lstrip('~^').rstrip('+-').startswith('@') and t.lstrip('~^').rstrip('+-') not in ('@pu', '@lucky'):
                    raise SystemExit(f'{where}: linh vật lạ {t} (chỉ @pu, @lucky)')
            page = {'scene': scene, 'art': art, 'lines': []}
            cur['pages'].append(page)
        elif key == 'M':
            en, vi = split_en_vi(val, where)
            cur['moral'] = {'en': en, 'vi': vi}
        elif key == 'W':
            for w in [x.strip() for x in val.split(';') if x.strip()]:
                word, vi, e = [x.strip() for x in w.split('=')]
                cur['words'].append({'word': word, 'vi': vi, 'img': e})
        elif key == 'Q':
            f = [x.strip() for x in val.split('|')]
            if len(f) != 4:
                raise SystemExit(f'{where}: Q cần 4 phần')
            q, qvi = split_en_vi(f[0], where)
            opts = [x for x in f[2].split(' / ')]
            ans = int(f[3])
            if not 0 <= ans < len(opts):
                raise SystemExit(f'{where}: đáp án ngoài danh sách')
            cur['quiz'].append({'q': q, 'vi': qvi, 'img': f[1], 'choices': [choice(o) for o in opts], 'answer': ans})
        else:
            raise SystemExit(f'{where}: không hiểu dòng: {line}')
    return stories


def build(s):
    pid = 'lib-' + s['id']
    sp = SPEED[s['level']]
    tts, seen = [], {}

    def say(text, voice='narrator', name=None):
        key = (voice, text)
        if key in seen:
            return seen[key]
        f = f'audio/{name or "l" + str(sum(1 for t in tts if "/l" in t["file"]) + 1).zfill(2)}.mp3'
        if any(t['file'] == f for t in tts):
            raise SystemExit(f'{pid}: trùng tên audio {f}')
        tts.append({'file': f, 'text': speak_text(text), 'voice': voice, 'speed': sp})
        seen[key] = f
        return f

    for k in ('moral', 'pages', 'quiz'):
        if not s[k]:
            raise SystemExit(f'{pid}: thiếu {k}')
    title_audio = say(s['title'] + '.', name='title')
    pages = []
    for p in s['pages']:
        lines = [{'who': l['who'], 'en': l['en'], 'vi': l['vi'], 'audio': say(l['en'], l['who'])} for l in p['lines']]
        pages.append({'scene': p['scene'], 'art': p['art'], 'lines': lines})
    moral = {**s['moral'], 'audio': say(s['moral']['en'], name='moral')}
    words = [{'word': w['word'], 'vi': w['vi'], 'img': w['img'], 'audio': say(w['word'], name='w-' + slug(w['word']))} for w in s['words']]
    rnd = random.Random(pid)
    quiz = []
    for i, q in enumerate(s['quiz']):
        order = list(range(len(q['choices'])))
        rnd.shuffle(order)
        quiz.append({'id': f'{s["id"]}-q{i + 1}', 'type': 'choice', 'prompt': q['q'], 'promptVi': q['vi'], 'img': q['img'],
                     'audio': say(q['q'], name=f'q{i + 1}'), 'choices': [q['choices'][j] for j in order], 'answer': order.index(q['answer'])})
    n_lines = sum(len(p['lines']) for p in pages)
    story = {'id': s['id'], 'pack': pid, 'title': s['title'], 'titleVi': s['titleVi'], 'emoji': s['emoji'], 'level': s['level'],
             'origin': s['origin'], 'originVi': s['originVi'], 'titleAudio': title_audio, 'moral': moral, 'words': words,
             'pages': pages, 'quiz': quiz}
    own = 'VietKids English' in s['origin']
    pack = {'id': pid, 'strand': 'A' if s['level'] == 'k' else 'B', 'level': s['level'], 'title': s['title'], 'titleVi': s['titleVi'],
            'version': VERSION, 'sources': ['vk-self-001', 'kokoro-82m'],
            'note': (f'Thư viện truyện. {s["originVi"]}: VietKids English tự sáng tác cả cốt truyện và lời. Giọng: Kokoro-82M.' if own else
                     f'Thư viện truyện. Cốt truyện: {s["originVi"]} (phạm vi công cộng). Lời tiếng Anh VietKids English tự viết lại. Giọng: Kokoro-82M.'),
            'tts': tts}
    o = s['origin']
    series = 'phonics' if 'Phonics Reader' in o else 'reader' if 'Easy Reader' in o else 'values' if 'Good Habits' in o else 'science' if 'English Science' in o else 'social' if 'English Social' in o else 'nature' if 'English Nature' in o else 'places' if 'English Places' in o else 'people' if 'English People' in o else 'why' if 'Why Books' in o else 'school' if 'English School' in o else 'animal' if 'English Animal' in o else 'adventure' if ('novel' in o or 'English Adventure' in o) else 'vn' if 'Vietnam' in o else 'fable' if 'Aesop' in o else 'fairy' if re.search(r'Grimm|Andersen|Perrault|Southey|Jacobs', o) else 'folk'
    story['series'] = series
    meta = {'id': s['id'], 'series': series, 'pack': pid, 'title': s['title'], 'titleVi': s['titleVi'], 'emoji': s['emoji'], 'level': s['level'],
            'originVi': s['originVi'], 'pages': len(pages), 'lines': n_lines}
    if s['step']:
        meta['step'] = s['step']
    return pack, story, meta


def main():
    stories = parse(SPEC)
    ids = [s['id'] for s in stories]
    if len(ids) != len(set(ids)):
        raise SystemExit('Trùng id truyện')
    os.makedirs(OUT, exist_ok=True)
    metas = []
    for s in stories:
        pack, story, meta = build(s)
        d = os.path.join(OUT, s['id'])
        os.makedirs(d, exist_ok=True)
        for name, data in (('pack.json', pack), ('story.json', story)):
            with open(os.path.join(d, name), 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=1)
                f.write('\n')
        metas.append(meta)
    # Gói cũ không còn trong đặc tả: báo để xóa tay (không tự xóa MP3 đã sinh).
    stale = sorted(set(os.listdir(OUT)) - set(ids))
    if stale:
        print('Cảnh báo: thư mục không còn trong stories.txt:', ', '.join(stale))
    metas.sort(key=lambda m: (LEVELS.index(m['level']), m.get('step', 0), ids.index(m['id'])))
    os.makedirs(os.path.dirname(TS), exist_ok=True)
    with open(TS, 'w', encoding='utf-8') as f:
        f.write('/** Danh mục truyện — SINH TỰ ĐỘNG bởi tools/gen/library.py từ tools/gen/library/stories.txt. Đừng sửa tay. */\n')
        f.write("import type { StoryMeta } from './types';\n\n")
        f.write('export const STORIES: StoryMeta[] = ' + json.dumps(metas, ensure_ascii=False, indent=1) + ';\n')
    n = sum(len(build(s)[0]['tts']) for s in stories)
    print(f'{len(stories)} truyện, {n} câu cần giọng đọc → content/library/, {os.path.relpath(TS, ROOT)}')


if __name__ == '__main__':
    main(*sys.argv[1:])
