"""Chọn lần đọc tốt nhất của từng câu, thêm tiếng động (tự tổng hợp, không lấy nguồn ngoài), ghép thành một tập."""
import glob, json, os, re, subprocess, sys
import numpy as np
from script import SCENES, LINES, say
SR = 24000; rng = np.random.default_rng(3)
def load(f):
    r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,loudnorm=I=-18:TP=-2', '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()
T = lambda d: np.arange(int(d * SR)) / SR
def shift(a, r): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'asetrate={int(SR * r)},aresample={SR},atempo={1 / r}', '-f', 'f32le', '-'], input=a.astype('<f4').tobytes(), capture_output=True, check=True).stdout, np.float32).copy()
def sweep(f, d, dec): return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-T(d) * dec)
def fx(k):
    if k == 'boing': t = T(.8); return .35 * sweep(180 + 90 * np.sin(2 * np.pi * 11 * t) * np.exp(-3 * t) + 160 * t, .8, 4)
    if k == 'clang': t = T(1.0); return .22 * sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(523, 5), (1370, 6), (2210, 8), (3480, 11)])
    if k == 'pop': t = T(.16); return .7 * sweep(250 + 900 * t / .16, .16, 14)
    if k == 'zip': t = T(.45); n = rng.standard_normal(len(t)); return np.concatenate([.10 * n * (t / .45) ** 2 + .18 * sweep(400 + 2600 * (t / .45) ** 2, .45, 0) * (t / .45), .5 * rng.standard_normal(700) * np.exp(-np.arange(700) / 120)])
    if k == 'drip': return np.concatenate([np.pad(.35 * sweep(f + 500 * T(.09) / .09, .09, 25), (0, int(.2 * SR))) for f in (900, 1100, 850)])
    if k == 'run':
        o = np.zeros(int(1.1 * SR))
        for n in range(7):
            s = int(n * .14 * SR); w = T(.06); o[s:s + len(w)] += (.4 - .045 * n) * np.sin(2 * np.pi * (120 + 20 * (n % 2)) * w) * np.exp(-w * 60)
        return o
def norm(s): return re.sub(r'[^a-z0-9 ]', '', s.lower().replace('-', ' ')).split()
def wer(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))
NAMES = {'minh', 'min', 'mins', 'men', 'nam', 'nams', 'nahm', 'nom', 'noms', 'bao', 'bow', 'ngoc', 'nawk', 'knock', 'nock', 'hai', 'high', 'hi', 'anh', 'ahn', 'an', 'on', 'khoa', 'kwah', 'quah', 'qua', 'ti', 'tee', 'tis', 'tees', 't', 'ts', 'mai', 'my', 'vu','voo','vus','voos','metres', 'meters'}
def save(y, f, br):
    r = np.clip(y, -1, 1).astype('<f4').tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'alimiter=limit=0.9', '-b:a', br, f], input=r, check=True)
if __name__ == '__main__':
    OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
    S = {}
    for f in glob.glob('out/score-*.json'): S.update(json.load(open(f)))
    FORCE = json.load(open('out/pick.json')) if os.path.exists('out/pick.json') else {}
    by = {}
    for k, v in S.items():
        if v['f0']: by.setdefault(k.split('-')[1], []).append(v['f0'])
    MED = {k: float(np.median(v)) for k, v in by.items()}; MED['mai'] = 190  # giọng quen của từng người, để không câu nào lạc giọng
    pick = {}; n = 0; out = [np.zeros(int(.3 * SR))]; pages = []
    for si, (title, ls) in enumerate(SCENES):
        bits = []; times = []
        for who, en, vi, ex, gap, sfx in ls:
            c = sorted(k for k in S if k.startswith(f'{n:02d}-'))
            sc = {k: wer([w for w in norm(en) if w not in NAMES], [w for w in norm(S[k]['heard']) if w not in NAMES]) for k in c}
            if who == 'all':
                c = [k for k in c if norm(S[k]['heard']) == ['oops']]; print(n, 'cả lớp:', c)
                ws = [load('out/takes/' + k[:-4] + '.mp3') for k in c]; m = np.zeros(max(map(len, ws)) + 4000)
                for j, w in enumerate(ws): m[j * 350:j * 350 + len(w)] += w * .45
                a = m
            else:
                best = FORCE.get(str(n)) or min(c, key=lambda k: (round(sc[k], 2), S[k]['dur'] < .5, S[k]['f0'] > 0 and abs(np.log2(S[k]['f0'] / MED[who])) > .3, abs(S[k]['dur'] / max(.8, len(en.split()) * .36 + .3) - 1) > .6, -S[k]['var']))
                pick[n] = best; a = load('out/takes/' + best[:-4] + '.mp3')
                f = S[best]['f0']
                if who in ('nam', 'ti', 'khoa') and 0 < f < .8 * MED[who]: a = shift(a, min(1.4, MED[who] / f))   # câu lỡ đọc trầm: nâng về giọng quen
                print(n, who, best, f"sai {sc[best]:.2f} dài {S[best]['dur']} giọng {S[best]['f0']:.0f}Hz ±{S[best]['var']:.1f}", '| nghe:', S[best]['heard'] if sc[best] else 'đúng')
            t0 = sum(map(len, bits)) / SR
            bits += [a, np.zeros(int(gap * .35 * SR) if sfx else int(gap * SR))]
            if sfx: bits += [fx(sfx), np.zeros(int(gap * SR))]
            times.append(round(t0, 2)); n += 1
        page = np.concatenate(bits + [np.zeros(int(.5 * SR))]); out.append(page); pages.append(dict(title=title, t=times, lines=[l[:3] for l in ls]))
        save(page, f'{OUT}/a{si + 1}.mp3', '32k')
    json.dump(pages, open(f'{OUT}/pages.json', 'w'), ensure_ascii=False)
    y = np.concatenate(out); save(y, f'{OUT}/tap-1.mp3', '64k')
    print('dài', round(len(y) / SR), 'giây')
