"""Giọng gốc từng nhân vật: Kokoro đọc một đoạn vui, nâng cao độ cho ra giọng trẻ em. Không dùng giọng người thật nào."""
import numpy as np, soundfile as sf, subprocess, os
from kokoro import KPipeline
V = {'nar': ('af_heart', 1.0, 1.0), 'nam': ('am_puck', 1.05, 1.15), 'ngoc': ('af_bella', 1.05, 1.16), 'khoa': ('am_fenrir', 1.1, 1.38),
     'hai': ('af_sarah', .88, 1.20), 'ti': ('am_liam', 1.12, 1.48), 'cherry': ('af_aoede', 1.05, 1.25), 'mai': ('af_kore', 1.0, 1.15), 'dad': ('am_michael', 1.0, .95)}
TXT = "Wow, look at that! I can't believe it! Did you see the big red kite? It went up, up, up, and then... oh no! It fell into the soup! Ha ha! That was so funny. Can we do it again? Please, please, please!"
os.makedirs('refs', exist_ok=True)
p = KPipeline(lang_code='a')
for k, (v, sp, up) in V.items():
    a = np.concatenate([np.asarray(x.audio) for x in p(TXT, voice=v, speed=sp / up)])
    sf.write('refs/_t.wav', a, 24000)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'refs/_t.wav', '-af', f'asetrate={int(24000 * up)},aresample=24000', f'refs/{k}.wav'], check=True)
