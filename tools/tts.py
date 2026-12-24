"""
Sinh giọng đọc cho gói nội dung bằng Kokoro-82M (Apache 2.0).
Chạy trên GitHub Actions (quy trình "Sinh giọng đọc"). Mỗi gói khai các câu cần đọc trong pack.json → "tts":
  {"file": "audio/w-cat.mp3", "text": "cat", "voice": "pu" | "sam" | "narrator" | "mia", "speed"?: 0.8, "pause"?: 0.9}
Chant/bài thơ: viết mỗi câu một dòng ("\n") và khai "pause" (giây) → mỗi dòng đọc riêng, nghỉ đúng nhịp giữa các dòng.
Chỉ đọc câu mới hoặc câu đã sửa (so dấu vân tay trong audio/.tts.json).
"""
import glob, hashlib, json, os, re, subprocess, sys, unicodedata

VOICES = {  # giọng Kokoro (Anh-Mỹ) cho từng nhân vật, tốc độ mặc định
    'pu': ('am_puck', 0.95),        # Pu: bạn trai
    'sam': ('af_bella', 0.95),      # Lucky: bạn gái
    'narrator': ('af_heart', 0.9),  # Người kể: giọng nữ ấm
    'mia': ('am_michael', 0.864),   # Thầy Mía: giọng đàn ông trẻ, trong sáng (mẫu 2, anh Phúc chọn 23/12), nâng giọng ở PITCH
}
PITCH = {'mia': 1.1}  # đọc xong nén thời gian 1,1 lần: giọng cao và sáng hơn (tốc độ nghe được = 0,864 × 1,1 = 0,95)
ENC = {'mia': (['-abr', '1', '-b:a', '30k'], 0.08)}  # nén nhẹ và lề ngắn (hàng nghìn câu)
ENC_DEFAULT = (['-b:a', '32k'], 0.2)   # câu dài: nén nhẹ (anh Phúc nghe mẫu, duyệt 24/12) để dành chỗ cho Thư viện
ENC_SHORT = (['-b:a', '48k'], 0.2)     # từ đơn, cụm ngắn, mảnh nối câu: giữ rõ âm
VOICE_LEX = {'mia': {  # tên riêng trong lời Thầy Mía (để riêng cho khỏi phải đọc lại các gói cũ)
    'Linh': 'lˈɪŋ', 'Khoa': 'kwˈɑ', 'Kiet': 'kjˈɛt', 'Minh': 'mˈɪŋ', 'Binh': 'bˈɪŋ', 'Huong': 'hwˈɔŋ', 'Ngo': 'nˈO', 'Nha': 'njˈɑ', 'Nhi': 'njˈi',
    'Phong': 'fˈɔŋ', 'Quan': 'kwˈɑn', 'Quoc': 'kwˈɔk', 'Vy': 'vˈi', 'Hoa': 'hwˈɑ', 'Hoan': 'hwˈɑn', 'Tuan': 'twˈɑn', 'Nam': 'nˈɑm', 'Lan': 'lˈɑn',
    'Brr': 'bəɹɹˈɜɹ', 'Zzz': 'zˈɜz', 'Annyeong': 'ˈɑnjʌŋ', 'Ni hao': 'nˈi hˈW', 'Kiem': 'kˈiəm',
}}
SR = 24000

# ---- Chuẩn hóa phát âm (đã soát bằng misaki G2P cho toàn bộ câu) ----
# Cú pháp [chữ](/âm/) = ép máy đọc đúng âm (ký hiệu misaki, Anh-Mỹ).
LEX = {  # từ/cụm → âm chuẩn
    'live': 'lˈɪv', 'lives': 'lˈɪvz',            # động từ "sống" (máy hay đọc /laɪv/)
    'close': 'klˈOz',                            # "đóng" (máy đọc /kloʊs/ khi đứng một mình)
    'Shh': 'ʃʃʃ',
    'Hoi An': 'hˈY ˈɑn', 'Hoa Binh': 'hwˈɑ bˈɪŋ', 'Le Loi': 'lˈA lˈY', 'Tran Phu': 'ʧˈɑn fˈu',
    'Hue': 'hwˈA', 'banh chung': 'bˈæn ʧˈʊŋ', 'Viet Nam': 'vjˈɛt nˈɑm', 'Ha Noi': 'hˈɑ nˈY',
}
LETTER = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ',
                  ['ˈA', 'bˈi', 'sˈi', 'dˈi', 'ˈi', 'ˈɛf', 'ʤˈi', 'ˈAʧ', 'ˈI', 'ʤˈA', 'kˈA', 'ˈɛl', 'ˈɛm', 'ˈɛn', 'ˈO',
                   'pˈi', 'kjˈu', 'ˈɑɹ', 'ˈɛs', 'tˈi', 'jˈu', 'vˈi', 'dˈʌbᵊlju', 'ˈɛks', 'wˈI', 'zˈi']))
WORDS = {  # từ máy không có trong từ điển (tên nhân vật, từ ghép, tiếng động) → âm Mỹ; tự nhận số nhiều/sở hữu
    'Pu': 'pˈu', 'Chi': 'ʧˈi', 'Mai': 'mˈI', 'Tet': 'tˈɛt', 'Akio': 'ɑkˈiO', 'mooncake': 'mˈunkˌAk', 'starfruit': 'stˈɑɹfɹˌut',
    'sandcastle': 'sˈændkˌæsᵊl', 'pictogram': 'pˈɪktəɡɹˌæm', 'decimetre': 'dˈɛsəmˌiTəɹ', 'café': 'kæfˈA',
    'tock': 'tˈɑk', 'choo': 'ʧˈu', 'blub': 'blˈʌb', 'plip': 'plˈɪp', 'wheee': 'wˈiː',
}
SOLO = {  # từ chức năng đứng một mình (thẻ từ, câu một chữ): máy đọc nhẹ, lướt → ép nhấn rõ
    'go': 'ɡˈO', 'up': 'ˈʌp', 'on': 'ˈɔn', 'she': 'ʃˈi', "i'll": 'ˈIl', "we'll": 'wˈil', "she'll": 'ʃˈil', 'near': 'nˈɪɹ',
    'the': 'ðˈə', 'what': 'wˈʌt', 'not': 'nˈɑt', 'they': 'ðˈA', 'me': 'mˈi', 'why': 'wˈI', 'where': 'wˈɛɹ',
}
VIET = {'Cảm ơn': 'kˈɑm ˈʌn', 'bạn thân': 'bˈɑn tˈʌn', 'Ộp': 'ˈOp'}   # tiếng Việt còn dấu trong truyện
PHRASE = [(r'^get up(?=\.?$)', 'get [up](/ˈʌp/)'), (r'\bAnd you(?=\?)', 'And [you](/jˈu/)'), (r'\bMe(?=!)', '[Me](/mˈi/)')]
KEEP_CAPS = {'OK', 'ROAR', 'I'}
UNIT = {'cm': 'centimetre', 'mm': 'millimetre', 'dm': 'decimetre', 'km': 'kilometre', 'm': 'metre',
        'kg': 'kilogram', 'g': 'gram', 'ml': 'millilitre', 'l': 'litre', 't': 'tonne'}


def spell(word):
    return f'[{word}](/' + ' '.join(LETTER[c] for c in word) + '/)'


def normalize(text, voice=None):
    """Câu đưa vào máy đọc: sửa số, đơn vị, chữ viết tắt, tên riêng, từ đồng hình."""
    keep = []
    def stash(m):  # giữ nguyên phần [..](/../) đã ép âm
        keep.append(m.group(0)); return f'\x00{len(keep) - 1}\x00'
    t = re.sub(r'\[[^\]]+\]\(/[^)]+/\)', stash, text)
    for k, v in VIET.items():
        t = t.replace(k, stash_ph(k, v, keep)) if k in t else t
    t = re.sub(r'\S*[ĂăĐđƠơƯưẠ-ỹ]\S*', lambda m: ''.join(c for c in unicodedata.normalize('NFD', m.group(0).replace('đ', 'd').replace('Đ', 'D'))
               if not unicodedata.combining(c)), t)   # Tư → Tu (máy gặp chữ có dấu thì đọc "letter one E…")
    while re.search(r'(?<=\d) (?=\d{3}\b)', t):          # 45 300 → 45300 (cách nhóm số kiểu Việt)
        t = re.sub(r'(?<=\d) (?=\d{3}\b)', '', t)
    def thousands(m):  # 1500 → "1 thousand 500" (máy hay đọc "fifteen hundred"); năm 1900–2099 giữ nguyên
        n = int(m.group(0))
        if 1900 <= n <= 2099 and not re.match(r' ?(kg|g|m|km|cm|ml|l|dong|people|students)\b', t[m.end():]):
            return m.group(0)
        return f'{n // 1000} thousand' + (f' {n % 1000}' if n % 1000 else '')
    t = re.sub(r'(?<![\d.,])\d{4}(?![\d.,])', thousands, t)
    t = re.sub(r'\b(\d+(?:\.\d+)?) ?(cm|mm|dm|km|kg|ml|m|g|l|t)\b(?![²³/])',
               lambda m: m.group(1) + ' ' + UNIT[m.group(2)] + ('' if m.group(1) == '1' else 's'), t)
    t = re.sub(r'(?<=\d) : (?=\d)', ' to ', t)                                # tỉ số 3 : 4 → 3 to 4
    t = re.sub(r'\b(\d{1,2}):(\d\d)\b', lambda m: m.group(1) + (" o'clock" if m.group(2) == '00'
               else ' oh ' + m.group(2)[1] if m.group(2)[0] == '0' else ' ' + m.group(2)), t)   # 7:15 → 7 15
    t = re.sub(r' ?\(((?:square|cubic) )?(cm|mm|dm|km|kg|ml|m|g|l)\)',
               lambda m: ' in ' + (m.group(1) or '') + UNIT[m.group(2)] + 's', t)   # (cm) → in centimetres
    t = re.sub(r"(?<![\w\[])(" + '|'.join(sorted(WORDS, key=len, reverse=True)) + r")(s|'s)?(?![\w\]])",
               lambda m: stash_ph(m.group(0), word_ph(m), keep), t, flags=re.I)
    for k in VOICE_LEX.get(voice, {}):
        t = re.sub(r'(?<![\w\[])' + k + r'(?![\w\]])', lambda m: stash_ph(m.group(0), VOICE_LEX[voice][k], keep), t)
    for k in sorted(LEX, key=len, reverse=True):
        t = re.sub(r'(?<![\w\[])' + re.escape(k) + r'(?![\w\]])', lambda m: stash_ph(m.group(0), LEX[k], keep), t)
    if not re.search(r'\b(yesterday|last|ago)\b', t):    # "read" hiện tại /riːd/
        t = re.sub(r'\bread\b', lambda m: stash_ph('read', 'ɹˈid', keep), t)
    # Chữ viết tắt, số La Mã, tên điểm (AB, IT, PE, VII) → đọc từng chữ cái
    t = re.sub(r'\b[A-Z]{2,4}\b', lambda m: m.group(0) if m.group(0) in KEEP_CAPS else stash_ph(m.group(0), None, keep), t)
    # Chữ "A" là tên điểm/đỉnh (point A, from A to B) — không phải mạo từ
    t = re.sub(r'\b(point|from|and|to|line|side|angle|corner|vertex|segment) A\b', lambda m: m.group(1) + ' ' + stash_ph('A', None, keep), t, flags=re.I)
    t = re.sub(r'\bA(?=[,.!?]| (?:to|and|is)\b)', lambda m: stash_ph('A', None, keep), t)
    t = t.strip()
    m = re.fullmatch(r"([A-Za-z']+)([.!?]?)", t)
    if m and m.group(1).lower() in SOLO:
        t = stash_ph(m.group(1), SOLO[m.group(1).lower()], keep) + m.group(2)
    for k, v in PHRASE:
        t = re.sub(k, lambda _m: stash_ph_raw(v, keep), t)
    if t and len(t.split()) <= 3 and t[-1] not in '.!?':   # từ đơn: thêm dấu chấm cho ngữ điệu tự nhiên, không bị cụt
        t += '.'
    return re.sub(r'\x00(\d+)\x00', lambda m: keep[int(m.group(1))], t)


def word_ph(m):
    base = next(v for k, v in WORDS.items() if k.lower() == m.group(1).lower())
    if not m.group(2):
        return base
    return base + ('s' if base[-1] in 'ptkfθ' else 'z')


def stash_ph_raw(v, keep):
    keep.append(v)
    return f'\x00{len(keep) - 1}\x00'


def stash_ph(word, ph, keep):
    keep.append(f'[{word}](/{ph}/)' if ph else spell(word))
    return f'\x00{len(keep) - 1}\x00'

# Câu dài (> 3 chữ, không phải chant): đọc chậm, rõ theo cấp để bé nghe kịp và nói theo được.
# Tốc độ trần theo cấp + tách từng câu (Mầm non–lớp 2 tách cả ở dấu phẩy), chèn khoảng nghỉ giữa các ý.
LEVEL_SPEED = {'k': 0.7, 'g1': 0.72, 'g2': 0.75, 'g3': 0.78, 'g4': 0.82, 'g5': 0.85}
LEVEL_GAP = {'k': 0.5, 'g1': 0.45, 'g2': 0.4, 'g3': 0.35, 'g4': 0.3, 'g5': 0.3}


def plan(t):
    """(tốc độ, [các đoạn đọc riêng], khoảng nghỉ giây) cho câu thường."""
    sp = t.get('speed', VOICES[t['voice']][1])
    lv = t.get('level')
    if is_short(t) or lv not in LEVEL_SPEED:
        return sp, [t['text']], 0
    parts = [x for x in re.split(r'(?<=[.!?])\s+', t['text'].strip()) if x]
    if lv in ('k', 'g1', 'g2'):  # bé nhỏ: ngắt cả ở dấu phẩy khi câu dài
        parts = [y for x in parts for y in (re.split(r'(?<=,)\s+', x) if len(x.split()) > 5 else [x]) if y]
    return min(sp, LEVEL_SPEED[lv]), parts, LEVEL_GAP[lv]


def is_short(t):
    return not t.get('pause') and len(t['text'].split()) <= 3


def voiceless_start(t):
    return bool(re.match(r"[\[]?[sfctkpqSFCTKPQ]", t['text'].strip()))


def trim_onset(results):
    """Từ đơn/cụm ngắn: Kokoro hay "đệm" một tiếng ơ ngắn trước phụ âm vô thanh ("ơ-sunny", "ơ-face").
    Tiếng đệm nằm trước mốc bắt đầu của chữ đầu tiên → cắt bỏ phần trước mốc (chừa 25 ms), vuốt nhẹ 10 ms."""
    import numpy as np
    audio = np.concatenate([np.asarray(r.audio, dtype=np.float32) for r in results])
    toks = [k for k in (getattr(results[0], 'tokens', None) or []) if getattr(k, 'start_ts', None) is not None]
    if not toks:
        return audio
    cut = max(0, int((toks[0].start_ts - 0.025) * SR))
    print(f'  cắt đầu {cut / SR:.3f}s', flush=True)
    audio = audio[cut:].copy()
    # Còn sót tiếng "ơ" trước phụ âm vô thanh (s, f, sh, th / k, t, p, ch): tìm chỗ phụ âm bắt đầu trong 150 ms đầu.
    ph = (getattr(results[0], 'phonemes', '') or '').lstrip('ˈˌ ')
    w = int(0.01 * SR)
    fr = [audio[i:i + w] for i in range(0, min(len(audio) - w, int(0.15 * SR)), w)]
    en = [float(np.sqrt((x ** 2).mean())) for x in fr]
    zc = [float((np.diff(np.sign(x)) != 0).mean()) for x in fr]
    on = next((i for i, e in enumerate(en) if e > 0.02 * max(en + [1e-9]) and e > 1e-4), 0)
    more = None
    if ph[:1] in ('s', 'f', 'ʃ', 'θ'):
        more = next((i for i in range(on, len(fr)) if zc[i] > 0.2), None)
    elif ph[:1] in ('k', 't', 'p', 'ʧ'):
        # tiếng "ơ" rồi mới đến chỗ tắc của phụ âm: cắt ở chỗ năng lượng tụt đầu tiên (giữ nguyên tiếng bật)
        more = next((i for i in range(on + 2, min(len(fr), on + 10)) if en[i] < 0.5 * max(en[on:i])), None)
    if more and more > on:
        print(f'  cắt thêm {(more - on) * 10} ms', flush=True)
        audio = audio[max(0, more * w - int(0.005 * SR)):].copy()
    n = min(len(audio), int(0.01 * SR))
    audio[:n] *= np.linspace(0, 1, n, dtype=np.float32)
    return audio


# Kokoro "vào hơi" hỏng ở đầu mỗi lượt đọc: chèn tiếng thừa ("egg" → "zeg", "In the day" → "s-in the day", "Hello" → "tello"),
# từ đơn còn bị cả ở cuối ("six" → "sexa"). Đọc sau một câu dẫn có nghỉ rồi cắt bỏ câu dẫn thì sạch.
LEAD_INS = ['Now listen...', 'One more time...', 'Look at this.', 'Say this word:', 'Okay.', 'Here it is:']


def is_word(t):
    return not t.get('pause') and not t.get('trim') and 'sound' not in t and len(t['text'].split()) == 1


def read_after(pipe, text, voice, speed, lead=LEAD_INS[0]):
    """Đọc '<câu dẫn> <lời>' rồi cắt từ quãng nghỉ ngay trước lời (chừa 30 ms). Không tìm được chỗ cắt chắc chắn → None."""
    import numpy as np
    res = list(pipe(f'{lead} {text}', voice=voice, speed=speed))
    x = np.concatenate([np.asarray(r.audio, dtype=np.float32) for r in res])
    toks = [k for k in (getattr(res[0], 'tokens', None) or []) if re.search(r'\w', k.text) and getattr(k, 'start_ts', None) is not None]
    n = len(re.findall(r'\w+', lead))
    if len(toks) <= n:
        return None
    h = SR // 200
    e = np.array([np.sqrt((x[i:i + h] ** 2).mean()) for i in range(0, len(x) - h, h)])
    a, b = max(0, int((toks[n].start_ts - 0.4) * 200)), min(len(e), int((toks[n].start_ts + 0.08) * 200))
    quiet, run, best = e[a:b] < 0.012 * e.max(), 0, (0, 0)
    for i, q in enumerate(quiet):
        run = run + 1 if q else 0
        best = max(best, (run, a + i + 1))
    if best[0] >= 6:
        start = best[1]
    else:   # giọng nam hơi thở lấp quãng nghỉ: lấy chỗ nhỏ tiếng nhất ngay trước lời
        start = a + int(e[a:b].argmin()) + 1
        if e[start - 1] > 0.05 * e.max():
            return None
    x = x[max(0, start * h - int(0.03 * SR)):].copy()
    m = int(0.01 * SR)
    x[:m] *= np.linspace(0, 1, m, dtype=np.float32)
    return x


def speak(pipe, t, lead=LEAD_INS[0], voice=None, faster=0.0, plain=True):
    """Đọc trọn một mục "tts" (từ, câu, chant), mỗi đoạn sau câu dẫn. Đoạn không cắt được: đọc thường nếu plain, không thì trả None."""
    import numpy as np
    v, sp = VOICES[t['voice']]
    v, sp = voice or v, t.get('speed', sp)
    if t.get('pause'):
        texts, gap = [x for x in t['text'].split('\n') if x.strip()], float(t['pause'])
    elif t.get('trim') or is_short(t):
        texts, gap = [t['text']], 0
    else:
        sp, texts, gap = plan(t)
    out = []
    for text in texts:
        text = normalize(text, t['voice'])
        x = read_after(pipe, text, v, sp + faster, lead)
        if x is None:
            if not plain:
                return None
            res = list(pipe(text, voice=v, speed=sp + faster))
            x = trim_onset(res) if is_short(t) else np.concatenate([np.asarray(r.audio, dtype=np.float32) for r in res])
        out += [x, np.zeros(int(SR * gap), dtype=np.float32)]
    x = np.concatenate(out[:-1])
    if t.get('trim'):   # lời chào/khen nối nhau: cắt lặng đầu/đuôi còn ~60 ms để các mảnh nối liền
        loud = np.where(np.abs(x) > 0.02 * (float(np.abs(x).max()) or 1.0))[0]
        if len(loud):
            keep = int(SR * 0.06)
            x = x[max(0, loud[0] - keep):loud[-1] + keep]
    if t['voice'] in PITCH:
        x = raise_pitch(x, PITCH[t['voice']])
        x = x[:np.where(np.abs(x) > 0.015 * np.abs(x).max())[0][-1] + int(0.25 * SR)]   # Kokoro để lặng cuối 0,6 giây: cắt bớt cho nhẹ và nối câu tự nhiên
    return x


def raise_pitch(x, up):
    """Lấy mẫu lại (FFT): ngắn đi và cao lên `up` lần."""
    import numpy as np
    n = int(len(x) / up)
    return (np.fft.irfft(np.fft.rfft(x)[:n // 2 + 1], n) * n / len(x)).astype(np.float32)


def fingerprint(t):
    v, sp = VOICES[t['voice']]
    key = [normalize(t['text'], t['voice']), v, t.get('speed', sp)] + ([t['pause']] if t.get('pause') else [])
    if t.get('trim'):
        key.append('cut1')
    if is_short(t):
        # (22–23/12 đổi sang đọc sau câu dẫn nhưng cố ý giữ dấu cũ: bản đã soát trong tools/qa/words.json, phrases.json không bị đọc đè)
        key.append('trim2' if voiceless_start(t) else 'trim1')
    elif t.get('level') in LEVEL_SPEED and not t.get('pause'):
        sp2, parts, gap = plan(t)
        key += ['slow1', sp2, gap, parts]  # cách cắt tiếng đệm đầu từ đơn; đổi khi sửa cách cắt để đọc lại
    return hashlib.sha1(json.dumps(key).encode()).hexdigest()[:12]

def main(root='content'):
    jobs = []
    for pj in sorted(glob.glob(f'{root}/**/pack.json', recursive=True)):
        d = os.path.dirname(pj)
        meta = json.load(open(pj, encoding='utf-8'))
        for t in meta.get('tts', []):
            jobs.append((d, dict(t, level=meta.get('level'))))
    todo = []
    for d, t in jobs:
        side = os.path.join(d, os.path.dirname(t['file']), '.tts.json')
        prints = json.load(open(side)) if os.path.exists(side) else {}
        out = os.path.join(d, t['file'])
        if os.path.exists(out) and prints.get(os.path.basename(t['file'])) == fingerprint(t):
            continue
        todo.append((d, t, side, out))
    print(f'{len(jobs)} câu, cần đọc {len(todo)}')
    if not todo:
        return
    import numpy as np
    from kokoro import KPipeline
    pipe = KPipeline(lang_code='a')
    for d, t, side, out in todo:
        enc, lead = ENC.get(t['voice'], ENC_SHORT if is_short(t) or t.get('trim') else ENC_DEFAULT)
        pad = np.zeros(0 if t.get('trim') else int(SR * lead), dtype=np.float32)
        chunks = [speak(pipe, t)]
        audio = np.concatenate([pad, *chunks, pad])
        peak = float(np.abs(audio).max()) or 1.0
        pcm = (audio / peak * 0.9 * 32767).astype(np.int16).tobytes()
        os.makedirs(os.path.dirname(out), exist_ok=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-',
                        '-codec:a', 'libmp3lame', *enc, out], input=pcm, check=True)
        prints = json.load(open(side)) if os.path.exists(side) else {}
        prints[os.path.basename(t['file'])] = fingerprint(t)
        json.dump(prints, open(side, 'w'), indent=1, sort_keys=True)
        print('✓', out, '·', t['voice'], '·', t['text'][:60])

if __name__ == '__main__':
    main(*sys.argv[1:])
