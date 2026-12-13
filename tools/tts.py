"""
Sinh giọng đọc cho gói nội dung bằng Kokoro-82M (Apache 2.0).
Chạy trên GitHub Actions (quy trình "Sinh giọng đọc"). Mỗi gói khai các câu cần đọc trong pack.json → "tts":
  {"file": "audio/w-cat.mp3", "text": "cat", "voice": "pu" | "sam" | "narrator", "speed"?: 0.8, "pause"?: 0.9}
Chant/bài thơ: viết mỗi câu một dòng ("\n") và khai "pause" (giây) → mỗi dòng đọc riêng, nghỉ đúng nhịp giữa các dòng.
Chỉ đọc câu mới hoặc câu đã sửa (so dấu vân tay trong audio/.tts.json).
"""
import glob, hashlib, json, os, subprocess, sys

VOICES = {  # giọng Kokoro (Anh-Mỹ) cho từng nhân vật, tốc độ mặc định
    'pu': ('am_puck', 0.95),        # Pu: bạn trai
    'sam': ('af_bella', 0.95),      # Sam: bạn gái
    'narrator': ('af_heart', 0.9),  # Người kể: giọng nữ ấm
}
SR = 24000

def fingerprint(t):
    v, sp = VOICES[t['voice']]
    key = [t['text'], v, t.get('speed', sp)] + ([t['pause']] if t.get('pause') else [])
    return hashlib.sha1(json.dumps(key).encode()).hexdigest()[:12]

def main(root='content'):
    jobs = []
    for pj in sorted(glob.glob(f'{root}/**/pack.json', recursive=True)):
        d = os.path.dirname(pj)
        meta = json.load(open(pj, encoding='utf-8'))
        for t in meta.get('tts', []):
            jobs.append((d, t))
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
        voice, sp = VOICES[t['voice']]
        pad = np.zeros(int(SR * 0.2), dtype=np.float32)
        if t.get('pause'):
            gap = np.zeros(int(SR * float(t['pause'])), dtype=np.float32)
            parts = []
            for line in [x.strip() for x in t['text'].split('\n') if x.strip()]:
                parts += [np.asarray(a, dtype=np.float32) for _, _, a in pipe(line, voice=voice, speed=t.get('speed', sp))] + [gap]
            chunks = parts[:-1]
        else:
            chunks = [np.asarray(a, dtype=np.float32) for _, _, a in pipe(t['text'], voice=voice, speed=t.get('speed', sp))]
        audio = np.concatenate([pad, *chunks, pad])
        peak = float(np.abs(audio).max()) or 1.0
        pcm = (audio / peak * 0.9 * 32767).astype(np.int16).tobytes()
        os.makedirs(os.path.dirname(out), exist_ok=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-',
                        '-codec:a', 'libmp3lame', '-b:a', '48k', out], input=pcm, check=True)
        prints = json.load(open(side)) if os.path.exists(side) else {}
        prints[os.path.basename(t['file'])] = fingerprint(t)
        json.dump(prints, open(side, 'w'), indent=1, sort_keys=True)
        print('✓', out, '·', t['voice'], '·', t['text'][:60])

if __name__ == '__main__':
    main(*sys.argv[1:])
