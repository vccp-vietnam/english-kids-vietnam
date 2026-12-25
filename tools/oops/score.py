"""Máy nghe lại từng lần đọc: chép lời (Whisper) và đo độ lên xuống giọng."""
import glob, json, os, re, librosa, numpy as np
from faster_whisper import WhisperModel
from script import LINES
m = WhisperModel('small.en', compute_type='int8'); out = {}
for f in sorted(glob.glob('takes/*.wav')):
    i = int(os.path.basename(f)[:2]); y, sr = librosa.load(f, sr=16000)
    txt = ' '.join(s.text for s in m.transcribe(y, beam_size=5)[0])
    f0 = librosa.pyin(y, fmin=80, fmax=700, sr=sr)[0]; f0 = f0[~np.isnan(f0)]
    out[os.path.basename(f)] = dict(want=LINES[i][2], heard=txt.strip(), dur=round(len(y) / sr, 2), f0=float(np.median(f0)) if len(f0) else 0,
                                    var=float(np.std(12 * np.log2(f0 / np.median(f0)))) if len(f0) else 0)
json.dump(out, open(f"out/score-n{os.environ['SHARD'][0]}.json", 'w'), ensure_ascii=False, indent=1)
