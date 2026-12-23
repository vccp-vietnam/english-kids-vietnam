"""Soát đầu/cuối cụm từ và câu (tạm): tiếng thừa hoặc sai âm ở rìa; Whisper nghe lại câu có điểm cũ thấp/chưa có."""
import sys, json, re, os, glob
sys.path[:0] = ['tools', 'tools/qa']
import words as W, tts_qa
from tts import fingerprint, normalize, is_word
VOW = set('iː ɪ ɛ æ ɑː ɔː ʌ ə ʊ uː ɚ ɜː eɪ aɪ aʊ oʊ ɔɪ i ɐ ᵻ'.split())
def jobs():
    U = {}
    for pj in sorted(glob.glob('content/**/pack.json', recursive=True)):
        d = os.path.dirname(pj); m = json.load(open(pj, encoding='utf-8'))
        for t in m.get('tts', []):
            t = dict(t, level=m.get('level')); f = os.path.join(d, t['file'])
            if is_word(t) or 'sound' in t or not os.path.exists(f) or re.search(r'(.)\1\1|brr', t['text'].lower()): continue
            U.setdefault(fingerprint(t) + ('p' if '/phonics/' in f else ''), (t, []))[1].append(f)
    return U
def want(ear, t):
    out = []
    for seg in re.split(r'(\[[^\]]+\]\(/[^)]+/\))', normalize(t['text'].replace('\n', ' '), t['voice'])):
        m = re.fullmatch(r'\[[^\]]+\]\(/([^)]+)/\)', seg)
        out += [p for p in ear.misaki(m.group(1)) if p in ear.v] if m else ear.ipa(seg) if re.search(r'\w', seg) else []
    return out
def edges(ear, lp, w):
    t = ear.t; C = [(w, 'ok')]
    for p in W.PHONES:
        if p not in ear.v: continue
        if not W.same(p, w[0]):
            C += [([p] + w, f'chen {p}@đầu'), ([p] + w[1:], f'thay {w[0]}→{p}@đầu')]
        if not W.same(p, w[-1]): C.append((w + [p], f'chen {p}@cuối'))
    C += [(['ð', 'ə'] + w, 'chen ðə@đầu'), (w[1:], f'mất {w[0]}@đầu')]
    T = lp.shape[0]; ids = [[ear.v[p] for p in c] for c, _ in C]
    ll = -t.nn.functional.ctc_loss(lp[:, None].expand(T, len(C), lp.shape[1]), t.tensor(sum(ids, [])), t.full((len(C),), T), t.tensor([len(i) for i in ids]), blank=ear.blank, reduction='none')
    R = {}
    for side in ('đầu', 'cuối'):
        b = max((float(ll[j]), C[j][1]) for j in range(1, len(C)) if C[j][1].endswith(side))
        R[side] = [round(float(ll[0]) - b[0], 2), b[1]]
    return R['đầu'] + R['cuối'] + [round(float(ll[0]) / len(w), 2)]
def judge(ear, wh, f, t, old=None):
    w = want(ear, t); lp = ear.logp(W.load(f)); e = edges(ear, lp, w) if len(w) > 1 else [0, '', 0, '', 0]
    txt = tts_qa.norm(re.sub(r'\n', ' ', t['text']))
    if old and old[1] >= .9: s, got = old[1], old[2]
    else:
        got = tts_qa.norm(wh.hear(f, 'small.en')); s = tts_qa.match(txt, got)
    return e + [s, got, ear.free(lp)[:60]]
if __name__ == '__main__':
    i, n = map(int, sys.argv[1].split('/'))
    ear = W.Ear(); wh = W.Whisper(ear); U = jobs(); sc = json.load(open('tools/qa/scores.json')); R = {}
    for k in list(U)[i::n]:
        t, fs = U[k]; o = sc.get(fs[0]); o = o if o and o[0] == fingerprint(t) else None
        try: R[k] = [t['text'], t['voice'], fs[0], *judge(ear, wh, fs[0], t, o)]
        except Exception as x: print('LỖI', fs[0], x, flush=True)
        if len(R) % 100 == 0: print(len(R), flush=True); json.dump(R, open(f'tools/tmp/out/phr-{i}.json', 'w'), ensure_ascii=False, indent=0)
    json.dump(R, open(f'tools/tmp/out/phr-{i}.json', 'w'), ensure_ascii=False, indent=0)
