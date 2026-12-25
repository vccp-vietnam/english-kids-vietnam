"""Đọc từng câu bằng Chatterbox (MIT), mỗi câu 3 lần, để chọn lần hay nhất."""
import glob, os, sys, torch, torchaudio
from chatterbox.tts import ChatterboxTTS
from script import LINES, say
si, sn = map(int, os.environ['SHARD'].split('/'))
REDO = [11, 41, 44]  # đọc lại: giọng Bảo bị trầm, tiếng "Oops!" cả lớp máy nghe không ra
m = ChatterboxTTS.from_pretrained(device='cpu')
os.makedirs('takes', exist_ok=True)
for i, (_, who, en, vi, ex, *_r) in enumerate(LINES):
    if i not in REDO[si::sn]: continue
    for w in (['bao', 'vy', 'khoa', 'ti', 'emma', 'ha'] if who == 'all' else [who]):
        for t in range(7, 11 if who == 'all' else 13):
            torch.manual_seed(100 * i + t)
            wav = m.generate(say(en), audio_prompt_path=f'refs/{w}.wav', exaggeration=ex, cfg_weight=.35 if ex > .7 else .5, temperature=.8)
            torchaudio.save(f'takes/{i:02d}-{w}-{t}.wav', wav, m.sr)
    print(i, flush=True)
