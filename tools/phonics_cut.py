"""
Làm âm phonics đơn (s a t p i n) và âm ghép (b-<từ>.mp3) bằng cách CẮT từ các từ mẫu Kokoro đã đọc đúng,
không nhờ máy đọc ký hiệu âm lẻ (máy tự chèn nguyên âm: "ess", "tơ", "pơ").
Chạy: python3 tools/phonics_cut.py (cũng cắt lặng thừa của w-*, cue-*)   (cần ffmpeg, numpy). Sau mỗi lần từ mẫu được đọc lại (đổi dấu vân tay) phải chạy lại.
Kết quả: content/phonics/ph-1/audio/s-*.mp3, b-*.mp3; ghi mốc thời gian từng âm vào lesson.json → blends[].t
"""
import json, os, shutil, subprocess, sys
import numpy as np

SR = 24000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', 'content', 'phonics')
PACK = os.path.join(ROOT, 'ph-1')
AUD = os.path.join(PACK, 'audio')   # chặng đang làm (đổi bằng use_stage)


def use_stage(n):
    global PACK, AUD
    PACK = os.path.join(ROOT, f'ph-{n}')
    AUD = os.path.join(PACK, 'audio')


def load(f):
    b = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'])
    return np.frombuffer(b, dtype=np.int16).astype(np.float32) / 32768


def save(x, f):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-codec:a', 'libmp3lame', '-b:a', '64k', f], input=pcm, check=True)


def cut(w, t0, t1):
    f = os.path.join(AUD, f'src-{w}.mp3')
    for st in (1, 2, 3, 4, 5):  # chặng sau dùng lại nguồn âm đã đạt của chặng trước
        if not os.path.exists(f): f = os.path.join(ROOT, f'ph-{st}', 'audio', f'src-{w}.mp3')
    return load(f)[int(t0 * SR):int(t1 * SR)].copy()


SOURCES = ['sat', 'tap', 'pin', 'pan']
EXTRA = ['cat', 'pig', 'nut']  # nguồn nguyên âm /i/ (pig), âm mũi /n/ (đầu từ nut): đã chép sẵn từ các gói khác, không đổi


def ensure_sources():
    """Bản gốc chưa cắt lặng của 4 từ nguồn (src-*.mp3): mốc giây trong SRC tính trên bản này. Chép một lần từ w-*.mp3 còn nguyên lặng đầu 0,2 s."""
    import shutil
    for w in SOURCES:
        dst = os.path.join(AUD, f'src-{w}.mp3')
        if not os.path.exists(dst):
            x = load(os.path.join(AUD, f'w-{w}.mp3'))
            assert np.argmax(np.abs(x) > 0.02) / SR > 0.15, f'w-{w}.mp3 đã bị cắt lặng; cần bản gốc để cắt âm'
            shutil.copy(os.path.join(AUD, f'w-{w}.mp3'), dst)


def trim_silence(keep=0.06):
    """Từ và câu nhắc đọc kèm 0,2 s lặng đầu và ~0,8 s lặng cuối → trễ khi bé bấm. Cắt còn ~60 ms mỗi đầu (làm lặp lại được)."""
    for f in sorted(os.listdir(AUD)):
        if not f.endswith('.mp3') or not f.startswith(('w-', 'cue-', 't-')): continue
        x = load(os.path.join(AUD, f))
        loud = np.where(np.abs(x) > 0.02 * float(np.abs(x).max()))[0]
        if not len(loud): continue
        k = int(keep * SR)
        a, b = max(0, loud[0] - k), min(len(x), loud[-1] + k)
        if a > int(0.01 * SR) or len(x) - b > int(0.01 * SR):
            save(fade(x[a:b], 0.005, 0.02), os.path.join(AUD, f))


FIXED = os.path.join(ROOT, 'tricky-fixed.json')


def _frames(x, ms=10):
    n = int(ms / 1000 * SR)
    return [(i, 20 * np.log10(float(np.sqrt(np.mean(x[i:i + n] ** 2))) + 1e-9)) for i in range(0, len(x) - n, n)]


BREATH_CUT = {'t-we': 0.115, 't-no': 0.115, 't-was': 0.145}  # giây tính từ đầu file (đã có 0,04 s lặng đầu)


def fix_tricky():
    """Sửa các file từ khó mà máy đọc hỏng đầu từ (người kiểm: ngân giả/thở trước từ, "I" và "are" rè). Chỉ làm một lần cho mỗi bản
    file (md5 ghi ở content/phonics/tricky-fixed.json); sinh lại bằng máy thì tự sửa lại."""
    import hashlib
    rec = json.load(open(FIXED, encoding='utf-8')) if os.path.exists(FIXED) else {}
    pad = lambda a, b=0.04: np.concatenate([np.zeros(int(a * SR), dtype=np.float32), b if isinstance(b, np.ndarray) else np.zeros(0, dtype=np.float32)])
    def md5(f): return hashlib.md5(open(f, 'rb').read()).hexdigest()
    for f in sorted(os.listdir(AUD)):
        if not f.endswith('.mp3'): continue
        fn = os.path.join(AUD, f); key = os.path.relpath(fn, ROOT)
        if rec.get(key) == md5(fn): continue
        x = load(fn)
        name = f[:-4]
        if name in ('w-I', 'w-are'):  # âm dài của chặng 5 (đã đạt kiểm) thay cho bản máy đọc rè
            src = load(os.path.join(ROOT, 'ph-5', 'audio', 's-ai.mp3' if name == 'w-I' else 's-ar.mp3'))
            y = np.concatenate([np.zeros(int(0.06 * SR), dtype=np.float32), src, np.zeros(int(0.06 * SR), dtype=np.float32)])
        elif name in ('w-go', 't-go'):  # bỏ ngân giả 60 ms đầu: giữ ~15 ms ngân sát tiếng bật
            fr = _frames(x)
            b = next(i for i, (a, d) in enumerate(fr) if i > 3 and d > -30 and np.mean(np.abs(np.diff(np.sign(x[a:a + 240])))) / 2 > 0.15)
            a0 = fr[b][0]
            y = np.concatenate([np.zeros(int(0.04 * SR), dtype=np.float32), x[a0 - int(0.035 * SR):]])
        elif name in ('t-we', 't-no', 't-are', 't-was', 'w-all'):  # bỏ tiếng thở/rè trước từ
            fr = _frames(x)
            b = next(i for i, (a, d) in enumerate(fr) if d > -36)
            y = np.concatenate([np.zeros(int(0.04 * SR), dtype=np.float32), x[max(0, fr[b][0] - int(0.01 * SR)):]])
            if name in BREATH_CUT:  # tiếng thở −28…−32 dB trên ngưỡng −36: cắt thẳng theo mốc người kiểm đo (tính sau bước cắt trên)
                y = np.concatenate([np.zeros(int(0.04 * SR), dtype=np.float32), y[int(BREATH_CUT[name] * SR):]])
        else: continue
        save(fade(y, 0.004, 0.02), fn)
        rec[key] = None  # ghi md5 sau khi chuẩn hóa mức
    return rec


def record_fixed(rec):
    import hashlib
    for k in [k for k, v in rec.items() if v is None]:
        f = os.path.join(ROOT, k)
        rec[k] = hashlib.md5(open(f, 'rb').read()).hexdigest()
    json.dump(rec, open(FIXED, 'w', encoding='utf-8'), indent=1, sort_keys=True)


def _cap_gaps(x, gap=0.45, thr=0.02):
    """Khe lặng trong file dài hơn 0,5 s (máy tách câu ở dấu phẩy/chấm) → rút còn `gap` giây, để bé đọc theo liền mạch."""
    n = int(0.01 * SR)
    env = np.array([np.sqrt(np.mean(x[i:i + n] ** 2)) for i in range(0, len(x) - n, n)])
    quiet = env < thr * float(np.abs(x).max())
    out, i, first = [], 0, np.argmax(~quiet)
    last = len(quiet) - 1 - np.argmax(~quiet[::-1])
    while i < len(quiet):
        if quiet[i] and first < i < last:
            j = i
            while j < len(quiet) and quiet[j]: j += 1
            keep = min(j - i, int(gap * 100))
            if j - i > 0.5 * 100:
                out.append(x[i * n:(i + keep) * n])
            else:
                out.append(x[i * n:j * n])
            i = j
        else:
            j = i
            while j < len(quiet) and not (quiet[j] and first < j < last): j += 1
            out.append(x[i * n:j * n]); i = max(j, i + 1)
    out.append(x[len(quiet) * n:])
    return np.concatenate(out)


def trim_readers(lead=0.2):
    """Sách phonics trong Thư viện (content/library/ph-*): máy đọc để lặng đầu 0,3–0,6 s trước câu ngắn → bé chờ lâu và tô sáng từ lệch
    (Thư viện giả định 0,2 s lặng đầu). Cắt lặng đầu về 0,2 s (cả title, moral) và rút khe lặng trong câu về 0,45 s; không đụng phần đuôi."""
    base = os.path.join(ROOT, '..', 'library')
    for d in sorted(os.listdir(base)):
        if not d.startswith('ph-'): continue
        a = os.path.join(base, d, 'audio')
        for f in sorted(os.listdir(a)):
            if not ((f.startswith('l') or f in ('title.mp3', 'moral.mp3')) and f.endswith('.mp3')): continue
            x = load(os.path.join(a, f))
            i = np.where(np.abs(x) > 0.02 * float(np.abs(x).max()))[0]
            if not len(i): continue
            y = x[i[0] - int(lead * SR):] if i[0] > int((lead + 0.05) * SR) else x
            z = _cap_gaps(y)
            if len(z) != len(x): save(z, os.path.join(a, f))


HEAD_CUT = {'ph-ant-pan/audio/moral.mp3': (0.19, 0.34), 'ph-red-hen/audio/moral.mp3': (0.19, 0.31)}  # giây: nguyên âm chèn / tiếng xì thừa đầu moral


def cut_reader_heads():
    """Cắt đoạn thừa đầu vài file sách phonics theo mốc người kiểm; ghi md5 để chạy lại không cắt thêm (sinh lại bằng máy thì tự cắt lại)."""
    import hashlib
    rec = json.load(open(FIXED, encoding='utf-8')) if os.path.exists(FIXED) else {}
    md5 = lambda f: hashlib.md5(open(f, 'rb').read()).hexdigest()
    for k, (a, b) in HEAD_CUT.items():
        f = os.path.join(ROOT, '..', 'library', k)
        key = 'library/' + k
        if rec.get(key) == md5(f): continue
        x = load(f)
        save(fade(np.concatenate([x[:int(a * SR)], x[int(b * SR):]]), 0.004, 0.02), f)
        rec[key] = md5(f)
    json.dump(rec, open(FIXED, 'w', encoding='utf-8'), indent=1, sort_keys=True)


COMPOSE = {'ph-ant-pan/audio/l01.mp3': 'pit', 'ph-ant-pan/audio/l02.mp3': 'pin'}  # "The <từ>." máy đọc hỏng 3 lần → ghép từ file đã đạt


def compose_readers():
    """l01 = w-the (ph-1) + 60 ms lặng + w-<từ> của chính truyện; lặng đầu 0,2 s, đuôi 0,8 s như các câu máy đọc. Ghép lại từ nguồn nên chạy lại cho cùng kết quả."""
    core = lambda x: x[np.where(np.abs(x) > 0.02 * float(np.abs(x).max()))[0][[0, -1]][0]:np.where(np.abs(x) > 0.02 * float(np.abs(x).max()))[0][-1] + 1]
    the = core(load(os.path.join(ROOT, 'ph-1', 'audio', 'w-the.mp3')))
    for k, w in COMPOSE.items():
        d = os.path.join(ROOT, '..', 'library', k.split('/')[0], 'audio')
        word = core(load(os.path.join(d, f'w-{w}.mp3')))
        word = word * (0.89 * rms(the) / rms(word))  # từ thứ hai nhỏ hơn "the" ~1 dB
        z = lambda t: np.zeros(int(t * SR), dtype=np.float32)
        y = np.concatenate([z(0.2), the, z(0.06), word.astype(np.float32), z(0.8)])
        save(fade(y, 0.004, 0.02), os.path.join(ROOT, '..', 'library', k))


def normalize_words(target=0.1):
    """Từ mẫu và câu nhắc do máy đọc to hơn âm cắt 4–7 dB: đưa về cùng mức (rms cả file ≈ -20 dB) để nghe nối nhau không chênh. Làm lặp lại được."""
    for f in sorted(os.listdir(AUD)):
        if not f.endswith('.mp3') or not f.startswith(('w-', 'cue-', 't-')): continue
        x = load(os.path.join(AUD, f))
        if rms(x) > 0 and abs(20 * np.log10(target / rms(x))) > 0.5:
            save(level(x, target), os.path.join(AUD, f))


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


def atempo(x, target):
    """Giãn/nén thời gian giữ nguyên cao độ và âm sắc (WSOLA của ffmpeg atempo), nghe tự nhiên hơn lặp chu kỳ."""
    f = len(x) / SR / target
    fl = []
    while f < 0.5: fl.append(0.5); f /= 0.5
    fl.append(f)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-filter:a',
                        ','.join(f'atempo={v:.4f}' for v in fl), '-f', 's16le', '-'], input=pcm, capture_output=True, check=True).stdout
    return np.frombuffer(b, dtype=np.int16).astype(np.float32) / 32768


def stretch_noise(h, target, seed=1):
    """Tiếng xì: nối các đoạn lấy ngẫu nhiên từ chính đoạn xì, hòa chéo đều công suất."""
    rng = np.random.default_rng(seed)
    ch = int(0.06 * SR)
    out = h[:ch].copy() if len(h) >= ch else h.copy()
    while len(out) < target * SR:
        s = int(rng.integers(0, max(1, len(h) - ch)))
        out = xfade(out, h[s:s + ch], int(0.02 * SR), power=True)
    return out[:int(target * SR)]


def pitch_period(seg):
    n = len(seg)
    mid = seg[n // 3:n // 3 + int(0.04 * SR)]
    ac = np.correlate(mid, mid, 'full')[len(mid) - 1:]
    lo, hi = int(SR / 400), int(SR / 80)
    return lo + int(np.argmax(ac[lo:hi]))


def f0(seg): return SR / pitch_period(seg)


def retune(seg, ratio):
    """Đổi cao độ bằng nội suy (ratio>1 cao hơn); chỉ dùng cho chênh vừa phải (âm mũi sát nguyên âm)."""
    m = int(len(seg) / ratio)
    return np.interp(np.linspace(0, len(seg) - 1, m), np.arange(len(seg)), seg).astype(np.float32)


def pitch_rb(x, ratio):
    """Đổi cao độ GIỮ NGUYÊN formant (rubberband của ffmpeg): đổi tốc độ mẫu sẽ đẩy formant lên theo (r nghe như w/ơ)."""
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    b = subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-filter:a',
                        f'rubberband=pitch={ratio:.4f}:formant=preserved:pitchq=quality', '-f', 's16le', '-'], input=pcm, capture_output=True, check=True).stdout
    return np.frombuffer(b, dtype=np.int16).astype(np.float32) / 32768


def flatten(x, win=0.015, smooth=0.15):
    """San phẳng nhịp phập phồng do hòa chéo lặp chu kỳ: chia cho đường bao nhanh, nhân đường bao chậm."""
    w = int(win * SR)
    env = np.sqrt(np.convolve(x ** 2, np.ones(w) / w, 'same')) + 1e-6
    k = int(smooth * SR)
    slow = np.sqrt(np.convolve(env ** 2, np.ones(k) / k, 'same'))
    return x * np.clip(slow / env, 0.5, 2.0)


def stretch_voiced(seg, target):
    """Âm có giọng: lặp đoạn đúng bội số chu kỳ cao độ, chọn độ dài khớp pha nhất, hòa chéo 2 chu kỳ, rồi san phẳng biên độ."""
    n = len(seg)
    T = pitch_period(seg)
    ov = 2 * T
    k = n // 5
    best, L = -2, max(3 * T, int(0.015 * SR))
    ref = seg[k:k + ov]
    for cand in range(max(3 * T, int(0.015 * SR)), min(int(0.11 * SR), n - k - ov)):
        c = float(np.dot(ref, seg[k + cand:k + cand + ov]) / (np.linalg.norm(ref) * np.linalg.norm(seg[k + cand:k + cand + ov]) + 1e-9))
        if c > best: best, L = c, cand
    unit = seg[k:k + L + ov]
    out = seg[:k + L + ov].copy()
    goal = int(target * SR)
    while len(out) < goal:
        out = xfade(out, unit, ov)
    return flatten(out[:max(goal, len(seg))])


def highpass(x, fc):
    return x - lowpass(x, fc)


def lowpass(x, fc):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)


# Nguồn cắt: (từ mẫu, từ giây, đến giây, kiểu, độ dài mong muốn khi đọc riêng, độ dài khi ghép từ)
SRC = {
    's': ('sat', 0.208, 0.290, 'noise', 0.70, 0.38),   # tiếng xì đầu "sat"
    't': ('tap', 0.190, 0.262, 'burst', 0, 0),          # tiếng bật đầu "tap", không kéo dài
    'p': ('pan', 0.238, 0.332, 'burst', 0, 0),          # tiếng bật hơi đầu "pan" (bỏ đoạn rung giọng trước đó)
    'a': ('tap', 0.290, 0.430, 'tempo', 0.40, 0.28),    # /æ/ trong "tap": cả nguyên âm tự nhiên, giãn mềm (anh Phúc chọn a-2)
    'i': ('pig', 0.325, 0.450, 'tempo', 0.40, 0.26),    # /ɪ/ trong "pig" (chọn i-3)
    'n': ('nut', 0.190, 0.270, 'tempo', 0.40, 0.26),    # /n/ đầu "nut": âm mũi thật, 90% năng lượng <400 Hz (chọn n-3)
    # Chặng 2. Mốc đo bằng tools/qa phổ: phụ âm bật của giọng máy có 50 ms ngân giọng trước khi bật (200–250 ms), nên chỉ cắt đúng tiếng bật.
    'm': ('map', 0.195, 0.285, 'tempo', 0.40, 0.26),    # /m/ đầu "map": âm mũi, ngân đều
    'd': ('dad', 0.200, 0.300, 'vstop', 0, 0),          # /d/ trọn vẹn đầu "dad": tiếng ngân giọng khi đóng + tiếng bật
    'g': ('goat', 0.200, 0.290, 'vstop', 0, 0),         # /g/ trọn vẹn đầu "goat": tiếng ngân giọng khi đóng + tiếng bật
    'o': ('pot', 0.305, 0.390, 'tempo', 0.40, 0.28),    # /ɑ/ trong "pot": nguyên âm giữa từ, không trước âm mũi
    'c': ('cup', 0.205, 0.268, 'burst', 0, 0),          # /k/ đầu "cup": tiếng bật hơi
    'k': ('cup', 0.205, 0.268, 'burst', 0, 0),          # c và k cùng MỘT âm /k/ (dùng chung một cách cắt)
    # Chặng 3 (nguồn đã đo bằng phổ; cắt bỏ ~50 ms ngân giọng giả đầu từ của giọng máy)
    'f': ('fish', 0.200, 0.258, 'noise', 0.60, 0.30),  # /f/ đầu "fish": tiếng xì nhẹ, kéo dài
    'h': ('hen', 0.226, 0.300, 'noise', 0.35, 0.22),   # /h/ đầu "hen": hơi thở
    'b': ('bag', 0.215, 0.287, 'vstop', 0, 0),          # /b/ đầu "bag": ngân giọng khi đóng + tiếng bật
    'e': ('bed', 0.300, 0.395, 'tempo', 0.40, 0.28),    # /ɛ/ đầu "egg": nguyên âm không trước âm mũi
    'u': ('cup', 0.305, 0.402, 'tempo', 0.40, 0.28),    # /ʌ/ trong "cup"
    'r': ('run', 0.196, 0.250, 'tempo', 0.40, 0.26),    # /r/ đầu "run"
    'l': ('leg', 0.200, 0.282, 'tempo', 0.40, 0.26),    # /l/ đầu "leg"
    # Chặng 4
    'z': ('zoo', 0.205, 0.285, 'tempo', 0.50, 0.30),   # /z/ đầu "zoo": xì có giọng, giữ tiếng rè bằng WSOLA
    'v': ('van', 0.205, 0.282, 'tempo', 0.50, 0.30),   # /v/ đầu "van"
    'w': ('window', 0.205, 0.275, 'tempo', 0.40, 0.26),  # /w/ đầu "window"
    'y': ('yes', 0.205, 0.265, 'tempo', 0.40, 0.26),   # /j/ (chữ y) đầu "yes"
    'j': ('juice', 0.205, 0.300, 'vstop', 0, 0),       # /dʒ/ đầu "juice": đóng + bật + xì
    'x': ('six', 0.495, 0.600, 'burst', 0, 0),         # /ks/ cuối "six"
    'q': ('queen', 0.255, 0.345, 'burst', 0, 0),       # /kw/ đầu "queen" (chữ qu)
    # Chặng 5 (cặp chữ)
    'sh': ('ship', 0.205, 0.300, 'noise', 0.70, 0.40),    # /ʃ/ đầu "ship"
    'ch': ('cheese', 0.225, 0.310, 'burst', 0, 0),        # /tʃ/ đầu "cheese": đóng + bật + xì
    'th': ('three', 0.205, 0.285, 'noise', 0.50, 0.30),   # /θ/ đầu "three"
    'ng': ('king', 0.545, 0.640, 'tempo', 0.40, 0.26),    # /ŋ/ cuối "king": âm mũi sau
    'ee': ('bee', 0.325, 0.445, 'tempo', 0.65, 0.38),     # /iː/ trong "bee"
    'oo': ('food', 0.450, 0.555, 'tempo', 0.40, 0.28),    # /uː/ trong "food"
    'ar': ('car', 0.350, 0.500, 'tempo', 0.40, 0.28),     # /ɑr/ trong "car"
    'or': ('fork', 0.310, 0.400, 'tempo', 0.40, 0.28),    # /ɔr/ trong "fork"
    # Âm dài (chữ i /aɪ/, chữ a /eɪ/) cho âm riêng của Unit lớp 2; chỉ để ghép vào ps-*/chant, không phải chữ của chặng
    'ai': ('kite', 0.320, 0.500, 'tempo', 0.45, 0.30),
    'ei': ('cake', 0.320, 0.500, 'tempo', 0.45, 0.30),
}
STAGE_LETTERS = {1: ['s', 'a', 't', 'p', 'i', 'n'], 2: list('mdgock'), 3: list('ebfhlru'), 4: list('zvwyjxq'), 5: ['sh', 'ch', 'th', 'ng', 'ee', 'oo', 'ar', 'or']}
SRC_ORIGIN = {  # nguồn chặng 2: từ mẫu Kokoro đã có sẵn trong các gói khác (chép một lần vào ph-2/audio/src-*.mp3, không đổi)
    'map': 'library/so-map/audio/w-map.mp3', 'dad': 'english/g3-u3-our-friends/audio/p-dad.mp3', 'pot': 'english/g1-u11-bus-stop/audio/p-pot.mp3',
    'cup': 'english/g1-u2-dining-room/audio/w-cup.mp3', 'goat': 'english/g1-u2-dining-room/audio/p-goat.mp3',
    'fish': 'english/g1-u5-fish-chips/audio/p-fish.mp3', 'hen': 'english/g2-u6-farm/audio/w-hen.mp3', 'bag': 'english/g1-u1-school-playground/audio/w-bag.mp3', 'bed': 'english/g1-u3-street-market/audio/p-bed.mp3',
    'egg': 'english/g1-u3-street-market/audio/p-egg.mp3', 'run': 'english/g1-u11-bus-stop/audio/w-run.mp3', 'leg': 'library/s-frog-life/audio/w-leg.mp3',
    'zoo': 'english/g2-u10-zoo/audio/p-zoo.mp3', 'van': 'english/g1-u16-home/audio/p-van.mp3', 'window': 'english/g1-u16-home/audio/p-window.mp3',
    'yes': 'english/g3-u3-our-friends/audio/w-yes.mp3', 'juice': 'english/g1-u1-school-playground/audio/w-juice.mp3',
    'six': 'english/g1-u16-home/audio/w-six.mp3', 'queen': 'english/g2-u5-classroom/audio/p-queen.mp3', 'kite': 'english/g1-u1-school-playground/audio/w-kite.mp3', 'cake': 'english/g1-u12-lake/audio/w-cake.mp3',
    'ship': 'english/g2-u3-seaside/audio/p-ship.mp3', 'cheese': 'english/g2-u7-kitchen/audio/p-cheese.mp3', 'three': 'english/g1-u13-canteen/audio/w-three.mp3',
    'king': 'english/g5-u17-stories/audio/w-king.mp3', 'bee': 'english/g1-u7-garden/audio/w-bee.mp3', 'food': 'library/ant-grasshopper/audio/w-food.mp3',
    'car': 'english/g1-u11-bus-stop/audio/w-car.mp3', 'fork': 'english/g1-u13-canteen/audio/w-fork.mp3',
}
LOUD = {'vstop': 0.17, 'noise': 0.13, 'burst': 0.13, 'voiced': 0.11, 'tempo': 0.11}


VOWELS = 'aioeu'
NASAL = 'nmlrwyvz'  # âm vang: kéo cao độ khớp nguyên âm bên cạnh


def make(l, short=False, tune=None, initial=False):
    w, t0, t1, kind, tl, ts = SRC[l]
    if l == 'b':
        # /b/: ngân giọng khi đóng môi (rất to so với tiếng bật) + tiếng bật môi (yếu): hạ tiếng ngân, nâng tiếng bật để nghe rõ "b"
        a = cut(w, t0, 0.258)
        if initial: a = a[-int(0.015 * SR):]
        if tune: a = retune(a, tune / f0(cut(w, t0, 0.258)))
        x = xfade(a * (0.3 if (tune or initial) else 0.2), cut(w, 0.262, t1) * 1.2, int(0.004 * SR))
    elif l == 'q':
        x = np.zeros(8, dtype=np.float32)  # dựng ở cuối hàm
    elif kind == 'vstop' and (tune or initial):
        # ghép trong từ: đoạn ngân giọng (trước 0,25 s) kéo cho khớp cao độ nguyên âm bên cạnh, nhỏ hơn và (đầu từ) chỉ giữ ~15 ms; tiếng bật giữ nguyên
        mid = 0.250 if l in 'dg' else t0 + 0.02
        a = cut(w, t0 + (0.035 if initial and l in 'dg' else 0), mid)
        if tune: a = retune(a, tune / f0(cut(w, t0, mid)))
        a = a * 0.6
        x = xfade(a, cut(w, mid, t1), int(0.004 * SR))
    else:
        x = cut(w, t0, t1)
    if l == 'p': x = lowpass(x, 2200)
    if l in ('sh', 'ch'): x = highpass(x, 1500) if l == 'ch' else x
    if l == 'f': x = highpass(x, 600)  # bỏ tiếng ồn trầm có giọng (dễ nghe thành v)
    if l in 'ck': x = lowpass(highpass(x, 1400), 4200)  # /k/ nhiều năng lượng 2–4 kHz, khác /p/ (trầm) và /t/ (sáng)  # tiếng bật môi trầm hơn tiếng bật lưỡi /t/ để hai âm khác nhau
    if tune and kind in ('voiced', 'tempo'): x = pitch_rb(x, tune / f0(x)) if l in 'rlwyvz' else retune(x, tune / f0(x))
    tgt = ts if short else tl
    if kind == 'noise': x = stretch_noise(x, tgt)
    elif kind == 'voiced': x = stretch_voiced(x, tgt)
    elif kind == 'tempo': x = atempo(x, tgt)
    if l in ('b', 'th'): x = np.tanh(3 * x / float(np.abs(x).max())).astype(np.float32)  # nén: tiếng bật to hơn ngân giọng, không bị đỉnh nhọn ép nhỏ cả âm
    if l == 'v':  # tiếng cọ môi–răng của giọng máy rất yếu: trộn thêm tiếng xì của /f/ (lọc ồn trầm) lên tiếng ngân
        fz = highpass(cut('fish', 0.200, 0.258), 600)
        x = x + 0.6 * level(stretch_noise(fz, len(x) / SR, seed=3), rms(x))[:len(x)]
    if l == 'q':  # /kw/: tiếng bật k + /w/ có giọng (w của "queen" bị máy đọc vô thanh) lấy từ s-w, cao độ khớp
        w = make('w', short=True)[:int(0.12 * SR)]
        k = lowpass(highpass(cut('queen', 0.255, 0.292), 1400), 4200)
        x = xfade(level(k, 0.13), level(w, 0.11), int(0.006 * SR))
    x = level(x, LOUD[kind] * (0.7 if l == 'th' else 1.0))  # /θ/ rất nhẹ: nâng cho bé nghe rõ
    return fade(x, 0.003 if kind in ('burst', 'vstop') else 0.015, 0.008 if kind == 'burst' else 0.02 if kind == 'vstop' else 0.04)


def f0_at(x, start):
    """Cao độ (Hz) ở một đoạn 40 ms; start là giây (âm = tính từ cuối)."""
    n = int(0.04 * SR)
    i = int(start * SR) if start >= 0 else len(x) + int(start * SR)
    return f0(np.concatenate([x[i:i + n]] * 3))


VOWEL_UNITS = {'a', 'i', 'o', 'e', 'u', 'ee', 'oo', 'ar', 'or'}


def blend(word):
    """word: chuỗi chữ (mỗi chữ một âm) hoặc danh sách âm ['sh', 'i', 'p'] khi có cặp chữ."""
    units = list(word)
    cache = {}
    def vow(c):
        if c not in cache: cache[c] = make(c, short=True)
        return cache[c]
    parts = []
    for k, c in enumerate(units):
        tune = None
        if c in set(NASAL) | {'ng'}:  # âm vang sát nguyên âm: kéo cao độ khớp điểm cuối nguyên âm đứng trước (hoặc điểm đầu nguyên âm đứng sau)
            if k > 0 and units[k - 1] in VOWEL_UNITS: tune = f0_at(vow(units[k - 1]), -0.09)
            elif k + 1 < len(units) and units[k + 1] in VOWEL_UNITS: tune = f0_at(vow(units[k + 1]), 0.03)
        if c in set('dgb'):
            if k + 1 < len(units) and units[k + 1] in VOWEL_UNITS: tune = f0_at(vow(units[k + 1]), 0.03)
            elif k > 0 and units[k - 1] in VOWEL_UNITS: tune = f0_at(vow(units[k - 1]), -0.03) * 0.93  # đúng cao độ cuối nguyên âm rồi hạ nhẹ
        parts.append(vow(c) if c in VOWEL_UNITS else make(c, short=True, tune=tune, initial=(k == 0)))
    out = parts[0]
    ends = [len(parts[0])]
    for p in parts[1:]:
        ov = int((0.03 if len(p) > 0.15 * SR else 0.004) * SR)
        out = xfade(out, p, ov, power=True)
        ends.append(len(out))
    return fade(out, 0.004, 0.03), [round(e / SR, 3) for e in ends]


def ensure_stage_sources(letters):
    os.makedirs(AUD, exist_ok=True)
    need = {SRC[l][0] for l in letters} | ({'kite', 'cake'} if 'sh' in letters else set())
    for w, rel in SRC_ORIGIN.items():
        if w not in need: continue
        dst = os.path.join(AUD, f'src-{w}.mp3')
        if not os.path.exists(dst): shutil.copy(os.path.join(ROOT, '..', rel), dst)


def main(stage=1):
    sys.path.insert(0, HERE)
    use_stage(stage)
    letters = STAGE_LETTERS[stage]
    if stage == 1:
        ensure_sources()
        for w in EXTRA: assert os.path.exists(os.path.join(AUD, f'src-{w}.mp3')), f'thiếu src-{w}.mp3'
    else:
        ensure_stage_sources(letters)
    nas_ref = f0(cut(*SRC['i'][:3])) if stage == 1 else None
    for l in letters:
        tune = None
        if l == 'n': tune = nas_ref
        if l == 'ng': tune = f0(cut(*SRC['i'][:3]))
        if l == 'r': tune = f0(cut(*SRC['i'][:3]))  # r giọng máy hơi trầm: kéo cho cùng tầm giọng các âm khác
        save(make(l, tune=tune), os.path.join(AUD, f's-{l}.mp3'))
    for st in range(1, stage):  # bé chạm chữ trong từ ghép phải nghe được MỌI âm đã học: chép âm các chặng trước vào gói này
        for f in os.listdir(os.path.join(ROOT, f'ph-{st}', 'audio')):
            if f.startswith('s-') and not os.path.exists(os.path.join(AUD, f)): shutil.copy(os.path.join(ROOT, f'ph-{st}', 'audio', f), os.path.join(AUD, f))
    if stage == 5:
        for l in ('ai', 'ei'): save(make(l), os.path.join(AUD, f's-{l}.mp3'))  # âm dài riêng của Unit lớp 2 (không thuộc chữ của chặng)
    if stage == 3: shutil.copy(os.path.join(ROOT, 'ph-2', 'audio', 's-k.mp3'), os.path.join(AUD, 's-ck.mp3'))  # ck đọc /k/
    if stage == 4: shutil.move(os.path.join(AUD, 's-q.mp3'), os.path.join(AUD, 's-qu.mp3'))  # chữ qu đọc /kw/
    lesson_f = os.path.join(PACK, 'lesson.json')
    lesson = json.load(open(lesson_f, encoding='utf-8'))
    for b in lesson['blends']:
        x, t = blend(b.get('g') or b['w'])
        save(x, os.path.join(AUD, f'b-{b["w"]}.mp3'))
        b['t'] = t
    json.dump(lesson, open(lesson_f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if stage == 5: trim_readers(); cut_reader_heads(); compose_readers()
    trim_silence()
    rec = fix_tricky()
    normalize_words()
    record_fixed(rec)
    cut_words = ['tas'] if stage == 1 else [(n[k], n.get('g' if k == 'w' else 'dg')) for n in lesson['nonsense'] for k in ('w', 'd')]  # kể cả đáp án nhiễu (bé bấm nghe)
    for w in cut_words:  # từ vô nghĩa đọc bằng đúng các âm đã đạt
        w, units = (w, None) if isinstance(w, str) else w
        x, _ = blend(units or w)
        save(np.concatenate([np.zeros(int(0.06 * SR), dtype=np.float32), x, np.zeros(int(0.06 * SR), dtype=np.float32)]), os.path.join(AUD, f'w-{w}.mp3'))
    import qa.phonics_sounds as Q
    bad = Q.check_all(AUD, letters)
    print(f'Đã làm {len(letters)} âm + {len(lesson["blends"])} từ ghép (chặng {stage});', 'lỗi đo:', bad or 'không')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 1)
