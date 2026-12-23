#!/usr/bin/env python3
"""Dựng đề kiểm tra 4 kỹ năng: tools/gen/exam/<lớp>-test<k>.txt → content/english/<lớp>-test<k>/{exam,pack}.json.
Mỗi đề: L: câu đọc | hình hình hình | đáp án(0-2) ×5 · P: đoạn đọc · R: câu hỏi | a / b / c | đáp án ×5
Viết: WT: từ | hình | nghĩa · WF: câu ___ | từ | hình | nghĩa (×2) · WA: câu ___ | ý 1, ý 2, ý 3 · WL: từ | hình | nghĩa
Nói: SR: câu đọc to · SQ: câu hỏi | khung ___ | ý 1, ý 2, ý 3 (×2)"""
import glob, json, os, re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
VOICES = ['narrator', 'pu', 'sam']


def block(g, k):
    n = 4 if g in ('g1', 'g2') else 5
    return (k - 1) * n + 1, k * n


def build(path):
    pid = os.path.basename(path)[:-4]
    g, k = pid.split('-test')
    k = int(k)
    a, b = block(g, k)
    spec = {}
    for line in open(path, encoding='utf-8'):
        if ':' in line and not line.startswith('#'):
            key, _, v = line.partition(':')
            spec.setdefault(key.strip(), []).append(v.strip())
    need = {'L': 5, 'P': 1, 'R': 5, 'WT': 1, 'WF': 2, 'WA': 1, 'WL': 1, 'SR': 1, 'SQ': 2}
    for key, n in need.items():
        if len(spec.get(key, [])) != n:
            raise SystemExit(f'{pid}: cần {n} dòng {key}, có {len(spec.get(key, []))}')
    cut = lambda s, sep='|': [x.strip() for x in s.split(sep)]
    tts = []

    def say(name, text, voice='narrator'):
        tts.append({'file': f'audio/{name}.mp3', 'text': text, 'voice': voice, 'speed': 0.8})
        return f'audio/{name}.mp3'

    def answer(ch, ans, where):
        if len(ch) != 3 or len(set(ch)) != 3 or not 0 <= int(ans) < 3:
            raise SystemExit(f'{pid}: {where} cần 3 lựa chọn khác nhau, đáp án 0–2: {ch} {ans}')
        return int(ans)

    L = []
    for i, s in enumerate(spec['L']):
        text, imgs, ans = cut(s)
        imgs = imgs.split()
        L.append({'id': f't-l{i + 1}', 'type': 'listen', 'prompt': 'Listen and choose.', 'promptVi': 'Nghe rồi chọn hình đúng (được nghe lại 1 lần).', 'replays': 1,
                  'audio': say(f'l{i + 1}', text, VOICES[i % 3]), 'choices': [{'img': x} for x in imgs], 'answer': answer(imgs, ans, f'L{i + 1}')})
    R = []
    for i, s in enumerate(spec['R']):
        ask, ch, ans = cut(s)
        ch = cut(ch, '/')
        R.append({'id': f't-r{i + 1}', 'type': 'choice', 'prompt': ask, 'promptVi': 'Đọc đoạn văn rồi chọn.', 'audio': say(f'r{i + 1}', ask), 'passage': spec['P'][0],
                  'choices': [{'text': c} for c in ch], 'answer': answer(ch, ans, f'R{i + 1}')})
    W = []

    def write(prompt, hint, word, **kw):
        if '___' not in kw.get('frame', '___'):
            raise SystemExit(f'{pid}: câu khung thiếu ___: {kw["frame"]}')
        W.append({'id': f't-w{len(W) + 1}', 'type': 'write', 'mode': kw.pop('mode', 'type'), 'prompt': prompt, 'promptVi': hint, 'word': word, **kw})
    w, img, vi = cut(spec['WT'][0])
    write('Look and write.', 'Nhìn hình, viết từ.', w, img=img, vi=vi)
    frame, w, img, vi = cut(spec['WF'][0])
    write('Write the missing word.', 'Điền từ còn thiếu.', w, frame=frame, img=img, vi=vi)
    frame, opts = cut(spec['WA'][0])
    opts = cut(opts, ',')
    write('Write about you.', 'Viết câu về chính con, chọn một ý bên dưới.', opts[0], frame=frame, accept=opts)
    w, img, vi = cut(spec['WL'][0])
    write('Spell the word.', 'Ghép chữ thành từ.', w, mode='letters', img=img, vi=vi)
    frame, w, img, vi = cut(spec['WF'][1])
    write('Write the missing word.', 'Điền từ còn thiếu.', w, frame=frame, img=img, vi=vi)
    S = [{'id': 't-s1', 'type': 'speak', 'silent': True, 'prompt': 'Read aloud.', 'promptVi': 'Con tự đọc to câu này.', 'say': spec['SR'][0]}]
    for i, s in enumerate(spec['SQ']):
        ask, frame, opts = cut(s)
        opts = cut(opts, ',')
        full = [frame.replace('___', o) for o in opts]
        S.append({'id': f't-s{i + 2}', 'type': 'speak', 'prompt': ask, 'promptVi': 'Con trả lời câu hỏi.', 'audio': say(f's{i + 2}', ask),
                  'say': full[0], 'accept': full[1:], 'frame': frame, 'bank': opts})
    part = lambda key, icon, title, vi, acts: {'key': key, 'icon': icon, 'title': title, 'vi': vi, 'activities': acts}
    exam = {'id': pid, 'grade': g, 'k': k, 'units': f'{a}–{b}', 'parts': [
        part('listening', '🎧', 'Listening', 'Nghe', L), part('reading', '📖', 'Reading', 'Đọc', R),
        part('writing', '✏️', 'Writing', 'Viết', W), part('speak', '🎤', 'Speaking', 'Nói', S)]}
    pack = {'id': pid, 'strand': 'B', 'level': g, 'title': f'Test {k} · Units {a}–{b}', 'titleVi': f'Lớp {g[1]} · Kiểm tra Unit {a}–{b}', 'version': '0.1.0',
            'sources': ['vk-self-001', 'kokoro-82m'], 'note': 'Đề kiểm tra 4 kỹ năng, tự soạn (không chép sách).', 'tts': tts}
    out = os.path.join(ROOT, 'content', 'english', pid)
    os.makedirs(out, exist_ok=True)
    for f, x in (('exam.json', exam), ('pack.json', pack)):
        json.dump(x, open(os.path.join(out, f), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return pid


if __name__ == '__main__':
    done = [build(p) for p in sorted(glob.glob(os.path.join(ROOT, 'tools', 'gen', 'exam', '*.txt')))]
    print(len(done), 'đề:', ' '.join(done))
