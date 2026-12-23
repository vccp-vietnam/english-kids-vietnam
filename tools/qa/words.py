"""
Soát phát âm TỪ ĐƠN, và tiếng thừa ở đầu/cuối CỤM TỪ, CÂU (từ ngắn dễ sai nhất: không có câu xung quanh để đoán).
Whisper chỉ so chữ nên lọt lỗi kiểu "egg" → "leg", "socks" → "sesocks". Ở đây máy nhận ÂM (wav2vec2, nhãn IPA của espeak)
chấm trực tiếp chuỗi âm chuẩn Anh-Mỹ so với mọi chuỗi lệch 1 âm (chen âm, thay âm, mất âm).
  margin > 0: chuỗi chuẩn khớp nhất. margin < 0: máy nghe ra chuỗi khác (ghi ở "hear") → từ nghi ngờ.
Tai thứ hai là Whisper (so theo âm, nên "sun/son" vẫn tính đúng). Từ nghi ngờ được đọc lại theo các câu dẫn khác nhau, giữ bản sạch nhất.
Dùng:  python tools/qa/words.py fix [i/n]   chấm từ mới/đã đổi, từ nghi ngờ thì đọc lại; ghi tools/qa/words.json
                                               và phrases.json (máy i/n ghi …-<i>.json)
       python tools/qa/words.py check       không cần máy nhận âm: báo lỗi nếu còn từ nghi ngờ chưa ai xét trong words-reviewed.json
"""
import glob, json, os, re, subprocess, sys
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from tts import LEAD_INS, LIGHT, SR, VOICES, fingerprint, is_word, normalize, speak

MODEL = 'facebook/wav2vec2-lv-60-espeak-cv-ft'
PHONES = 'p b t d k ɡ f v θ ð s z ʃ ʒ tʃ dʒ m n ŋ l ɹ w j h i iː ɪ ɛ æ ɑː ɔː ʌ ə ʊ uː ɚ ɜː eɪ aɪ aʊ oʊ ɔɪ'.split()
# Cặp âm máy hay lẫn mà tai người coi như một trong giọng Mỹ → không tính là sai
SAME = [set(x.split()) for x in ('i iː ɪ|ɔː ɑː ɔ ɑ ɔːɹ ɑːɹ|ə ʌ ᵻ ɐ|ɚ ɜː ɹ ə|t ɾ d|uː ʊ u|oʊ ɔː o|əl l|eɪ ɛ|ʔ t'.replace('i iː ɪ', 'i iː').split('|'))]

SPLIT = {'ɪɹ': ['iː', 'ɹ'], 'ɛɹ': ['ɛ', 'ɹ'], 'ʊɹ': ['ʊ', 'ɹ'], 'ɔːɹ': ['ɔː', 'ɹ'], 'oːɹ': ['oʊ', 'ɹ'], 'ɑːɹ': ['ɑː', 'ɹ'], 'aɪɚ': ['aɪ', 'ɚ'],
         'aɪə': ['aɪ', 'ə'], 'iə': ['iː', 'ə'], 'əl': ['ə', 'l'], 'n̩': ['ə', 'n']}
MISAKI = {'A': 'eɪ', 'I': 'aɪ', 'O': 'oʊ', 'W': 'aʊ', 'Y': 'ɔɪ', 'ʤ': 'dʒ', 'ʧ': 'tʃ', 'T': 'ɾ', 'i': 'iː', 'u': 'uː', 'ɔ': 'ɔː', 'ɑ': 'ɑː', 'ɜɹ': 'ɜː', 'æː': 'æ', 'ɪː': 'ɪ'}
VARIANTS = {  # cách đọc Mỹ khác cũng đúng (từ điển), espeak chỉ cho một cách
    'envelope': 'ɛ n v ə l oʊ p', 'february': 'f ɛ b j uː ɛ ɹ i|f ɛ b j uː w ɛ ɹ i', 'zero': 'z iː ɹ oʊ', 'pancake': 'p æ n k eɪ k', 'areca': 'ə ɹ iː k ə',
    'monorail': 'm ɑː n ə ɹ eɪ l|m ɑː n ɚ ɹ eɪ l', 'beautiful': 'b j uː ɾ ə f əl|b j uː ɾ ɪ f əl', 'pagoda': 'p ə ɡ oʊ ɾ ə', 'canyon': 'k æ n j ə n',
    'kimono': 'k ə m oʊ n oʊ', 'eggplant': 'ɛ ɡ p l æ n t', 'lollipop': 'l ɑː l i p ɑː p', 'abacus': 'æ b ə k ə s', 'betel': 'b iː ɾ əl', 'croissant': 'k ɹ ə s ɑː n t|k w ɑː s ɑː n t',
    'fungi': 'f ʌ ŋ ɡ aɪ|f ʌ n dʒ aɪ', 'iguana': 'ɪ ɡ w ɑː n ə', 'jellyfish': 'dʒ ɛ l i f ɪ ʃ', 'kangaroo': 'k æ ŋ ɡ ə ɹ uː|k æ ŋ ɡ ɚ ɹ uː', 'millilitre': 'm ɪ l ə l iː ɾ ɚ',
    'mosquito': 'm ə s k iː ɾ oʊ', 'raincoat': 'ɹ eɪ n k oʊ t', 'regroup': 'ɹ iː ɡ ɹ uː p', 'yo-yo': 'j oʊ j oʊ', 'zebu': 'z iː b uː', 'homeland': 'h oʊ m l æ n d',
    'snowman': 's n oʊ m æ n', 'trousers': 't ɹ aʊ z ɚ z', 'million': 'm ɪ l j ə n', 'billion': 'b ɪ l j ə n', 'onion': 'ʌ n j ə n', 'italian': 'ɪ t æ l j ə n', 'volleyball': 'v ɑː l i b ɔː l',
    'reuse': 'ɹ iː j uː s|ɹ iː j uː z', 'hundredths': 'h ʌ n d ɹ ə d θ s|h ʌ n d ɹ ə θ s', 'p.e': 'p iː iː', 'ms': 'm ɪ z',
}
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'words.json')
PHRASES = OUT.replace('words.json', 'phrases.json')
REVIEWED = OUT.replace('words.json', 'words-reviewed.json')


def plain(text):
    return re.sub(r'\[([^\]]+)\]\(/[^)]+/\)', r'\1', text)


def same(a, b):
    return a == b or any(a in s and b in s for s in SAME)


def load(path, sr=16000):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout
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

    def wants(self, text, voice):
        """Các chuỗi âm chuẩn chấp nhận: theo espeak và theo âm đã ép trong tts.py; âm ghép (ɪɹ, aɪɚ…) tính cả dạng tách."""
        word = plain(text).strip('.!?')
        out = [self.ipa(word)]
        forced = re.fullmatch(r'\[[^\]]+\]\(/([^)]+)/\)[.!?]?', normalize(text, voice))
        if forced:
            out = [self.misaki(forced.group(1))]
        out += [v.split() for v in VARIANTS.get(word.lower(), '').split('|') if v]
        out += [[q for p in w for q in SPLIT.get(p, [p])] for w in out]
        return [list(w) for w in dict.fromkeys(map(tuple, out)) if w and all(p in self.v for p in w)]

    def misaki(self, ph):
        ph = re.sub('[ˈˌ ]', '', ph).replace('ᵊl', 'əl')
        return [MISAKI.get(p, p) for p in re.findall(r'əl|ɜɹ|iː|uː|ɪː|æː|.', ph)]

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


def jobs(root='content', phrases=False):
    """khóa → (mục tts, [các file cùng lời đọc]); gói phonics tách riêng vì cắt lặng và mức to khác."""
    out = {}
    for pj in sorted(glob.glob(f'{root}/**/pack.json', recursive=True)):
        d = os.path.dirname(pj)
        meta = json.load(open(pj, encoding='utf-8'))
        for t in meta.get('tts', []):
            t = dict(t, level=meta.get('level'))
            f = os.path.join(d, t['file'])
            if 'sound' in t or '/src-' in f or not os.path.exists(f) or is_word(t) == phrases:
                continue
            if re.search(r'(.)\1\1|^brr', t['text'].lower()):   # tiếng động "Zzz", "Brr": không có chuẩn để chấm (và làm Whisper lặp mãi)
                continue
            k = fingerprint(t) + ('p' if '/phonics/' in f else '')
            out.setdefault(k, (t, []))[1].append(f)
    return out


class Whisper:
    def __init__(self, ear):
        self.ear, self.m = ear, {}

    def hear(self, path, size):
        if size not in self.m:
            from faster_whisper import WhisperModel
            self.m[size] = WhisperModel(size, device='cpu', compute_type='int8')
        segs, _ = self.m[size].transcribe(path, language='en', beam_size=5, condition_on_previous_text=False)
        return ' '.join(s.text for s in segs).strip()

    def ok(self, path, word, wants):
        """(đúng?, chữ nghe được): cùng chữ hoặc cùng âm; mô hình nhỏ nghe sai thì hỏi mô hình lớn hơn."""
        from num2words import num2words
        clean = lambda s: re.sub("[^a-z']", '', re.sub(r'\d+', lambda m: num2words(int(m.group(0))), s.lower()).replace('é', 'e'))
        for size in ('small.en', 'medium.en'):
            got = self.hear(path, size)
            g = clean(got)
            if g and (g == clean(word) or self.ear.ipa(re.sub(r'\d+', lambda m: num2words(int(m.group(0))), got).strip('.!?, ')) in wants):
                return True, got
        return False, got


def judge(ear, wh, path, t):
    """[đạt/nghi ngờ, từ, điểm lệch, lỗi, âm nghe được, Whisper nghe được]"""
    wants = ear.wants(t['text'], t['voice'])
    word = plain(t['text']).strip('.!?')
    lp = ear.logp(load(path))
    m, _, err, fit = max(ear.score(lp, w) for w in wants) if wants else (-99, '', 'không rõ âm chuẩn', -9)
    good, got = wh.ok(path, word, wants)
    edge = re.match(r'chen (\S+)@(\d+)', err)
    extra = edge and m < 0 and int(edge.group(2)) in (0, *[len(w) for w in wants])   # tiếng thừa đầu/cuối từ: không bao giờ cho qua
    first = re.match(r'thay (\S+)→\S+@0', err)
    extra = extra or (first and m < -1 and first.group(1)[0] not in 'iɪɛæɑɔʌəɐʊuɚɜeaoᵻ')   # sai phụ âm đầu cũng vậy
    ok = m >= 0 or (good and not extra and m >= -5)      # lệch nguyên âm nhẹ mà Whisper vẫn nghe đúng từ → đạt
    return ['ok' if ok and good or m >= 1.5 else 'doubt', word, m, '' if m >= 0 else err, ear.free(lp), got]


TAILS = [('ɹ', 'ɹɚə'), ('ɚ', 'ɹɚə'), ('ə', 'əɚɹ'), ('n̩', 'n'), ('ɑ̃', 'n')]   # âm cuối tự nó đã có âm này: "hair", "Mia", "kitten"


def want_phrase(ear, t):
    out = []
    for seg in re.split(r'(\[[^\]]+\]\(/[^)]+/\))', normalize(t['text'].replace('\n', ' '), t['voice'])):
        m = re.fullmatch(r'\[[^\]]+\]\(/([^)]+)/\)', seg)
        out += [p for p in ear.misaki(m.group(1)) if p in ear.v] if m else ear.ipa(seg) if re.search(r'\w', seg) else []
    return out


def judge_phrase(ear, wh, path, t):
    """Như judge() nhưng chỉ soát hai đầu câu (chỗ máy đọc hay chèn tiếng); lời ở giữa so chữ bằng Whisper."""
    import tts_qa
    w, lp, T = want_phrase(ear, t), ear.logp(load(path)), ear.t
    cand = [(w, '')]
    for p in PHONES:
        if p in ear.v and not same(p, w[0]):
            cand += [([p] + w, f'chen {p}@đầu'), ([p] + w[1:], f'thay {w[0]}→{p}@đầu')]
        if p in ear.v and not same(p, w[-1]) and not any(x in w[-1] and p in q for x, q in TAILS):
            cand.append((w + [p], f'chen {p}@cuối'))
    cand += [(['ð', 'ə'] + w, 'chen ðə@đầu')]
    n, ids = lp.shape[0], [[ear.v[p] for p in c] for c, _ in cand]
    ll = -T.nn.functional.ctc_loss(lp[:, None].expand(n, len(ids), lp.shape[1]), T.tensor(sum(ids, [])), T.full((len(ids),), n),
                                   T.tensor([len(x) for x in ids]), blank=ear.blank, reduction='none')
    b = int(ll[1:].argmax()) + 1
    m, err = round(float(ll[0] - ll[b]), 2), cand[b][1]
    text = tts_qa.norm(t['text'].replace('\n', ' '))
    got = tts_qa.norm(wh.hear(path, 'small.en'))
    s = tts_qa.match(text, got)
    vowel = re.match(r'thay (\S+)→(\S+)@đầu', err)
    soft = vowel and all(x[0] in 'iɪɛæɑɔʌəɐʊuɚɜeaoᵻ' for x in vowel.groups()) and m > -4   # nguyên âm đầu đọc nhẹ/mạnh khác nhau: không phải tiếng thừa
    return ['ok' if (m >= -1 or soft) and s >= 0.9 else 'doubt', plain(t['text'])[:80], m, '' if m >= 0 else err, s, got[:80]]


def rank(r):
    if len(r) > 4 and isinstance(r[4], float):   # câu
        return (r[0] == 'ok', min(r[2], 0) + 10 * min(r[4], 0.95))
    return (r[0] == 'ok', min(r[2], 2))


def write(x, t, files):
    """Lưu bản đọc mới; gói phonics giữ đúng lề lặng và mức to của file cũ."""
    kbps, lead = LIGHT.get(t['voice'], ('48k', 0.2))
    for f in files:
        if '/phonics/' in f and os.path.exists(f):
            old = load(f, SR)
            lvl = lambda a: np.sqrt((a[np.abs(a) > 0.02 * np.abs(a).max()] ** 2).mean())
            on = np.where(np.abs(x) > 0.02 * np.abs(x).max())[0]
            y = x[max(0, on[0] - int(0.05 * SR)):on[-1] + int(0.05 * SR)]
            y = y * lvl(old) / lvl(y)
            y = y * min(1, 0.95 / np.abs(y).max())
        else:
            pad = np.zeros(0 if t.get('trim') else int(SR * lead), dtype=np.float32)
            y = np.concatenate([pad, x, pad])
            y = y / np.abs(y).max() * 0.9
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-codec:a', 'libmp3lame', '-b:a', kbps, f],
                       input=(y * 32767).astype(np.int16).tobytes(), check=True)


def fix(part='0/1'):
    import time
    i, n = map(int, part.split('/'))
    stop_at = time.time() + 60 * float(os.environ.get('QA_MINUTES', '1e9'))
    ear = wh = pipe = None
    for phrases, store in ((False, OUT), (True, PHRASES)):
        done = json.load(open(store, encoding='utf-8')) if os.path.exists(store) else {}
        all_jobs = jobs(phrases=phrases)
        done = {k: v for k, v in done.items() if k in all_jobs}
        todo = [k for k in all_jobs if k not in done][i::n]
        print(len(all_jobs), 'câu,' if phrases else 'từ,', len(todo), 'cần chấm', flush=True)
        new, out = {}, store if n == 1 else store.replace('.json', f'-{i}.json')
        for k in todo:
            if time.time() > stop_at:
                break
            if ear is None:
                ear = Ear()
                wh = Whisper(ear)
            t, files = all_jobs[k]
            test = judge_phrase if phrases else judge
            good = lambda r: r[0] == 'ok' and (phrases or r[2] >= 1)
            best, how = test(ear, wh, files[0], t), 'cũ'
            if not good(best) and not (phrases and re.search('/phonics/|/ph-', files[0])):   # câu trong gói, sách phonics đã cắt, nối tay: chỉ chấm, không đọc đè
                if pipe is None:
                    from kokoro import KPipeline
                    pipe = KPipeline(lang_code='a')
                tmp, keep = f'/tmp/word-{i}.mp3', None
                plans = [(0.0, x) for x in LEAD_INS] + ([] if phrases else [(d, x) for d in (0.08, 0.16) for x in LEAD_INS[:4]])
                for faster, lead in plans:
                    x = speak(pipe, t, lead, faster=faster, plain=False)
                    if x is None or len(x) < 0.25 * SR:
                        continue
                    write(x, t, [tmp])
                    r = test(ear, wh, tmp, t)
                    if rank(r) > rank(best):
                        best, how, keep = r, f'{lead} +{faster:.2f}', x
                    if good(best):
                        break
                if keep is not None:
                    write(keep, t, files)
                print(*best, how, sep=' | ', flush=True)
            new[k] = ['ok'] if phrases and best[0] == 'ok' else [*best, how]   # câu đạt thì chỉ ghi 'ok' cho file nhẹ
            if len(new) % 20 == 0:
                save(new if n > 1 else {**done, **new}, out)   # lưu dần: bị ngắt giữa chừng thì lượt sau soát tiếp
        save(new if n > 1 else {**done, **new}, out)


def save(d, out):
    with open(out, 'w', encoding='utf-8') as o:   # mỗi từ một dòng cho dễ xem khác biệt
        o.write('{\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(d[k], ensure_ascii=False)}' for k in sorted(d)) + '\n}\n')


def check():
    reviewed = json.load(open(REVIEWED, encoding='utf-8'))
    bad, left = [], 0
    for phrases, store in ((False, OUT), (True, PHRASES)):
        d, all_jobs = json.load(open(store, encoding='utf-8')), jobs(phrases=phrases)
        left += sum(k not in d for k in all_jobs)
        bad += [f'{k} {d[k][1]}: máy nghe "{d[k][5]}" / {d[k][3]} ({fs[0]})' for k, (_, fs) in all_jobs.items() if k in d and d[k][0] != 'ok' and k not in reviewed
                and not (phrases and (d[k][2] >= -1 or d[k][4] >= 0.9))]   # câu: chỉ chặn khi cả hai máy cùng nghi (tên riêng Việt Whisper hay viết khác)
    print(left, 'chưa chấm,', len(bad), 'nghi ngờ chưa xét')
    print('\n'.join(bad))
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    {'fix': fix, 'check': check}[sys.argv[1]](*sys.argv[2:])
