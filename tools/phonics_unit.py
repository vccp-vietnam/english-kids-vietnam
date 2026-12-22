"""
Âm riêng của Unit lớp 1–2 (bước "Sounds" + chant): làm sạch bằng âm cắt trong ngân hàng phonics.
Máy Kokoro đọc ký hiệu âm lẻ ("[b](/bə/)", "[m](/mm/)") sai: chèn nguyên âm, "bə", "mm" kéo dài. Nên:
  - pack.json: lời đọc máy chỉ còn TỪ / dòng chant sạch; trường "sound" (+ "soundLines") ghi âm cần chèn.
  - sau khi Actions sinh giọng, `python3 tools/phonics_unit.py build` ghép: ps-<từ> = âm, âm, từ; dòng chant = âm, âm, rồi lời dòng.
  - ghi md5 bản đã ghép vào content/phonics/unit-built.json (chạy lại không ghép đôi; file mới sinh lại thì tự ghép lại).
Dùng:  python3 tools/phonics_unit.py patch   (sửa pack.json cũ còn ký hiệu âm → lời sạch + trường sound)
       python3 tools/phonics_unit.py build   (ghép âm vào file giọng máy đã sinh)
"""
import glob, hashlib, json, os, re, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import phonics_cut as C

SR = C.SR
ROOT = os.path.join(C.HERE, '..')
BANK = os.path.join(ROOT, 'content', 'phonics', 'ph-5', 'audio')
BUILT = os.path.join(ROOT, 'content', 'phonics', 'unit-built.json')

# (chữ, ký hiệu máy) → tên file âm trong ngân hàng. Âm dài (aɪ → I, eɪ → A) máy đọc đúng tên chữ nên giữ nguyên.
SOUND_MAP = {('b', 'bə'): 'b', ('c', 'kə'): 'c', ('a', 'æ'): 'a', ('d', 'də'): 'd', ('i', 'ɪ'): 'i', ('e', 'ɛ'): 'e', ('g', 'ɡə'): 'g',
             ('h', 'hə'): 'h', ('o', 'ɑ'): 'o', ('m', 'mm'): 'm', ('u', 'ʌ'): 'u', ('l', 'll'): 'l', ('n', 'nn'): 'n', ('t', 'tə'): 't',
             ('f', 'ff'): 'f', ('w', 'wə'): 'w', ('p', 'pə'): 'p', ('k', 'kə'): 'k', ('s', 'ss'): 's', ('r', 'ɹə'): 'r', ('qu', 'kwə'): 'qu', ('q', 'kwə'): 'qu',
             ('x', 'ks'): 'x', ('j', 'ʤə'): 'j', ('v', 'vv'): 'v', ('y', 'jə'): 'y', ('z', 'zz'): 'z', ('sh', 'ʃʃ'): 'sh', ('ee', 'i'): 'ee', ('oo', 'u'): 'oo', ('i', 'I'): 'ai', ('a', 'A'): 'ei'}
TOKEN = re.compile(r'\[(\w+)\]\(/([^/]+)/\)')


def packs():
    return sorted(glob.glob(os.path.join(ROOT, 'content', 'english', 'g[12]-*', 'pack.json')))


def patch():
    n = 0
    for f in packs():
        p = json.load(open(f, encoding='utf-8'))
        changed = False
        for t in p['tts']:
            if '](/' not in t['text'] or 'sound' in t: continue
            toks = TOKEN.findall(t['text'])
            key = {SOUND_MAP.get((a.lower(), b)) for a, b in toks}
            if len(key) != 1 or None in key: continue  # âm dài: giữ nguyên
            sound = key.pop()
            if t['file'].split('/')[-1].startswith('ps-'):
                t['text'] = TOKEN.sub('', t['text']).replace('\n', ' ').strip(' .').strip() + '.'
                t['text'] = t['text'].strip()
                t['sound'] = sound
            else:
                lines, idx, out = t['text'].split('\n'), [], []
                for i, ln in enumerate(lines):
                    m = re.match(r'^((?:\[\w+\]\(/[^/]+/\)[,.!]?\s*)+)', ln)
                    if m and ln.count('](/') == m.group(1).count('](/'):
                        idx.append([i, m.group(1).count('](/')])
                        ln = ln[m.end():]
                    out.append(ln)
                if any('](/' in x for x in out): continue  # chữ cái nằm giữa dòng: không xử lý, giữ nguyên
                t['text'] = '\n'.join(out)
                t['sound'] = sound
                t['soundLines'] = idx
            changed = True
            n += 1
        if changed: json.dump(p, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('đã sửa', n, 'dòng giọng')


def md5(f): return hashlib.md5(open(f, 'rb').read()).hexdigest()


def segments(x, gap=0.45, thr=0.02):
    """Tách đoạn có tiếng; khe lặng ≥ gap giây tách đoạn. Trả [(đầu, cuối)] theo mẫu."""
    on = np.abs(x) > thr * float(np.abs(x).max())
    idx = np.where(on)[0]
    if not len(idx): return []
    out, s, prev = [], idx[0], idx[0]
    for i in idx[1:]:
        if i - prev > gap * SR: out.append((s, prev)); s = i
        prev = i
    out.append((s, prev))
    return out


WORD_RMS = 0.112  # ≈ −19 dB: lời máy đọc đưa về mức chung; âm sạch đi theo ×0,9 (≈ −20 dB)


def norm_speech(x, seg):
    """Đưa phần có tiếng (không tính khe lặng) về WORD_RMS bằng hệ số khuếch đại; đỉnh vượt 0,95 thì nén mềm."""
    v = np.concatenate([x[a:b] for a, b in seg])
    g = WORD_RMS / max(C.rms(v), 1e-6)
    y = x * g
    return np.where(np.abs(y) > 0.95, np.tanh(y / 0.95) * 0.95, y).astype(np.float32)


def sound_clip(name, ref_rms):
    x = C.load(os.path.join(BANK, f's-{name}.mp3'))
    return C.level(x, ref_rms * 0.9)


def build():
    built = json.load(open(BUILT, encoding='utf-8')) if os.path.exists(BUILT) else {}
    done = 0
    for f in packs():
        p = json.load(open(f, encoding='utf-8'))
        d = os.path.dirname(f)
        for t in p['tts']:
            if 'sound' not in t: continue
            fn = os.path.join(d, t['file'])
            key = os.path.relpath(fn, ROOT)
            if not os.path.exists(fn):
                print('chưa có', key); continue
            if built.get(key) == md5(fn): continue
            x = C.load(fn)
            seg = segments(x, gap=0.5)
            if seg: x = norm_speech(x, seg)
            gap0 = np.zeros(int(0.45 * SR), dtype=np.float32)
            if t['file'].split('/')[-1].startswith('ps-'):
                if not seg: continue
                a, b = seg[0][0], seg[-1][1]
                word = x[max(0, a - int(0.02 * SR)):b + int(0.03 * SR)]
                s = sound_clip(t['sound'], C.rms(word))
                y = np.concatenate([np.zeros(int(0.04 * SR), dtype=np.float32), s, gap0, s, gap0, word])
            else:
                lines = t['text'].split('\n')
                if len(seg) != len(lines):
                    print('LỖI', key, 'có', len(seg), 'đoạn, cần', len(lines)); continue
                ins = dict((i, k) for i, k in t['soundLines'])
                parts, last = [], 0
                for i, (a, b) in enumerate(seg):
                    a = max(0, a - int(0.02 * SR))
                    parts.append(x[last:a])
                    if i in ins:
                        s = sound_clip(t['sound'], C.rms(x[a:b]))
                        gap = np.zeros(int(0.3 * SR), dtype=np.float32)
                        for _ in range(ins[i]): parts += [s, gap]
                    last = a
                parts.append(x[last:])
                y = np.concatenate(parts)
            C.save(C.fade(y, 0.004, 0.03), fn)
            built[key] = md5(fn)
            done += 1
    json.dump(built, open(BUILT, 'w', encoding='utf-8'), indent=1, sort_keys=True)
    print('đã ghép', done, 'file')


if __name__ == '__main__':
    {'patch': patch, 'build': build}[sys.argv[1]]()
