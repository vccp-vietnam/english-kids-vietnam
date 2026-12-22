"""Thử nghiệm (tạm): các cách đọc khác nhau cho một từ, chấm từng cách."""
import sys, json, os, re, subprocess
sys.path[:0] = ['tools', 'tools/qa']
import numpy as np
from words import Ear
from tts import normalize, trim_onset, SR, VOICES
from kokoro import KPipeline
from faster_whisper import WhisperModel
import torch, scipy.signal as S
W = sys.argv[1].split(',')
pipe = KPipeline(lang_code='a'); ear = Ear(); wh = WhisperModel('medium.en', device='cpu', compute_type='int8')
def carrier(pre, w, sp):
    t = normalize(w, 'narrator')
    r = list(pipe(pre + ' ' + t, voice='af_heart', speed=sp))
    x = np.concatenate([np.asarray(a.audio, dtype=np.float32) for a in r])
    # chỗ nghỉ dài nhất nằm giữa lời dẫn và từ
    h = 120; e = np.array([np.sqrt((x[i:i+h]**2).mean()) for i in range(0, len(x)-h, h)]); q = e < 0.012 * e.max()
    runs, s = [], None
    on = np.where(~q)[0]
    for i in range(on[0], on[-1] + 1):
        if q[i] and s is None: s = i
        if not q[i] and s is not None: runs.append((i - s, s, i)); s = None
    if not runs or max(runs)[0] < 12: return None
    _, s, i = max(runs)
    return x[max(0, i * h - int(.03 * SR)):]
def save(x, p):
    x = np.concatenate([np.zeros(int(.2*SR), np.float32), x, np.zeros(int(.2*SR), np.float32)]); x = x / abs(x).max() * .9
    subprocess.run(['ffmpeg','-y','-v','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-b:a','48k',p], input=(x*32767).astype(np.int16).tobytes(), check=True); return x
os.makedirs('tools/tmp/out', exist_ok=True); R = {}
for w in W:
    want = ear.ipa(w)
    V = {'goc': lambda: trim_onset(list(pipe(normalize(w,'narrator'), voice='af_heart', speed=.8))),
         'tho': lambda: np.concatenate([np.asarray(r.audio) for r in pipe(normalize(w,'narrator'), voice='af_heart', speed=.8)]),
         'okay': lambda: carrier('Okay.', w, .8), 'look': lambda: carrier('Look at this.', w, .8), 'word': lambda: carrier('Say this word:', w, .8),
         'rep': lambda: carrier(normalize(w,'narrator'), w, .8), 'cham': lambda: carrier('Now listen...', w, .8)}
    for k, fn in V.items():
        x = fn()
        if x is None: R[f'{w}-{k}'] = None; continue
        p = f'tools/tmp/out/{w}-{k}.mp3'; save(np.asarray(x, dtype=np.float32), p)
        from words import load
        y = load(p); lp = ear.logp(y)
        seg, _ = wh.transcribe(p, language='en', beam_size=5, condition_on_previous_text=False)
        R[f'{w}-{k}'] = [*ear.score(lp, want), ear.free(lp), ' '.join(s.text for s in seg).strip(), round(len(x)/SR, 2)]
        print(w, k, R[f'{w}-{k}'], flush=True)
json.dump(R, open('tools/tmp/out/cand.json', 'w'), ensure_ascii=False, indent=0)
