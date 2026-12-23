"""Hội đồng cho 12 từ chưa chắc (tạm): nhiều giọng/câu dẫn/tốc độ; chấm bằng 2 máy âm, so cặp từ dễ lẫn, đo formant nguyên âm; giữ 6 bản tốt nhất mỗi từ."""
import sys, json, re, os
sys.path[:0] = ['tools', 'tools/qa']
import numpy as np, parselmouth
import words as W
from tts import *
i, n = map(int, sys.argv[1].split('/'))
RIVAL = {'chick': ['check', 'cheek', 'chuck'], 'wall': ['while', 'wow', 'well', 'whale'], 'eagle': ['ego', 'legal', 'eager'], 'the': ['they', 'though', 'da'], 'gram': ['graham', 'grim', 'grand'],
         'hundredths': ['hundreds', 'hundred'], 'p.e': ['p v', 'p', 'p a'], 'nis': ['ness', 'neese', 'nus'], 'hue': ['who', 'hooey', 'way'], 'hot': ['hut', 'hat', 'heart'], 'skip': ['skipper', 'scape', 'skep'], 'nuts': ['nut', 'knots', 'nets']}
J = W.jobs(); D = json.load(open(W.OUT)); R = json.load(open(W.REVIEWED))
T = {}
for k, v in D.items():
    if 'CHƯA CHẮC' in R.get(k, ''): T.setdefault((v[1].lower(), J[k][0]['voice']), []).append(k)
T = sorted(T.items())[i::n]
A = W.Ear(); W.MODEL = 'facebook/wav2vec2-xlsr-53-espeak-cv-ft'; B = W.Ear()
from kokoro import KPipeline
pipe = KPipeline(lang_code='a')
def ll(ear, lp, seqs):
    t = ear.t; ids = [[ear.v[p] for p in s] for s in seqs]; n = lp.shape[0]
    return (-t.nn.functional.ctc_loss(lp[:, None].expand(n, len(ids), lp.shape[1]), t.tensor(sum(ids, [])), t.full((len(ids),), n), t.tensor([len(x) for x in ids]), blank=ear.blank, reduction='none')).tolist()
def formant(p):
    s = parselmouth.Sound(p); f = s.to_formant_burg(maximum_formant=5500); pt = s.to_pitch(); e = s.to_intensity()
    ts = [t for t in np.arange(.1, s.duration - .1, .01) if pt.get_value_at_time(t) > 0 and e.get_value(t) > e.values.max() - 12]
    return [round(float(np.nanmedian([f.get_value_at_time(k, t) for t in ts[len(ts) // 4: 3 * len(ts) // 4 + 1]]))) for k in (1, 2)] if ts else None
os.makedirs('tools/tmp/out/x', exist_ok=True); O = {}
def panel(p, t, name):
    o = []
    for ear in (A, B):
        ws = ear.wants(t['text'], t['voice']); lp = ear.logp(W.load(p)); s = max(ear.score(lp, w) for w in ws)
        rv = [r for r in map(ear.ipa, RIVAL[name]) if r and r not in ws]; g = max(ll(ear, lp, ws)); r = ll(ear, lp, rv)
        o += [s[0], s[2], round(g - max(r), 2), RIVAL[name][int(np.argmax(r))] if len(rv) == len(RIVAL[name]) else '', ear.free(lp)]
    return o + [formant(p)]
for (name, voice), ks in T:
    t, fs = J[ks[0]]; C = [(panel(fs[0], t, name), 'cũ', None)]
    main, sp = VOICES[voice]; sp = t.get('speed', sp)
    vs = [main] + (['af_bella', 'af_sarah', 'af_kore', 'af_aoede', 'af_nova', 'af_river', 'af_jessica', 'af_heart,af_bella', 'af_heart,af_sarah', 'af_heart,af_kore'] if main.startswith('af') else ['am_fenrir', 'am_adam', 'am_eric', 'am_liam', 'am_onyx', 'am_michael,am_fenrir', 'am_michael,am_eric'])
    txt = normalize(t['text'], voice).rstrip('.!?')
    for v in vs:
        for L in LEAD_INS + ['One more time...', 'Repeat after me:', 'My favorite word is...']:
            for d in ((0, .12, .24) if v == main else (0, .15)):
                try: x = read_word(pipe, txt + '.', v, min(1.1, sp + d), L)
                except Exception as e: print(e); continue
                if x is None or not .2 * SR < len(x) < 2.2 * SR: continue
                p = f'/tmp/x{i}.mp3'; W.write(x, t, [p]); C.append((panel(p, t, name), f'{L} {min(1.1, sp + d):.2f} {v}', x))
    val = lambda o: min(o[0], 2) + min(o[5], 2) + min(o[2], 4) / 2 + min(o[7], 4) / 2
    best = sorted(C[1:], key=lambda c: -val(c[0]))[:6]; mine = sorted([c for c in C[1:] if c[1].endswith(' ' + main)], key=lambda c: -val(c[0]))[:3]
    O[f'{name}|{voice}'] = dict(keys=ks, n=len(C), old=[round(val(C[0][0]), 2), *C[0][0]], top=[])
    for j, c in enumerate(best + mine):
        p = f"tools/tmp/out/x/{name.replace('.', '')}-{voice}-{j}.mp3"; W.write(c[2], t, [p]); O[f'{name}|{voice}']['top'].append([p, c[1], round(val(c[0]), 2), *c[0]])
    print(name, voice, json.dumps(O[f'{name}|{voice}'], ensure_ascii=False, indent=0), flush=True)
    json.dump(O, open(f'tools/tmp/out/expert-{i}.json', 'w'), ensure_ascii=False, indent=0)
