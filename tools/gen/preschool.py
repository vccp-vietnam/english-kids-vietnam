"""
Sinh chủ đề Mầm non (Mảng A, bài 4 bước + thư viện nghe) từ tools/gen/preschool/topics.txt.
Chạy: python3 tools/gen/preschool.py → content/preschool/k-<slug>/{pack,lesson,words,listening}.json + app/modules/m09-kinder/topics.gen.ts
Định dạng:
  ## id | English | Tiếng Việt | emoji | slug        (slug "keep:<pack>" = giữ gói cũ)
  W: word=nghĩa=emoji; ...                    (6–8 từ)
  R: Câu nói theo=emoji; ...                  (4–5 câu nhại)
  T: emoji|Lệnh vận động|jump/fly/swim/waddle/clap/spin; ...   (4 lệnh)
  N: emoji | số | câu hỏi đếm
  S: câu hỏi | lời Việt | ngăn 0 / ngăn 1 | emoji:0, emoji:1, ...
  C: lời bài chant / ...
  Y: tên truyện | lời truyện
  P: gợi ý "Bố mẹ chơi cùng con"
"""
import json, os, random, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:36] or 'x'


def parse(path):
    out, cur = [], None
    for raw in open(path, encoding='utf-8'):
        line = raw.rstrip('\n')
        if not line.strip() or line.startswith('#!'):
            continue
        if line.startswith('## '):
            i, en, vi, e, sl = [x.strip() for x in line[3:].split('|')]
            cur = {'id': i, 'en': en, 'vi': vi, 'emoji': e, 'slug': sl}
            out.append(cur)
            continue
        k, _, v = line.partition(':')
        cur[k.strip()] = v.strip()
    return out


STEP_CUES = {'listen': "Let's listen!", 'repeat': 'Say it with me!', 'move': "Let's move!", 'play': "Let's play!"}


def build(t):
    pid = 'k-' + t['slug']
    rnd = random.Random(pid)
    tts = []

    def say(text, voice='narrator', speed=None, name=None, pause=None):
        f = 'audio/' + (name or slug(text)) + '.mp3'
        if not any(x['file'] == f for x in tts):
            d = {'file': f, 'text': text, 'voice': voice}
            if speed:
                d['speed'] = speed
            if pause:
                d['pause'] = pause
            tts.append(d)
        return f

    # Lời gọi cho bé chưa biết đọc: chạm chủ đề nghe tên, chạm bước nghe tên bước.
    say(t['en'] + '!', voice='pu', speed=0.8, name='title')
    for k, cue in STEP_CUES.items():
        say(cue, voice='pu', speed=0.8, name='step-' + k)
    say('Super! You did it!', voice='pu', speed=0.8, name='done')

    W = []
    for it in t['W'].split(';'):
        w, vi, e = [x.strip() for x in it.split('=')]
        W.append({'id': slug(w), 'en': w, 'vi': vi, 'img': e, 'audio': say(w, speed=0.8, name='w-' + slug(w)), 'tags': [t['id']]})
    E = {w['en']: w['img'] for w in W}
    names = [w['en'] for w in W]
    listen = [{'id': 'fl-' + w['id'], 'type': 'flashcard', 'word': w['en'], 'vi': w['vi'], 'img': w['img'], 'audio': w['audio']} for w in W]
    repeat = []
    for i, it in enumerate(t['R'].split(';')):
        s, e = [x.strip() for x in it.split('=')]
        repeat.append({'id': f'sp-{i + 1}', 'type': 'speak', 'prompt': 'Say it!', 'say': s, 'audio': say(s, voice='narrator' if i % 2 == 0 else 'sam', name=f's{i + 1}'), 'img': e})
    tpr = []
    for i, it in enumerate(t['T'].split(';')):
        e, text, mv = [x.strip() for x in it.split('|')]
        tpr.append({'id': f't-{i + 1}', 'emoji': e, 'text': text, 'audio': say(text, voice='pu' if i % 2 == 0 else 'sam', name=f't{i + 1}'), 'move': mv})

    def pick(w, n):
        o = [x for x in names if x != w]
        rnd.shuffle(o)
        opts = o[:n - 1] + [w]
        rnd.shuffle(opts)
        return opts

    play = []
    for i, w in enumerate([names[1], names[-1]]):
        opts = pick(w, 3 if i == 0 else 2)
        play.append({'id': f'pl-{len(play) + 1}', 'type': 'listen', 'audio': 'audio/w-' + slug(w) + '.mp3', 'choices': [{'img': E[o]} for o in opts], 'answer': opts.index(w)})
    w = names[2]
    opts = pick(w, 3)
    q = f'Where is the {w}?'
    play.append({'id': f'pl-{len(play) + 1}', 'type': 'choice', 'prompt': q, 'promptVi': f'{W[2]["vi"].capitalize()} đâu?', 'audio': say(q, voice='pu', name='q-where'),
                 'choices': [{'img': E[o]} for o in opts], 'answer': opts.index(w)})
    play.append({'id': f'pl-{len(play) + 1}', 'type': 'match', 'prompt': 'Match!', 'pairs': [{'left': {'img': E[x]}, 'right': x, 'audio': 'audio/w-' + slug(x) + '.mp3'} for x in names[3:6]]})
    e, n, cq = [x.strip() for x in t['N'].split('|')]
    n = int(n)
    play.append({'id': f'pl-{len(play) + 1}', 'type': 'count', 'prompt': cq, 'promptVi': 'Đếm xem có mấy?', 'audio': say(cq, voice='sam', name='q-count'),
                 'thing': e, 'n': n, 'choices': sorted({max(1, n - 1), n, n + 1})})
    sq, svi, bins, items = [x.strip() for x in t['S'].split('|')]
    play.append({'id': f'pl-{len(play) + 1}', 'type': 'sort', 'prompt': sq, 'promptVi': svi, 'audio': say(sq, voice='sam', name='q-sort'),
                 'bins': [b.strip() for b in bins.split('/')],
                 'items': [{'img': a.split(':')[0].strip(), 'bin': int(a.split(':')[1])} for a in items.split(',')]})

    lesson = {'id': pid, 'strand': 'A', 'level': 'k', 'title': t['en'], 'titleVi': t['vi'], 'emoji': t['emoji'], 'parentTip': t['P'],
              'steps': [
                  {'kind': 'listen', 'title': 'Listen', 'vi': 'Nghe', 'activities': listen},
                  {'kind': 'repeat', 'title': 'Say it', 'vi': 'Nhại theo', 'activities': repeat},
                  {'kind': 'move', 'title': 'Move', 'vi': 'Vận động', 'tpr': tpr},
                  {'kind': 'play', 'title': 'Play', 'vi': 'Chơi', 'activities': play}]}
    chant = '\n'.join(x.strip() for x in t['C'].split('/'))
    ytitle, ytext = [x.strip() for x in t['Y'].split('|', 1)]
    tracks = [
        {'id': 'ch-song', 'title': f"{t['en']} Chant", 'titleVi': f"Chant {t['vi'].lower()}", 'audio': say(chant, speed=0.72, name='l-chant', pause=0.8), 'level': 1},
        {'id': 'ch-words', 'title': f"{t['en']} Words", 'titleVi': f"Từ chủ đề {t['vi'].lower()}", 'audio': say('\n'.join(f'{x}. {x}.' for x in names), speed=0.75, name='l-words', pause=0.9), 'level': 1},
        {'id': 'ch-move', 'title': "Let's Move", 'titleVi': 'Vận động theo lệnh', 'audio': say('\n'.join([x['text'] for x in tpr] + ['Well done!']), voice='pu', speed=0.8, name='l-move', pause=1.5), 'level': 1},
        {'id': 'st-story', 'title': f'{ytitle} (story)', 'titleVi': 'Truyện ngắn', 'audio': say(ytitle + '.\n' + '\n'.join(re.split(r'(?<=[.!?])\s+', ytext.strip())), speed=0.75, name='l-story', pause=0.6), 'level': 2},
    ]
    pack = {'id': pid, 'strand': 'A', 'level': 'k', 'title': t['en'], 'titleVi': t['vi'], 'version': '0.1.0', 'sources': ['vk-self-001', 'kokoro-82m'],
            'note': f"Chủ đề {t['vi']} theo Thông tư 50 (lĩnh vực làm quen tiếng Anh tự chọn). Hình: emoji. Lời, chant, truyện tự soạn. Giọng: Kokoro-82M.",
            'tts': tts}
    out = os.path.join(ROOT, 'content', 'preschool', pid)
    os.makedirs(out, exist_ok=True)
    for name, data in (('pack', pack), ('lesson', lesson), ('words', W), ('listening', tracks)):
        json.dump(data, open(os.path.join(out, name + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return pid, len(tts)


def main():
    rows, total = [], 0
    for t in parse(os.path.join(os.path.dirname(__file__), 'preschool', 'topics.txt')):
        if t['slug'].startswith('keep:'):
            pack = t['slug'][5:]
        else:
            pack, n = build(t)
            total += n
        rows.append({'id': t['id'], 'en': t['en'], 'vi': t['vi'], 'emoji': t['emoji'], 'pack': pack})
    ts = ('/** Sinh tự động bởi tools/gen/preschool.py — đừng sửa tay. Chủ đề Mầm non theo Thông tư 50. */\n'
          'export const TOPIC_DATA: { id: string; en: string; vi: string; emoji: string; pack?: string }[] = '
          + json.dumps(rows, ensure_ascii=False, indent=1) + ';\n')
    open(os.path.join(ROOT, 'app', 'modules', 'm09-kinder', 'topics.gen.ts'), 'w', encoding='utf-8').write(ts)
    print(len(rows), 'chủ đề, tts', total)


if __name__ == '__main__':
    main()
