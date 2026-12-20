"""Sinh gói Phonics chặng 1 (s a t p i n): content/phonics/ph-1/{pack.json,lesson.json}. Chạy: python3 tools/gen/phonics.py
Âm dùng giọng máy Kokoro (Mỹ), ký hiệu âm ép đọc sạch (/sss/ không "xờ"). Âm không đạt khi nghe lại → đổi ph hoặc dùng từ mẫu."""
import json, os

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'content', 'phonics', 'ph-1')
# l: chữ · ph: ký hiệu âm (misaki) · word/emoji/vi: từ mẫu · hint: gợi ý miệng cho bố mẹ · strokes: nét tô (khung 100×100, theo thứ tự)
LETTERS = [
    dict(l='s', ph='ˈsssss', word='sun', emoji='☀️', vi='mặt trời', hint='Răng khép, thổi hơi như rắn: sssss (không đọc "xờ").',
         strokes=['M70 30 C62 18 32 18 30 34 C28 52 70 46 70 66 C70 84 36 86 28 70']),
    dict(l='a', ph='ˈæː', word='ant', emoji='🐜', vi='con kiến', hint='Mở miệng rộng, giữa "a" và "e": æææ.',
         strokes=['M68 40 C58 26 28 30 28 56 C28 80 56 84 68 68', 'M68 28 L68 82']),
    dict(l='t', ph='ˈt', word='tap', emoji='🚰', vi='vòi nước', hint='Đầu lưỡi chạm lợi trên, bật hơi ngắn: t (không đọc "tờ").',
         strokes=['M46 14 L46 76 C46 86 58 86 64 80', 'M30 38 L64 38']),
    dict(l='p', ph='ˈp', word='pin', emoji='📌', vi='cái ghim', hint='Hai môi mím rồi bật hơi: p (không đọc "pờ").',
         strokes=['M32 30 L32 96', 'M32 46 C44 26 72 32 72 56 C72 78 46 82 32 66']),
    dict(l='i', ph='ˈɪː', word='insect', emoji='🐛', vi='côn trùng', hint='Miệng hé, ngắn và lỏng như "i" rất nhẹ: ɪɪɪ.',
         strokes=['M50 38 L50 80', 'M50 20 L50 21']),
    dict(l='n', ph='ˈnnnn', word='nap', emoji='😴', vi='ngủ trưa', hint='Đầu lưỡi chạm lợi trên, hơi qua mũi: nnnn (không đọc "nờ").',
         strokes=['M32 30 L32 80', 'M32 52 C36 30 68 28 68 52 L68 80']),
]
# Ghép âm: từ đọc được ngay bằng các âm đã học (thứ tự dễ → khó)
BLENDS = [
    dict(w='sat', emoji='🪑', vi='ngồi (quá khứ)', real=True), dict(w='sit', emoji='🪑', vi='ngồi', real=True),
    dict(w='pin', emoji='📌', vi='cái ghim', real=True), dict(w='pan', emoji='🍳', vi='cái chảo', real=True),
    dict(w='tap', emoji='🚰', vi='vòi nước', real=True), dict(w='nap', emoji='😴', vi='ngủ trưa', real=True),
    dict(w='tin', emoji='🥫', vi='cái lon', real=True), dict(w='nip', emoji='🤏', vi='cái véo', real=True),
]
NONSENSE = ['sap', 'tis', 'nat', 'pas']  # từ không nghĩa (kiểm tra cuối chặng, ghi Sổ liên lạc)
TRICKY = ['the', 'I', 'a', 'is']
CAST = 'narrator'


def main():
    os.makedirs(OUT, exist_ok=True)
    tts = []
    def add(f, text, speed=0.8, voice=CAST): tts.append(dict(file=f'audio/{f}.mp3', text=text, voice=voice, speed=speed))
    for L in LETTERS:
        add(f's-{L["l"]}', f'[{L["l"]}](/{L["ph"]}/)', 0.85)
        add(f'w-{L["word"]}', L['word'])
    for b in BLENDS: add(f'w-{b["w"]}', b['w'])
    for w in NONSENSE: add(f'w-{w}', w)
    for w in TRICKY: add(f't-{w}', w)
    add('cue-hear', 'Listen to the sound!'); add('cue-trace', 'Trace the letter!'); add('cue-pick', 'Which sound?'); add('cue-blend', "Let's blend!")
    seen, uniq = set(), []
    for t in tts:
        if t['file'] not in seen: seen.add(t['file']); uniq.append(t)
    pack = dict(id='ph-1', strand='B', level='k', title='Phonics · Stage 1', titleVi='Chữ & âm · Chặng 1 (s a t p i n)', version='0.1.0',
                sources=['vk-self-001', 'kokoro-82m'],
                note='Phonics tổng hợp kiểu Anh, giọng Mỹ máy Kokoro. Âm dạy trước, tên chữ sau. Lời, từ, bài tự soạn.', tts=uniq)
    lesson = dict(id='ph-1', stage=1, title='Stage 1', titleVi='Chặng 1', letters=LETTERS, blends=BLENDS, nonsense=NONSENSE, tricky=TRICKY)
    json.dump(pack, open(f'{OUT}/pack.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(lesson, open(f'{OUT}/lesson.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(uniq), 'câu')

main()
