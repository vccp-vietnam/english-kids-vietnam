"""
Máy nghe lại giọng đọc: nhận dạng giọng nói (Whisper) từng file MP3 rồi so với câu gốc.
Chạy trong quy trình "Sinh giọng đọc" ngay sau khi đọc; chỉ nghe file mới/đã đổi (so dấu vân tay trong
tools/qa/scores.json), rồi viết lại báo cáo tổng tools/qa/tts-report.md.
Điểm khớp < 0.75 → đưa vào danh sách cần nghe lại. File phonics (âm đơn /b/...) chỉ so phần từ.
"""
import difflib, glob, json, os, re, sys, time
from num2words import num2words

def norm(s):
    s = re.sub(r'\[([^\]]+)\]\(/[^)]+/\)', r'\1', s)          # [chữ](/âm/) → chữ
    s = re.sub(r'(?<=\d)[ ,](?=\d{3}\b)', '', s)
    s = re.sub(r'(?<=\d) ?%', ' percent', s)
    s = re.sub(r'\b(\d+)(st|nd|rd|th)\b', lambda m: num2words(int(m.group(1)), to='ordinal'), s)
    s = re.sub(r'\d+(\.\d+)?', lambda m: ' ' + num2words(float(m.group(0)) if '.' in m.group(0) else int(m.group(0))) + ' ', s)
    s = s.lower().replace('-', ' ').replace('’', "'")
    s = re.sub(r"[^a-z' ]+", ' ', s)
    return ' '.join(s.split())

FILLER = {'a', 'an', 'the', 'and', 'it', "it's", 'is', 'in', 'hey', 'oh', 'at', 'as', 'to', 'of', 'be', 'i', "i'm", 'you', "you're", 'e'}


def match(w, got):
    """Điểm khớp. Whisper hay bịa thêm một chữ đệm ở đầu file rất ngắn ("and cat", "the door") → bỏ chữ đệm đó rồi so lại."""
    best = difflib.SequenceMatcher(None, w, got).ratio()
    g, first = got.split(), (w.split() or [''])[0]
    while len(g) > 1 and g[0] in FILLER and g[0] != first:
        g = g[1:]
        best = max(best, difflib.SequenceMatcher(None, w, ' '.join(g)).ratio())
    return round(best, 3)


def main(root='content', out='tools/qa/tts-report.md'):
    sys.path.insert(0, os.path.dirname(__file__))
    from tts import fingerprint
    cache_f = os.path.join(os.path.dirname(out), 'scores.json')
    cache = json.load(open(cache_f)) if os.path.exists(cache_f) else {}
    model = model2 = None
    stop_at = time.time() + 60 * float(os.environ.get('QA_MINUTES', '1e9'))
    pending = 0
    rows, bad, seen = 0, [], set()
    for pj in sorted(glob.glob(f'{root}/**/pack.json', recursive=True)):
        d = os.path.dirname(pj)
        meta = json.load(open(pj, encoding='utf-8'))
        for t in meta.get('tts', []):
            t = dict(t, level=meta.get('level'))
            f = os.path.join(d, t['file'])
            if not os.path.exists(f):
                continue
            want = t['text']
            if '](/' in want:  # bỏ âm đơn, chỉ giữ phần từ
                want = re.sub(r'\[[^\]]+\]\(/[^)]+/\)[,.]?', ' ', want)
            w = norm(want)
            if not w:
                continue
            fp = fingerprint(t)
            seen.add(f)
            side = os.path.join(os.path.dirname(f), '.tts.json')
            if os.path.exists(side) and json.load(open(side)).get(os.path.basename(f), fp) != fp:   # MP3 còn là bản cũ, chưa đọc lại: đừng ghi điểm của nó cho lời mới
                continue
            if f in cache and cache[f][0] == fp:
                score, got = cache[f][1], cache[f][2]
            elif time.time() > stop_at:
                pending += 1
                continue
            else:
                if model is None:
                    from faster_whisper import WhisperModel
                    model = WhisperModel(os.environ.get('QA_MODEL', 'base.en'), device='cpu', compute_type='int8')
                segs, _ = model.transcribe(f, language='en', beam_size=5, vad_filter=False, condition_on_previous_text=False)
                got = norm(' '.join(s.text for s in segs))
                score = match(w, got)
                if score < 0.75:  # nghe lần hai bằng mô hình lớn hơn, cắt khoảng lặng, lấy kết quả tốt hơn
                    if model2 is None:
                        from faster_whisper import WhisperModel
                        model2 = WhisperModel(os.environ.get('QA_MODEL2', 'small.en'), device='cpu', compute_type='int8')
                    segs, _ = model2.transcribe(f, language='en', beam_size=5, vad_filter=True, condition_on_previous_text=False)
                    got2 = norm(' '.join(s.text for s in segs))
                    if match(w, got2) > score:
                        score, got = match(w, got2), got2
                cache[f] = [fp, score, got]
                print(f'{score:.2f}', f, '|', got[:60], flush=True)
            rows += 1
            if score < 0.75:
                bad.append((score, f, w, got))
    if not pending:
        cache = {k: v for k, v in cache.items() if k in seen}
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(cache, open(cache_f, 'w'), indent=0, sort_keys=True)
    bad.sort()
    with open(out, 'w', encoding='utf-8') as o:
        o.write(f'# Báo cáo máy nghe lại giọng đọc\n\nĐã nghe {rows} file, {len(bad)} file khớp dưới 0.75 (cần nghe lại). Còn {pending} file chưa nghe (lượt sau).\n\n')
        o.write('| Điểm | File | Câu gốc | Máy nghe được |\n|---|---|---|---|\n')
        for s, f, w, g in bad:
            o.write(f'| {s:.2f} | {f} | {w} | {g} |\n')
    print(rows, 'file,', len(bad), 'cần nghe lại')

if __name__ == '__main__':
    main(*sys.argv[1:])
