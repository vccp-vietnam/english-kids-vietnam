"""
Phép đo âm đơn phonics (s a t p i n): bắt đúng loại lỗi đã lọt qua máy nghe lại Whisper:
  - phụ âm kèm nguyên âm ("ess", "tơ", "pơ"), nguyên âm trượt thành nguyên âm đôi, khoảng lặng thừa đầu/cuối.
Chạy: python3 tools/qa/phonics_sounds.py [thư mục audio]  → in lỗi, thoát 1 nếu có.
"""
import os, subprocess, sys
import numpy as np

SR = 24000


def load(f):
    b = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'])
    return np.frombuffer(b, dtype=np.int16).astype(np.float32) / 32768


def frames(x, ms=10):
    n = int(SR * ms / 1000)
    out = []
    for i in range(0, len(x) - n + 1, n):
        s = x[i:i + n]
        r = float(np.sqrt((s ** 2).mean()))
        z = float((np.diff(np.sign(s)) != 0).mean())
        sp = np.abs(np.fft.rfft(s * np.hanning(n)))
        fr = np.fft.rfftfreq(n, 1 / SR)
        hi = float(sp[fr > 1500].sum() / (sp.sum() + 1e-9))
        cen = float((sp * fr).sum() / (sp.sum() + 1e-9))
        low = float(sp[(fr > 200) & (fr < 1000)].sum() / (sp.sum() + 1e-9))
        out.append((r, z, hi, cen, low))
    return np.array(out)


def periodicity(x, win=0.03, hop=0.01):
    """Độ tuần hoàn (0..1) của từng khung: đỉnh tự tương quan ở chu kỳ 2,5–12 ms. Có giọng ≳0,6; tiếng xì/bật hơi ≲0,35."""
    n, h = int(win * SR), int(hop * SR)
    lo, hi = int(SR / 400), int(SR / 80)
    out = []
    for i in range(0, len(x) - n + 1, h):
        s = x[i:i + n] - x[i:i + n].mean()
        e = float((s ** 2).sum()) + 1e-9
        ac = np.correlate(s, s, 'full')[n - 1:]
        out.append(float(ac[lo:hi].max() / e))
    return np.array(out)


def f1_median(x):
    """F1 trung vị (Hz) bằng LPC bậc 12 trên các khung 30 ms. Chỉ dùng cho /æ/ (kiểm F1 ≥ 800 Hz, tránh /ɛ/)."""
    order, w = 12, int(0.03 * SR)
    out = []
    for i in range(int(0.08 * SR), len(x) - w, w // 3):
        s = x[i:i + w] * np.hamming(w)
        s = np.append(s[0], s[1:] - 0.97 * s[:-1])
        r = np.correlate(s, s, 'full')[w - 1:w + order]
        if r[0] < 1e-6: continue
        R = np.array([[r[abs(a - b)] for b in range(order)] for a in range(order)])
        a = np.linalg.solve(R + 1e-9 * np.eye(order), r[1:order + 1])
        z = [v for v in np.roots(np.concatenate([[1], -a])) if v.imag > 0.01]
        f = sorted(np.angle(v) * SR / (2 * np.pi) for v in z if -np.log(abs(v)) * SR / np.pi < 500)
        f = [v for v in f if v > 250]
        if f: out.append(f[0])
    return float(np.median(out)) if out else 0.0


# (độ dài tối thiểu, tối đa) giây của âm khi đọc riêng
LEN = {'s': (0.5, 1.0), 't': (0.04, 0.2), 'p': (0.04, 0.2), 'a': (0.3, 0.9), 'i': (0.3, 0.9), 'n': (0.3, 0.9),
       'm': (0.3, 0.9), 'o': (0.3, 0.9), 'd': (0.06, 0.2), 'g': (0.06, 0.2), 'c': (0.03, 0.2), 'k': (0.03, 0.2),
       'f': (0.2, 1.0), 'h': (0.2, 0.9), 'b': (0.06, 0.2), 'e': (0.3, 0.9), 'u': (0.3, 0.9), 'r': (0.2, 0.9), 'l': (0.25, 0.9),
       'z': (0.25, 0.9), 'v': (0.25, 0.9), 'w': (0.25, 0.9), 'y': (0.25, 0.9), 'j': (0.05, 0.25), 'x': (0.06, 0.25), 'q': (0.05, 0.3),
       'sh': (0.4, 1.0), 'th': (0.3, 1.0), 'ch': (0.05, 0.2), 'ng': (0.25, 0.9), 'ee': (0.25, 0.9), 'oo': (0.25, 0.9), 'ar': (0.25, 0.9), 'or': (0.25, 0.9)}


def check(l, f):
    e = []
    x = load(f)
    d = len(x) / SR
    lo, hi = LEN[l]
    if not lo <= d <= hi: e.append(f'{l}: dài {d:.2f}s, phải {lo}–{hi}s')
    F = frames(x)
    act = F[:, 0] > 0.02 * F[:, 0].max()
    if not act.any(): return [f'{l}: câm']
    first = int(np.argmax(act)); last = len(act) - 1 - int(np.argmax(act[::-1]))
    if first * 0.01 > 0.03: e.append(f'{l}: lặng đầu {first * 10} ms (tối đa 30)')
    if (len(act) - 1 - last) * 0.01 > 0.06: e.append(f'{l}: lặng cuối {(len(act) - 1 - last) * 10} ms (tối đa 60)')
    A = F[first:last + 1]
    P = periodicity(x)[first:first + len(A)]
    P = np.pad(P, (0, len(A) - len(P)), constant_values=0)
    voiced = (P > 0.6) & (A[:, 0] > 0.03)             # có giọng: tuần hoàn rõ
    noisy = (P < 0.5) & (A[:, 0] > 0.02) & (A[:, 2] > (0.15 if l == 'p' else 0.5))  # tiếng xì / bật hơi: không tuần hoàn
    if l in ('sh', 'th', 'ch'):
        if (A[:, 2] > 0.35).mean() < 0.6: e.append(f'{l}: chỉ {(A[:, 2] > 0.35).mean():.0%} khung là tiếng xì (tần cao)')
        if voiced.mean() > 0.15: e.append(f'{l}: có đoạn có giọng ({voiced.mean():.0%})')
    elif l in 'zv':   # xì có giọng: vừa có đoạn tuần hoàn vừa có tiếng xì
        weak = ((P > 0.35) & (A[:, 0] > 0.03)).mean()
        if weak < 0.15: e.append(f'{l}: gần như không có giọng ({weak:.0%})')
        if (A[:, 2] > 0.3).mean() < 0.3: e.append(f'{l}: thiếu tiếng xì')
    elif l in 'jxq':  # bật/xì ngắn
        if (A[:, 2] > 0.3).mean() < (0.2 if l == 'q' else 0.3): e.append(f'{l}: thiếu tiếng bật/xì (tần cao)')
    elif l in 'stpdgckfhb':
        if voiced[:max(1, len(A))].mean() > (0.9 if l in 'dgb' else 0.1): e.append(f'{l}: có đoạn có giọng ({voiced.mean():.0%} khung): máy thêm nguyên âm → nghe "ơ/ét"')
        if noisy.mean() < (0.15 if l in 'dgb' else 0.5 if l == 'h' else 0.7): e.append(f'{l}: chỉ {noisy.mean():.0%} khung là tiếng xì/bật hơi, phải ≥{0.15 if l in "dgb" else 0.5 if l == "h" else 0.7:.0%}')
    else:
        body = A[int(len(A) * 0.1):int(len(A) * 0.9)]
        if (body[:, 1] < 0.15).mean() < 0.9: e.append(f'{l}: không phải âm có giọng đều')
        if l in ('n', 'm', 'ng') and body[:, 2].mean() > 0.3: e.append(f'{l}: nhiều năng lượng cao ({body[:, 2].mean():.2f}), không giống âm mũi')
        if l == 'a' and f1_median(x) < 800: e.append(f'a: F1 {f1_median(x):.0f} Hz < 800: nghe như /ɛ/, không phải /æ/')
        if l == 'o' and not 800 <= f1_median(x) <= 1500: e.append(f'o: F1 {f1_median(x):.0f} Hz ngoài 800–1500: không phải /ɑ/')
        if l in ('a', 'i', 'o', 'e', 'u', 'ee', 'oo'):
            cen = body[:, 3]
            drift = float(np.abs(np.polyfit(np.arange(len(cen)), cen, 1)[0]) * len(cen) / (cen.mean() + 1e-9))
            if drift > 0.25: e.append(f'{l}: âm sắc trượt {drift:.0%} (nguyên âm đôi), phải đứng yên')
            if cen.std() / cen.mean() > 0.2: e.append(f'{l}: âm sắc dao động {cen.std() / cen.mean():.0%}')
    return e


def check_all(audio_dir, letters='satpin'):
    bad = []
    for l in letters:
        f = os.path.join(audio_dir, 's-qu.mp3' if l == 'q' else f's-{l}.mp3')
        bad += check(l, f) if os.path.exists(f) else [f'{l}: thiếu file']
    return bad


if __name__ == '__main__':
    d = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'content', 'phonics', 'ph-1', 'audio')
    b = check_all(d, (sys.argv[2].split(',') if ',' in sys.argv[2] else sys.argv[2]) if len(sys.argv) > 2 else 'satpin')
    print('\n'.join(b) or 'Đạt: 6 âm đơn')
    sys.exit(1 if b else 0)
