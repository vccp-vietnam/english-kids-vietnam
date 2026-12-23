"""Chant ngắn có nhịp cho mẫu "âm trong từ của bài": p p p – pan! / p p p – pot! / p p p – pig! / pop!
Ghép hoàn toàn từ file đã đạt kiểm (s-p, w-pan, w-pot, w-pig) nên không phải sinh giọng mới.
Chạy: python3 tools/soundword_chant.py  → content/phonics/ph-1/audio/chant-p.mp3
In ra mốc thời gian để dán vào app/modules/m19-phonics/soundword.tsx (CHANT_BEATS)."""
import subprocess, numpy as np
SR = 24000
A = 'content/phonics/'
BEAT = 0.62

def load(f):
    b = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'])
    return np.frombuffer(b, dtype=np.int16).astype(np.float32) / 32768

def rms(x): return float(np.sqrt(np.mean(x ** 2)))

p = load(A + 'ph-1/audio/s-p.mp3')
words = [('pan', load(A + 'ph-1/audio/w-pan.mp3')), ('pot', load(A + 'ph-2/audio/w-pot.mp3')), ('pig', load(A + 'ph-2/audio/w-pig.mp3'))]
tgt = 0.1  # ≈ −20 dB
words = [(n, w * tgt / rms(w)) for n, w in words]
p = p * (tgt * 1.0) / rms(p)
t = 0.1
beats = []  # (giây, loại, từ)
out = np.zeros(int((t + 4 * 4 * BEAT + 1.5) * SR), dtype=np.float32)
def put(x, at):
    i = int(at * SR); out[i:i + len(x)] += x[: len(out) - i]
for n, w in words:
    for k in range(3):
        put(p, t); beats.append((round(t, 2), 'p', n)); t += BEAT
    put(w, t); beats.append((round(t, 2), 'w', n)); t += 4 * BEAT - 3 * BEAT + 0.62  # từ chiếm 1 nhịp + nghỉ
put(p * 1.1, t); beats.append((round(t, 2), 'pop', 'pop')); end = t + 0.5
out = out[: int((end + 0.1) * SR)]
out = np.clip(out, -0.98, 0.98)
raw = (out * 32767).astype(np.int16).tobytes()
f = A + 'ph-1/audio/chant-p.mp3'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '48k', f], input=raw, check=True)
print(f, round(end + 0.1, 2), 's')
print(beats)
