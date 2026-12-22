"""
Soát phát âm TỪ ĐƠN (từ ngắn dễ sai nhất: không có câu xung quanh để đoán).
Whisper chỉ so chữ nên lọt lỗi kiểu "egg" → "leg", "socks" → "sesocks". Ở đây máy nhận ÂM (wav2vec2, nhãn IPA của espeak)
chấm trực tiếp chuỗi âm chuẩn Anh-Mỹ so với mọi chuỗi lệch 1 âm (chen âm, thay âm, mất âm).
  margin > 0: chuỗi chuẩn khớp nhất. margin < 0: máy nghe ra chuỗi khác (ghi ở "hear") → từ nghi ngờ.
Dùng:  python tools/qa/words.py audit [i/n]     → /tmp/words-<i>.json
"""
import glob, json, os, re, subprocess, sys
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from tts import fingerprint, normalize

MODEL = 'facebook/wav2vec2-lv-60-espeak-cv-ft'
PHONES = 'p b t d k ɡ f v θ ð s z ʃ ʒ tʃ dʒ m n ŋ l ɹ w j h i iː ɪ ɛ æ ɑː ɔː ʌ ə ʊ uː ɚ ɜː eɪ aɪ aʊ oʊ ɔɪ'.split()
# Cặp âm máy hay lẫn mà tai người coi như một trong giọng Mỹ → không tính là sai
SAME = [set(x.split()) for x in ('i iː ɪ|ɔː ɑː ɔ ɑ ɔːɹ ɑːɹ|ə ʌ ᵻ ɐ|ɚ ɜː ɹ ə|t ɾ d|uː ʊ u|oʊ ɔː o|əl l|eɪ ɛ|ʔ t'.replace('i iː ɪ', 'i iː').split('|'))]


def same(a, b):
    return a == b or any(a in s and b in s for s in SAME)


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768


class Ear:
    def __init__(self):
        import torch
        from huggingface_hub import hf_hub_download
        from transformers import Wav2Vec2ForCTC
        self.t = torch
        self.m = Wav2Vec2ForCTC.from_pretrained(MODEL).eval()
        self.v = json.load(open(hf_hub_download(MODEL, 'vocab.json')))
        self.iv = {i: p for p, i in self.v.items()}
        self.blank = self.m.config.pad_token_id

    def ipa(self, text):
        from phonemizer import phonemize
        from phonemizer.separator import Separator
        s = phonemize(text, language='en-us', backend='espeak', strip=True, with_stress=False, separator=Separator(phone=' ', word='|', syllable=''))
        return [p for p in s.replace('|', ' ').split() if p in self.v]

    def logp(self, x):
        x = (x - x.mean()) / (x.std() + 1e-7)
        with self.t.no_grad():
            return self.t.log_softmax(self.m(self.t.tensor(x)[None]).logits[0], -1)

    def free(self, lp):
        out, last = [], None
        for i in lp.argmax(-1).tolist():
            if i != last and i != self.blank and not self.iv[i].startswith('<'):
                out.append(self.iv[i])
            last = i
        return ' '.join(out)

    def score(self, lp, want):
        """(margin, chuỗi nghe rõ nhất, kiểu lỗi, âm đầu có chen không)"""
        cand = [(want, 'ok')]
        for i in range(len(want) + 1):
            for p in PHONES:
                if p not in self.v:
                    continue
                near = want[i - 1:i] + want[i:i + 1]
                if not any(same(p, q) for q in near):
                    cand.append((want[:i] + [p] + want[i:], f'chen {p}@{i}'))
                if i < len(want) and not same(p, want[i]):
                    cand.append((want[:i] + [p] + want[i + 1:], f'thay {want[i]}→{p}@{i}'))
            if i < len(want) and len(want) > 1:
                cand.append((want[:i] + want[i + 1:], f'mất {want[i]}@{i}'))
        t = self.t
        T = lp.shape[0]
        ids = [[self.v[p] for p in c] for c, _ in cand]
        loss = t.nn.functional.ctc_loss(lp[:, None].expand(T, len(cand), lp.shape[1]), t.tensor(sum(ids, [])), t.full((len(cand),), T),
                                        t.tensor([len(i) for i in ids]), blank=self.blank, reduction='none', zero_infinity=False)
        ll = -loss
        order = t.argsort(ll[1:], descending=True)[:1] + 1
        b = int(order[0])
        return round(float(ll[0] - ll[b]), 2), ' '.join(cand[b][0]), cand[b][1], round(float(ll[0]) / max(1, len(want)), 2)


def jobs(root='content'):
    for pj in sorted(glob.glob(f'{root}/**/pack.json', recursive=True)):
        d = os.path.dirname(pj)
        meta = json.load(open(pj, encoding='utf-8'))
        for t in meta.get('tts', []):
            if len(t['text'].split()) != 1 or 'sound' in t or t.get('pause'):
                continue
            t = dict(t, level=meta.get('level'))
            f = os.path.join(d, t['file'])
            if os.path.exists(f):
                yield f, t


def plain(text):
    return re.sub(r'\[([^\]]+)\]\(/[^)]+/\)', r'\1', text)


def audit(part='0/1'):
    i, n = map(int, part.split('/'))
    ear, out, seen = Ear(), {}, set()
    todo = []
    for f, t in jobs():
        k = fingerprint(t) + ('p' if '/phonics/' in f else '')
        if k not in seen:
            seen.add(k)
            todo.append((k, f, t))
    for k, f, t in todo[i::n]:
        want = ear.ipa(plain(t['text']).strip('.!?'))
        if not want:
            continue
        lp = ear.logp(load(f))
        out[k] = [t['text'], f, ' '.join(want), *ear.score(lp, want), ear.free(lp)]
    json.dump(out, open(f'/tmp/words-{i}.json', 'w'), ensure_ascii=False, indent=0)
    print(len(out), 'từ')


if __name__ == '__main__':
    {'audit': audit}[sys.argv[1]](*sys.argv[2:])
