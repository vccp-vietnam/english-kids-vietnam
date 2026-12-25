"""Đọc từng câu bằng Chatterbox (MIT), mỗi câu 3 lần, để chọn lần hay nhất."""
import glob, os, sys, torch, torchaudio
from chatterbox.tts import ChatterboxTTS
from script import LINES, say
si, sn = map(int, os.environ['SHARD'].split('/'))
REDO = [0, 1, 3, 4, 7, 8, 10, 11, 14, 15, 16, 17, 21, 22, 24, 25, 27, 33, 34, 38, 39, 40, 41, 42, 44]  # các câu có tên mới, giọng Minh Nam mới
m = ChatterboxTTS.from_pretrained(device='cpu')
os.makedirs('takes', exist_ok=True)
for i, (_, who, en, vi, ex, *_r) in enumerate(LINES):
    if i not in REDO[si::sn]: continue
    for w in (['nam', 'ngoc', 'khoa', 'ti', 'cherry', 'hai'] if who == 'all' else [who]):
        for t in range(3 if who == 'all' else 5):
            torch.manual_seed(100 * i + t)
            wav = m.generate(say(en), audio_prompt_path=f'refs/{w}.wav', exaggeration=ex, cfg_weight=.35 if ex > .7 else .5, temperature=.8)
            torchaudio.save(f'takes/{i:02d}-{w}-{t}.wav', wav, m.sr)
    print(i, flush=True)
