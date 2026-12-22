"""Lượt cuối (tạm) cho từ cứng đầu: nhiều câu dẫn, dấu, tốc độ, trộn giọng; phải qua cả hai bộ tai mới nhận."""
import sys, json, time, re
sys.path.insert(0, 'tools/qa')
import words as W
from tts import *
i, n = map(int, sys.argv[1].split('/'))
A = W.Ear(); wh = W.Whisper(A)
W.MODEL = 'facebook/wav2vec2-xlsr-53-espeak-cv-ft'; B = W.Ear()
J = W.jobs(); T = [k for k in json.load(open('tools/tmp/hard.json')) if k in J][i::n]
R = {}
def edge(err): return bool(re.match(r'chen \S+@0$|thay [^iɪɛæɑɔʌəɐʊuɚɜeaoᵻ]\S*→\S+@0$', err))
def both(p, t):
    a = W.judge(A, wh, p, t); ws = B.wants(t['text'], t['voice'])
    b = max(B.score(B.logp(W.load(p)), w) for w in ws)
    clean = not (b[0] < -1 and edge(b[2])) and b[0] > -5
    big = a[0] == 'ok' and clean and wh.ok_big(p, t, ws)
    return (a[0] == 'ok') + clean + bool(big), min(a[2], 2) + min(b[0], 2), a, [b[0], b[2]]
def ok_big(p, t, ws):
    h = wh.hear; wh.hear = lambda q, s: h(q, 'large-v3-turbo')
    try: return wh.ok(p, W.plain(t['text']).strip('.!?'), ws)[0]
    finally: wh.hear = h
wh.ok_big = ok_big
from kokoro import KPipeline
pipe = KPipeline(lang_code='a')
MIX = {'af_heart': 'af_heart,af_bella', 'am_michael': 'am_michael,am_fenrir'}
EX = {'af_heart': ['af_bella', 'af_nicole', 'af_sarah'], 'am_michael': ['am_puck']}
for k in T:
    t, fs = J[k]; t0 = time.time()
    v, sp = VOICES[t['voice']]; sp = t.get('speed', sp)
    best = both(fs[0], t); how, keep = 'cũ', None
    txt = normalize(t['text'], t['voice']).rstrip('.!?')
    plans = [(v, L, d, m) for d in (0, .12, .22) for m in '.!' for L in LEAD_INS] + [(x, L, d, '.') for x in EX.get(v, []) for d in (0, .12) for L in LEAD_INS[:3]] + [(MIX.get(v, v), L, d, '.') for d in (0, .12, .2) for L in LEAD_INS[:4]]
    for vo, L, d, m in plans:
        if best[0] == 3 and best[1] > 1.5 or time.time() - t0 > 600: break
        x = read_word(pipe, txt + m, vo, min(1.1, sp + d), L)
        if x is None or not .25 * SR < len(x) < 2.5 * SR: continue
        p = f'/tmp/h{i}.mp3'; W.write(x, t, [p]); r = both(p, t)
        if r[:2] > best[:2]: best, how, keep = r, f'{L} {min(1.1, sp + d):.2f}{m} {vo}', x
    if keep is not None: W.write(keep, t, fs)
    R[k] = [*best[2], how]; R[k][0] = 'ok' if best[0] == 3 else 'doubt'
    print(best[0], *R[k], best[3], round(time.time() - t0), sep=' | ', flush=True)
    W.save(R, f'tools/qa/words-{i}.json')
