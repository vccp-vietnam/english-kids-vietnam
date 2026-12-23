"""Mấy câu một trong hai máy còn ngờ (tạm): thử thêm tốc độ, câu dẫn; chỉ nhận bản cả hai máy đều thấy sạch hơn."""
import sys, json
sys.path[:0] = ['tools', 'tools/qa']
import words as W
from tts import *
i, n = map(int, sys.argv[1].split('/'))
TX = json.load(open('tools/tmp/last.json')); J = W.jobs(phrases=True); O = {}
A = W.Ear(); W.MODEL = 'facebook/wav2vec2-xlsr-53-espeak-cv-ft'; B = W.Ear(); wa, wb = W.Whisper(A), W.Whisper(B); hear = wb.hear; memo = {}
wb.hear = lambda p, s: hear(p, 'large-v3-turbo')
from kokoro import KPipeline
pipe = KPipeline(lang_code='a')
def both(p, t):
    a = W.judge_phrase(A, wa, p, t); b = W.judge_phrase(B, wb, p, t)
    return min(a[2], 0) + min(b[2], 0) + 10 * min(a[4], b[4], .97), a, b
for k in TX[i::n]:
    t, fs = J[k]; best = (*both(fs[0], t), 'cũ', None); old = best[0]
    for d in (0, .08, .16):
        for L in LEAD_INS:
            if best[0] > 9.4: break
            x = speak(pipe, t, L, faster=d, plain=False)
            if x is None: continue
            p = f'/tmp/l{i}.mp3'; W.write(x, t, [p]); r = both(p, t)
            if r[0] > best[0]: best = (*r, f'{L} +{d:.2f}', x)
    if best[4] is not None: W.write(best[4], t, fs)
    O[k] = [t['text'], fs, round(old, 2), round(best[0], 2), best[1], best[2], best[3]]; print(json.dumps(O[k], ensure_ascii=False), flush=True)
    json.dump(O, open(f'tools/tmp/out/last-{i}.json', 'w'), ensure_ascii=False, indent=0)
