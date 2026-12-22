"""Nghe lại độc lập (tạm): hai mô hình KHÁC với lúc chọn bản đọc — wav2vec2 xlsr-53 và Whisper large-v3-turbo. Chấm từng file thật trong repo."""
import sys, json, hashlib
sys.path.insert(0, 'tools/qa')
import words
words.MODEL = 'facebook/wav2vec2-xlsr-53-espeak-cv-ft'
i, n = map(int, sys.argv[1].split('/'))
ear = words.Ear(); wh = words.Whisper(ear); R = {}
hear = wh.hear
wh.hear = lambda p, size: hear(p, 'large-v3-turbo')
J = words.jobs()
for k in list(J)[i::n]:
    t, fs = J[k]
    wants = ear.wants(t['text'], t['voice'])
    lp = ear.logp(words.load(fs[0]))
    s = max(ear.score(lp, w) for w in wants) if wants else (-99, '', '?', 0)
    ok, got = wh.ok(fs[0], t['text'].strip('.!?'), wants)
    R[k] = [ok, words.plain(t['text']), s[0], s[2], ear.free(lp), got, fs[0]]
    print(R[k], flush=True)
json.dump(R, open(f'tools/tmp/out/verify-{i}.json', 'w'), ensure_ascii=False, indent=0)
