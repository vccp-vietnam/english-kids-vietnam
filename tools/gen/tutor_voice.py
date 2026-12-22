#!/usr/bin/env python3
"""Thầy Mía 2.0: liệt kê mọi câu thầy nói (từ dữ liệu Unit + mã talk.ts, unit-talk.ts), khai vào "tts" của từng gói để tools/tts.py
đọc bằng giọng nam 'mia'. Mỗi câu đơn là một file v/<mã>.mp3 (mã = FNV-1a của câu, khớp voice.ts); tools/pack.mjs dồn thành v.bin + v.json.
Câu dùng chung nằm ở gói tutor-brain. Chạy: python3 tools/gen/tutor_voice.py (tutor_unit.py tự gọi)."""
import glob, json, os, re, itertools

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
T = os.path.join(ROOT, 'content/tutor')
VERSION = '0.2.0'


def split(s):
    """Tách câu như voice.ts."""
    s = re.sub(r'([.!?]["”\']?)\s+(?=["“A-Z0-9])', r'\1\n', s).replace(': ', ':\n')
    return [x for x in re.sub(r'\b(Mrs?)\.\n', r'\1. ', s).split('\n') if x.strip()]


def key(s):
    s = re.sub(r'[.!:,]+$', '', s.lower())  # "Yes!" và "Yes." dùng chung một file
    h = 0x811c9dc5
    for b in s.encode('utf8'): h = ((h ^ b) * 0x01000193) & 0xffffffff
    return f'{h:08x}'


# ---- chia động từ: giống ingOf / sOf trong understand.ts ----
def ing(v):
    if v.endswith('ie'): return v[:-2] + 'ying'
    if re.search(r'[^aeiou]e$', v): return v[:-1] + 'ing'
    if re.fullmatch('run|swim|jog|get|sit|chat|shop|skip|nap|hug|cut|put|hit|win|plan|knit', v): return v + v[-1] + 'ing'
    return v + 'ing'
def es(v):
    if v == 'have': return 'has'
    if re.search(r'(s|x|z|ch|sh|o)$', v): return v + 'es'
    if v.endswith('y') and v[-2] not in 'aeiou': return v[:-1] + 'ies'
    return v + 's'
def first(s, f): return re.sub(r'^[A-Za-z]+', lambda m: f(m[0]), s)
cap = lambda s: s[:1].upper() + s[1:]
your = lambda s: re.sub(r'\bmy\b', 'your', s)


def plain(s): return re.sub(r'[.!:,]+$', '', s.lower())


def common():
    """Lời cố định viết trong mã: mọi chuỗi 'tiếng Anh|tiếng Việt' và en: '…' không ghép biến."""
    out = []
    for f in ('talk.ts', 'unit-talk.ts'):
        src = open(os.path.join(ROOT, 'app/modules/m18-tutor/local', f), encoding='utf8').read()
        for m in re.finditer(r"""'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`([^`$\n]*)`""", src):
            s = next(x for x in m.groups() if x is not None).replace("\\'", "'")
            if '|' in s and re.match(r'[A-Z]', s) and ' ' in s + ' ' and not re.search(r'[\\^]', s): out.append(s.split('|')[0])
            elif re.search(r"en: ?$", src[max(0, m.start() - 5):m.start()]): out.append(s)
        out += ['OK!', 'Good choice!', "Let's see!"]
    return [x for x in out if x.isascii()] + ['Hello!', 'Hello again!', 'Goodbye!', 'See you next time.', 'I am Mr. Mia.', 'Good word.', 'Now listen to my question.']


def unit(d):
    o = []
    def walk(x, k=''):
        if isinstance(x, list): [walk(y, k) for y in x]
        elif isinstance(x, dict):
            if 'en' in x and 'vi' in x and k != 'opts' and '{' not in x['en']: o.append(x['en'])
            for kk, y in x.items(): walk(y, kk)
    walk(d)
    top, acts = d['topic'], {a['id']: a for a in d['acts']}
    o += [f"Let's talk about {top}!", f'But today we talk about {top}.', f'But I only talk about {top} today.', f"Story time! {d['story']['title']}."]
    o += [f['a'].split('|')[0] for f in d['faq']]
    for a in d['acts']:
        s = a['say']
        o += [a[k] for k in ('c', 'q', 'yes', 'no') if a.get(k)] + [f'In English: {s}.']
        if a.get('what'): o.append(f"{cap(s)}: {a['what']}.")
    for p in d['story']['pages'].values():
        o += [f"I choose for you: {x['en']}" for x in p.get('opts', [])]
    beats = 'beats' in d
    for r in d['riddles']:
        s = acts[r['a']]['say']
        o += [f'The answer is: {s}!', cap(s if beats else first(s, ing)) + '!']
    if beats:
        for b in d['beats']:
            for a in d['acts']:
                if b.get('cat') != a['cat']: continue
                o += [b['say'].replace('{a}', a['say'])]
                if b.get('you'): o.append('Last time you told me: ' + b['you']['en'].replace('{a}', a['say']))
        o += [cap(a['say']) + '!' for a in d['acts']]
    else:
        me = d['me']; o += [me[k].split('|')[0] for k in ('free', 'weekend', 'like', 'no')] + ['Yes, I do!']
        o += [f"I {acts[i]['say']} {f}." for i, f in me['freq'].items()]
        o += [f"{c['c']}" for c in d['cats'].values()] + ['Tell me more: what do you do?']
        for a in d['acts']:
            s, g, h = your(a['say']), your(first(a['say'], ing)), your(first(a['say'], es))
            fill = lambda t: t.replace('{say}', s).replace('{ing}', g).replace('{Ing}', cap(g)).replace('{he}', h)
            o += [f'You {s}!', f'Oh, you {s}, too!', f'Do you still {s}?', f"I {a['say']} in my free time.", f'Last time you told me: you {s}.', f'Your mom {h}.']
            o += [fill(l['en']) for g2 in (*d['ask'].values(), *[v for v in d['freq'].values()], *d['who'].values(), *d['why'].values(), d['never'], d['family'], d['tellOk']) for l in g2 if '{' in l['en']]
    return o


def main():
    com = {plain(x): x for s in common() for x in sorted(split(s))}
    def write(dirname, lines):
        keys = {key(x): cap(x if x[-1] in '.!?”"' else x.rstrip(':,') + '.') for x in lines.values()}
        assert len(keys) == len(lines), 'trùng mã câu'
        p = os.path.join(T, dirname)
        pj = os.path.join(p, 'pack.json'); m = json.load(open(pj, encoding='utf8'))
        m['version'] = VERSION; m['bundle'] = 'v'; m['tts'] = [{'file': f'v/{k}.mp3', 'text': keys[k], 'voice': 'mia'} for k in sorted(keys)]
        if 'kokoro' not in m['sources'] and dirname: m['sources'] = [*m['sources'], *[x for x in KOKORO if x not in m['sources']]]
        open(pj, 'w', encoding='utf8').write(json.dumps(m, ensure_ascii=False, indent=1) + '\n')
        for f in glob.glob(os.path.join(p, 'v/*.mp3')):  # câu đã bỏ thì xóa tiếng cũ
            if os.path.basename(f)[:-4] not in keys: os.remove(f)
        print(dirname, len(lines), end=' · ')
        return sum(map(len, lines))
    n, c = len(com), write('brain', com)
    for f in sorted(glob.glob(os.path.join(T, 'g*/tutor.json'))):
        s = {plain(x): x for l in unit(json.load(open(f, encoding='utf8'))) for x in split(l)}
        s = {k: x for k, x in s.items() if k not in com}
        assert not [x for x in s if '{' in x], [x for x in s if '{' in x]
        n += len(s); c += write(os.path.basename(os.path.dirname(f)), s)
    print(f'Lời thầy: {n} câu, {c} chữ, khoảng {c / 13 / 60:.0f} phút')


KOKORO = [l.split(',')[0] for l in open(os.path.join(ROOT, 'content/sources.csv'), encoding='utf8') if 'okoro' in l.split(',')[0].lower()]
if __name__ == '__main__': main()
