"""Sinh "tủ nghĩa từ" cho Thầy Mía 2.0 (M18): mỗi từ tiếng Anh thông dụng là một vectơ nhỏ, để máy đoán được
từ lạ gần với chủ đề nào ("cello" gần "violin" → âm nhạc) mà không cần mạng, không cần AI lớn.

Nguồn: Explosion Vectors (CC0) trong gói en_core_web_lg 3.8 của spaCy; thứ tự từ thông dụng: wordfreq.
Chạy:  tải en_core_web_lg-3.8.0-py3-none-any.whl từ GitHub explosion/spacy-models, giải nén, rồi
       python tools/gen/tutor_vectors.py <thư mục .../en_core_web_lg-3.8.0/vocab>   (cần numpy, msgpack, wordfreq)
Ra:    content/tutor/brain/words.txt (mỗi dòng một từ) và vec.bin (int8, N × DIM, cùng thứ tự).
"""
import os, re, sys
import numpy as np
import msgpack
from wordfreq import top_n_list

N, DIM = 20000, 128
BAD = re.compile(r'.*(fuck|shit|bitch|porn|cunt|nigg|fagg|slut|whore|rapist|dildo|penis|vagin|orgasm|blowjob|boob|pussy).*|(rape[ds]?|raping|horny|nudes?|nudity|tits|cocks?|dicks?|anal|sex|sexy|sexual|sexually|erotic|naked|hentai|milf)')

vocab = sys.argv[1]
out = os.path.join(os.path.dirname(__file__), '../../content/tutor/brain')
V = np.load(f'{vocab}/vectors').astype(np.float32)
k2r = msgpack.unpackb(open(f'{vocab}/key2row', 'rb').read(), strict_map_key=False)


def key(w, m=0xC6A4A7935BD1E995, M=(1 << 64) - 1):
    """MurmurHash64A, seed 1: cách spaCy đánh số từ."""
    b = w.encode(); h = 1 ^ (len(b) * m & M)
    for i in range(0, len(b) // 8 * 8, 8):
        k = int.from_bytes(b[i:i + 8], 'little') * m & M
        h = (h ^ ((k ^ k >> 47) * m & M)) * m & M
    if len(b) % 8:
        h = (h ^ int.from_bytes(b[len(b) // 8 * 8:], 'little')) * m & M
    h = (h ^ h >> 47) * m & M
    return h ^ h >> 47


assert key('dog') == 7562983679033046312

words, rows = [], []
for w in top_n_list('en', 60000):
    if not re.fullmatch(r'[a-z]{2,}|a|i', w) or BAD.fullmatch(w):
        continue
    if key(w) not in k2r:
        continue
    words.append(w); rows.append(k2r[key(w)])
    if len(words) == N:
        break
X = V[rows]
X /= np.linalg.norm(X, axis=1, keepdims=True) + 1e-9
X -= X.mean(0)
_, _, Vt = np.linalg.svd(X, full_matrices=False)
Y = X @ Vt[:DIM].T
Y /= np.linalg.norm(Y, axis=1, keepdims=True) + 1e-9
Q = np.clip(np.round(Y / np.abs(Y).max(1, keepdims=True) * 127), -127, 127).astype(np.int8)
open(f'{out}/words.txt', 'w').write('\n'.join(words) + '\n')
Q.tofile(f'{out}/vec.bin')
print(len(words), 'từ', Q.nbytes, 'byte')
if '--thu' in sys.argv:
    F = Q / np.linalg.norm(Q, axis=1, keepdims=True); ix = {w: i for i, w in enumerate(words)}
    for q in ['cello', 'badminton', 'lego', 'dinosaur', 'swimming', 'youtube', 'cook', 'grandma', 'homework']:
        if q in ix:
            s = F @ F[ix[q]]; print(q, [words[i] for i in np.argsort(-s)[1:9]])
