"""
Làm âm phonics đơn (s a t p i n) và âm ghép (b-<từ>.mp3) bằng cách CẮT từ các từ mẫu Kokoro đã đọc đúng,
không nhờ máy đọc ký hiệu âm lẻ (máy tự chèn nguyên âm: "ess", "tơ", "pơ").
Chạy: python3 tools/phonics_cut.py   (cần ffmpeg, numpy). Sau mỗi lần từ mẫu được đọc lại (đổi dấu vân tay) phải chạy lại.
Kết quả: content/phonics/ph-1/audio/s-*.mp3, b-*.mp3; ghi mốc thời gian từng âm vào lesson.json → blends[].t
"""
import json, os, subprocess, sys
import numpy as np

SR = 24000
HERE = os.path.dirname(os.path.abspath(__file__))
PACK = os.path.join(HERE, '..', 'content', 'phonics', 'ph-1')
AUD = os.path.join(PACK, 'audio')


def load(f):
    b = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'])
    return np.frombuffer(b, dtype=np.int16).astype(np.float32) / 32768


def save(x, f):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-codec:a', 'libmp3lame', '-b:a', '64k', f], input=pcm, check=True)


def cut(w, t0, t1):
    return load(os.path.join(AUD, f'w-{w}.mp3'))[int(t0 * SR):int(t1 * SR)].copy()


def fade(x, fin=0.004, fout=0.02):
    x = x.copy()
    a, b = int(fin * SR), int(fout * SR)
    if a: x[:a] *= np.linspace(0, 1, a, dtype=np.float32)
    if b: x[-b:] *= np.linspace(1, 0, b, dtype=np.float32)
    return x


def rms(x): return float(np.sqrt((x ** 2).mean()) + 1e-9)


def level(x, rms_to=0.1, peak=0.9):
    y = x * (rms_to / rms(x))
    p = float(np.abs(y).max())
    return y * (peak / p) if p > peak else y


def xfade(a, b, ov, power=False):
    ov = min(ov, len(a), len(b))
    t = np.linspace(0, 1, ov, dtype=np.float32)
    wa, wb = (np.cos(t * np.pi / 2), np.sin(t * np.pi / 2)) if power else (1 - t, t)
    return np.concatenate([a[:-ov], a[-ov:] * wa + b[:ov] * wb, b[ov:]])


def stretch_noise(h, target, seed=1):
    """Tiếng xì: nối các đoạn lấy ngẫu nhiên từ chính đoạn xì, hòa chéo đều công suất."""
    rng = np.random.default_rng(seed)
    ch = int(0.06 * SR)
    out = h[:ch].copy() if len(h) >= ch else h.copy()
    while len(out) < target * SR:
        s = int(rng.integers(0, max(1, len(h) - ch)))
        out = xfade(out, h[s:s + ch], int(0.02 * SR), power=True)
    return out[:int(target * SR)]


def stretch_voiced(seg, target):
    """Âm có giọng (nguyên âm, /n/): lặp đúng số chu kỳ cao độ ở giữa đoạn → kéo dài mà không đổi âm sắc."""
    n = len(seg)
    mid = seg[n // 3:n // 3 + int(0.04 * SR)]
    ac = np.correlate(mid, mid, 'full')[len(mid) - 1:]
    lo, hi = int(SR / 400), int(SR / 80)
    T = lo + int(np.argmax(ac[lo:hi]))
    m = max(4, int(0.05 * SR / T))
    L = m * T
    k = n // 3
    if k + L > n - T:
        k = max(0, n - T - L)
    unit = seg[k:k + L]
    out = seg[:k + L].copy()
    tail = seg[k + L - T:]
    need = int(target * SR) - len(tail)
    while len(out) < need:
        out = xfade(out, unit, T)
    return xfade(out, tail, T)[:int(target * SR) if int(target * SR) > len(seg) else len(seg)]


# Nguồn cắt: (từ mẫu, từ giây, đến giây, kiểu, độ dài mong muốn khi đọc riêng, độ dài khi ghép từ)
SRC = {
    's': ('sat', 0.208, 0.290, 'noise', 0.70, 0.38),   # tiếng xì đầu "sat"
    't': ('tap', 0.190, 0.262, 'burst', 0, 0),          # tiếng bật đầu "tap", không kéo dài
    'p': ('pan', 0.238, 0.332, 'burst', 0, 0),          # tiếng bật hơi đầu "pan" (bỏ đoạn rung giọng trước đó)
    'a': ('tap', 0.300, 0.490, 'voiced', 0.55, 0.30),   # nguyên âm /æ/ giữa "tap"
    'i': ('pin', 0.345, 0.505, 'voiced', 0.55, 0.28),   # nguyên âm /ɪ/ giữa "pin"
    'n': ('pin', 0.525, 0.680, 'voiced', 0.60, 0.32),   # /n/ cuối "pin"
}
LOUD = {'noise': 0.06, 'burst': 0.07, 'voiced': 0.10}


def make(l, short=False):
    w, t0, t1, kind, tl, ts = SRC[l]
    x = cut(w, t0, t1)
    tgt = ts if short else tl
    if kind == 'noise': x = stretch_noise(x, tgt)
    elif kind == 'voiced': x = stretch_voiced(x, tgt)
    x = level(x, LOUD[kind])
    return fade(x, 0.003 if kind == 'burst' else 0.015, 0.008 if kind == 'burst' else 0.04)


def blend(word):
    parts = [make(c, short=True) for c in word]
    out, marks = parts[0], []
    pos = len(parts[0])
    ends = [len(parts[0])]
    for p in parts[1:]:
        ov = int((0.03 if len(p) > 0.15 * SR else 0.004) * SR)
        out = xfade(out, p, ov)
        pos = len(out)
        ends.append(pos)
    return fade(out, 0.004, 0.03), [round(e / SR, 3) for e in ends]


def main():
    sys.path.insert(0, HERE)
    for l in SRC:
        save(make(l), os.path.join(AUD, f's-{l}.mp3'))
    lesson_f = os.path.join(PACK, 'lesson.json')
    lesson = json.load(open(lesson_f, encoding='utf-8'))
    for b in lesson['blends']:
        x, t = blend(b['w'])
        save(x, os.path.join(AUD, f'b-{b["w"]}.mp3'))
        b['t'] = t
    json.dump(lesson, open(lesson_f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    import qa.phonics_sounds as Q
    bad = Q.check_all(AUD)
    print('Đã làm 6 âm + %d từ ghép;' % len(lesson['blends']), 'lỗi đo:', bad or 'không')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
