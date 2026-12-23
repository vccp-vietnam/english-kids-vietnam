"""Sinh gói Phonics chặng 1 và 2: content/phonics/ph-N/{pack.json,lesson.json}. Chạy: python3 tools/gen/phonics.py [1|2] (mặc định cả hai)
Từ: giọng máy Kokoro (Mỹ). Âm đơn: tools/phonics_cut.py cắt từ từ mẫu, tools/qa/phonics_sounds.py đo."""
import json, os

ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'content', 'phonics')
# l: chữ · word/emoji/vi: từ mẫu · hint: gợi ý miệng cho bố mẹ · strokes: nét tô (khung 100×100, theo thứ tự)
# Âm đơn KHÔNG sinh bằng máy: cắt từ từ mẫu bằng tools/phonics_cut.py (máy đọc ký hiệu âm lẻ sẽ chèn nguyên âm).
LETTERS = [
    dict(l='s', word='sun', emoji='☀️', vi='mặt trời', hint='Răng khép, thổi hơi như rắn: sssss (không đọc "xờ").',
         strokes=['M70 30 C62 18 32 18 30 34 C28 52 70 46 70 66 C70 84 36 86 28 70']),
    dict(l='a', word='apple', emoji='🍎', vi='quả táo', hint='Mở miệng rộng, giữa "a" và "e": æææ.',
         strokes=['M68 40 C58 26 28 30 28 56 C28 80 56 84 68 68', 'M68 28 L68 82']),
    dict(l='t', word='tap', emoji='🚰', vi='vòi nước', hint='Đầu lưỡi chạm lợi trên, bật hơi ngắn: t (không đọc "tờ").',
         strokes=['M46 14 L46 76 C46 86 58 86 64 80', 'M30 38 L64 38']),
    dict(l='p', word='pin', emoji='📌', vi='cái ghim', hint='Hai môi mím rồi bật hơi: p (không đọc "pờ").',
         strokes=['M32 30 L32 96', 'M32 46 C44 26 72 32 72 56 C72 78 46 82 32 66']),
    dict(l='i', word='ink', emoji='✒️', vi='mực', hint='Miệng hé, ngắn và lỏng như "i" rất nhẹ: ɪɪɪ.',
         strokes=['M50 38 L50 80', 'M50 20 L50 21']),
    dict(l='n', word='nap', emoji='😴', vi='ngủ trưa', hint='Đầu lưỡi chạm lợi trên, hơi qua mũi: nnnn (không đọc "nờ").',
         strokes=['M32 30 L32 80', 'M32 52 C36 30 68 28 68 52 L68 80']),
]
# Ghép âm: từ thật, mỗi từ một hình RIÊNG, chỉ dùng 6 âm đã học
BLENDS = [
    dict(w='sit', emoji='🪑', vi='ngồi', real=True), dict(w='pin', emoji='📌', vi='cái ghim', real=True),
    dict(w='pan', emoji='🍳', vi='cái chảo', real=True), dict(w='tap', emoji='🚰', vi='vòi nước', real=True),
    dict(w='nap', emoji='😴', vi='ngủ trưa', real=True), dict(w='tin', emoji='🥫', vi='cái lon', real=True),
    dict(w='ant', emoji='🐜', vi='con kiến', real=True),
]
# Từ VÔ NGHĨA thật sự (kiểm tra cuối chặng); mỗi từ có từ gần giống cũng vô nghĩa làm đáp án nhiễu. ph = âm ép đọc đúng.
NONSENSE = [dict(w='tas', ph='tˈæs', d='pas'), dict(w='pas', ph='pˈæs', d='tas'), dict(w='nis', ph='nˈɪs', d='pis'),
            dict(w='pis', ph='pˈɪs', d='nis'), dict(w='nin', ph='nˈɪn', d='nis')]
CUT_WORDS = ['tas']  # đọc bằng cách ghép âm đã đạt (tools/phonics_cut.py): máy đọc 'tas' ra nguyên âm lệch /ɛ/
SOURCE_WORDS = ['sat']  # chỉ để cắt âm /s/
CAST = 'narrator'
# Từ khó học thuộc (tricky words) theo chặng, kiểu Letters & Sounds: w = từ, vi = nghĩa, s = câu mẫu
TRICKY = {
    1: [('I', 'tôi', 'I sit.'), ('the', 'cái/con (đã biết)', 'The ant sat in the pan.')],
    2: [('to', 'đến, để', 'Tap to dig.'), ('no', 'không', 'No pot, no cap.'), ('go', 'đi', 'Go and dig.')],
    3: [('he', 'cậu ấy', 'Look, he is a kid.'), ('she', 'cô ấy', 'Look, she has a hen.'), ('we', 'chúng tôi', 'We run and hug.'), ('me', 'tôi (tân ngữ)', 'Help me, please.')],
    4: [('was', 'đã là', 'It was a van.'), ('you', 'bạn', 'You can jump.'), ('they', 'họ', 'They can zip.')],
    5: [('all', 'tất cả', 'I see all the ships.'), ('are', 'là (số nhiều)', 'We are in the car.'), ('my', 'của tôi', 'My fork and my ring.'), ('her', 'của cô ấy', 'Look, her moon is big.')],
}

LETTERS2 = [
    dict(l='m', word='moon', emoji='🌙', vi='mặt trăng', hint='Khép hai môi, ngân qua mũi: mmmm (không đọc "mờ").',
         strokes=['M30 80 L30 36', 'M30 52 C32 30 52 30 52 52 L52 80', 'M52 52 C54 30 74 30 74 52 L74 80']),
    dict(l='d', word='duck', emoji='🦆', vi='con vịt', hint='Đầu lưỡi chạm lợi trên rồi bật nhẹ, có rung giọng: d (không đọc "đờ").',
         strokes=['M62 54 C62 34 32 34 32 56 C32 78 62 78 62 58', 'M62 14 L62 82']),
    dict(l='g', word='goat', emoji='🐐', vi='con dê', hint='Cuống lưỡi chạm vòm miệng rồi bật nhẹ, có rung giọng: g (không đọc "gờ").',
         strokes=['M62 54 C62 34 32 34 32 56 C32 78 62 78 62 58', 'M62 36 L62 80 C62 94 44 96 34 88']),
    dict(l='o', word='octopus', emoji='🐙', vi='con bạch tuộc', hint='Mở miệng tròn vừa, lưỡi hạ thấp: ɑɑɑ ("o" ngắn như trong "pot").',
         strokes=['M50 34 C26 34 26 80 50 80 C74 80 74 34 50 34']),
    dict(l='c', word='cat', emoji='🐱', vi='con mèo', hint='Cuống lưỡi chạm vòm miệng rồi bật hơi: k (chữ c đọc như k, không đọc "cờ").',
         strokes=['M68 42 C56 28 30 34 30 56 C30 80 56 84 68 70']),
    dict(l='k', word='kite', emoji='🪁', vi='cái diều', hint='Giống chữ c: bật hơi k (không đọc "ca").',
         strokes=['M34 14 L34 82', 'M66 36 L34 60', 'M46 52 L68 82']),
]
BLENDS2 = [
    dict(w='map', emoji='🗺️', vi='bản đồ', real=True), dict(w='dig', emoji='⛏️', vi='đào', real=True),
    dict(w='dot', emoji='⚫', vi='chấm tròn', real=True), dict(w='cat', emoji='🐱', vi='con mèo', real=True),
    dict(w='pig', emoji='🐷', vi='con heo', real=True), dict(w='pot', emoji='🍲', vi='cái nồi', real=True),
    dict(w='cap', emoji='🧢', vi='cái mũ lưỡi trai', real=True), dict(w='kid', emoji='🧒', vi='em bé', real=True),
]
LETTERS3 = [
    dict(l='e', word='egg', emoji='🥚', vi='quả trứng', hint='Mở miệng vừa, lưỡi giữa: ɛɛɛ ("e" ngắn như trong "egg").',
         strokes=['M30 56 L72 56 C72 30 30 30 30 56 C30 82 58 84 72 70']),
    dict(l='u', word='umbrella', emoji='☂️', vi='cái ô', hint='Miệng hé, âm ngắn "ơ" như trong "cup": ʌʌʌ.',
         strokes=['M32 30 L32 62 C32 84 66 84 68 62', 'M68 30 L68 82']),
    dict(l='r', word='rabbit', emoji='🐰', vi='con thỏ', hint='Cuộn lưỡi lên nhưng không chạm, môi hơi tròn: rrrr (không đọc "rờ").',
         strokes=['M36 30 L36 82', 'M36 52 C40 30 60 28 68 36']),
    dict(l='h', word='horse', emoji='🐴', vi='con ngựa', hint='Thở ra như làm kính mờ, không rung giọng: h (không đọc "hờ").',
         strokes=['M32 14 L32 82', 'M32 52 C36 30 68 28 68 52 L68 82']),
    dict(l='b', word='ball', emoji='⚽', vi='quả bóng', hint='Hai môi mím rồi bật nhẹ, có rung giọng: b (không đọc "bờ").',
         strokes=['M32 14 L32 82', 'M32 56 C34 34 68 34 68 58 C68 84 36 84 32 62']),
    dict(l='f', word='fish', emoji='🐟', vi='con cá', hint='Răng trên chạm môi dưới, thổi hơi: ffff (không đọc "phờ").',
         strokes=['M64 20 C44 12 40 22 40 36 L40 82', 'M26 44 L62 44']),
    dict(l='l', word='lion', emoji='🦁', vi='sư tử', hint='Đầu lưỡi chạm lợi trên, ngân giọng: llll (không đọc "lờ").',
         strokes=['M50 14 L50 82']),
    dict(l='ck', word='sock', emoji='🧦', vi='cái tất', hint='Hai chữ c và k đứng cuối từ cùng đọc một âm /k/ như c.',
         strokes=['M52 40 C42 28 22 34 22 54 C22 74 42 80 52 68', 'M70 14 L70 82', 'M92 36 L70 58', 'M80 50 L94 82']),
]
LETTERS3 = LETTERS3[-1:] + LETTERS3[:-1]  # thứ tự dạy: ck e u r h b f l
BLENDS3 = [
    dict(w='bed', emoji='🛏️', vi='cái giường', real=True), dict(w='hen', emoji='🐔', vi='gà mái', real=True),
    dict(w='leg', emoji='🦵', vi='cái chân', real=True), dict(w='bug', emoji='🐛', vi='con bọ', real=True),
    dict(w='hat', emoji='🎩', vi='cái mũ', real=True), dict(w='lip', emoji='👄', vi='cái môi', real=True),
    dict(w='run', emoji='🏃', vi='chạy', real=True), dict(w='bus', emoji='🚌', vi='xe buýt', real=True),
]
NONSENSE3 = [dict(w='lub', d='lup'), dict(w='bem', d='bep'), dict(w='fup', d='fub'), dict(w='hef', d='hep'), dict(w='rul', d='rup')]
LETTERS4 = [
    dict(l='j', word='juice', emoji='🧃', vi='nước ép', hint='Lưỡi chạm vòm miệng rồi thổi: j (dʒ), như "gi" ngắn có hơi.',
         strokes=['M60 30 L60 80 C60 96 40 98 30 88', 'M60 14 L60 15']),
    dict(l='v', word='violin', emoji='🎻', vi='đàn vi-ô-lông', hint='Răng trên chạm môi dưới, rung giọng: vvvv (không đọc "vờ").',
         strokes=['M28 30 L50 82 L72 30']),
    dict(l='w', word='watch', emoji='⌚', vi='đồng hồ', hint='Môi tròn như thổi nến rồi mở: w (không đọc "quờ").',
         strokes=['M20 30 L36 82 L50 46 L64 82 L80 30']),
    dict(l='x', word='ox', emoji='🐂', vi='con bò đực', hint='Hai âm k và s liền nhau: ks (x thường đứng cuối từ).',
         strokes=['M28 30 L72 82', 'M72 30 L28 82']),
    dict(l='y', word='yellow', emoji='💛', vi='màu vàng', hint='Lưỡi nâng gần vòm miệng như "i" rồi mở: y (không đọc "i-ờ").',
         strokes=['M28 30 L50 66', 'M72 30 L46 92 C42 100 34 98 30 92']),
    dict(l='z', word='zebra', emoji='🦓', vi='ngựa vằn', hint='Giống s nhưng rung giọng: zzzz (như tiếng ong).',
         strokes=['M28 30 L72 30 L28 80 L72 80']),
    dict(l='qu', word='queen', emoji='👸', vi='nữ hoàng', hint='Chữ q luôn đi với u: đọc kw (không đọc "quờ").',
         strokes=['M40 30 C20 30 20 70 40 70 C58 70 58 30 40 30', 'M48 62 L62 92', 'M70 40 L70 70 C70 84 88 84 92 70 L92 40']),
]
BLENDS4 = [
    dict(w='zip', emoji='🤐', vi='dây kéo', real=True), dict(w='van', emoji='🚐', vi='xe tải nhỏ', real=True),
    dict(w='web', emoji='🕸️', vi='mạng nhện', real=True), dict(w='jet', emoji='✈️', vi='máy bay phản lực', real=True),
    dict(w='jug', emoji='🏺', vi='cái bình', real=True), dict(w='yam', emoji='🍠', vi='khoai lang', real=True),
    dict(w='box', emoji='📦', vi='cái hộp', real=True), dict(w='fox', emoji='🦊', vi='con cáo', real=True),
]
NONSENSE4 = [dict(w='zub', d='zup'), dict(w='vem', d='vep'), dict(w='wix', d='wib'), dict(w='yeb', d='yem'), dict(w='jub', d='jup')]
LETTERS5 = [
    dict(l='sh', word='sheep', emoji='🐑', vi='con cừu', hint='Hai chữ s h đi cùng nhau, đọc "sh" như suỵt (cho em bé ngủ): shhh.',
         strokes=['M52 30 C44 18 20 20 20 34 C20 50 52 46 52 62 C52 78 24 80 18 68', 'M64 14 L64 82', 'M64 52 C68 30 92 30 92 54 L92 82']),
    dict(l='ch', word='chair', emoji='🪑', vi='cái ghế', hint='Hai chữ c h đi cùng nhau, đọc "ch" như tiếng tàu hỏa: ch ch ch.',
         strokes=['M48 40 C38 28 14 34 14 54 C14 74 38 80 48 68', 'M64 14 L64 82', 'M64 52 C68 30 92 30 92 54 L92 82']),
    dict(l='th', word='thumb', emoji='👍', vi='ngón cái', hint='Đặt đầu lưỡi giữa hai hàm răng và thổi nhẹ: th (không rung giọng).',
         strokes=['M40 14 L40 76 C40 86 52 86 58 80', 'M24 36 L58 36', 'M72 14 L72 82', 'M72 52 C76 30 98 30 98 54 L98 82']),
    dict(l='ng', word='ring', emoji='💍', vi='cái nhẫn', hint='Hai chữ n g đi cùng nhau, đọc một âm mũi ở cuối từ: ng (không đọc "ơn-gờ").',
         strokes=['M20 30 L20 80', 'M20 52 C24 30 52 28 52 52 L52 80', 'M84 46 C84 30 62 32 62 54 C62 76 84 76 84 58', 'M84 36 L84 80 C84 94 68 96 60 88']),
    dict(l='ee', word='bee', emoji='🐝', vi='con ong', hint='Hai chữ e e đi cùng nhau, đọc "i" dài: iii (như "bi").',
         strokes=['M14 56 L44 56 C44 30 14 30 14 56 C14 82 38 84 44 70', 'M56 56 L86 56 C86 30 56 30 56 56 C56 82 80 84 86 70']),
    dict(l='oo', word='moon', emoji='🌙', vi='mặt trăng', hint='Hai chữ o o đi cùng nhau, môi tròn, đọc "u" dài: uuu.',
         strokes=['M30 34 C6 34 6 80 30 80 C54 80 54 34 30 34', 'M72 34 C48 34 48 80 72 80 C96 80 96 34 72 34']),
    dict(l='ar', word='car', emoji='🚗', vi='xe hơi', hint='Hai chữ a r đi cùng nhau, đọc "a" dài như bác sĩ bảo "a": aaa (ar).',
         strokes=['M40 54 C40 34 12 34 12 56 C12 78 40 78 40 58', 'M40 34 L40 80', 'M64 30 L64 80', 'M64 52 C68 30 90 28 94 36']),
    dict(l='or', word='fork', emoji='🍴', vi='cái nĩa', hint='Hai chữ o r đi cùng nhau, tròn môi, đọc "o" dài: or.',
         strokes=['M30 34 C6 34 6 80 30 80 C54 80 54 34 30 34', 'M64 30 L64 80', 'M64 52 C68 30 90 28 94 36']),
]
BLENDS5 = [
    dict(w='ship', g=['sh', 'i', 'p'], emoji='🚢', vi='con tàu', real=True), dict(w='bath', g=['b', 'a', 'th'], emoji='🛁', vi='bồn tắm', real=True),
    dict(w='chip', g=['ch', 'i', 'p'], emoji='🍟', vi='khoai chiên', real=True), dict(w='tree', g=['t', 'r', 'ee'], emoji='🌳', vi='cái cây', real=True),
    dict(w='moon', g=['m', 'oo', 'n'], emoji='🌙', vi='mặt trăng', real=True), dict(w='car', g=['c', 'ar'], emoji='🚗', vi='xe hơi', real=True),
    dict(w='fork', g=['f', 'or', 'k'], emoji='🍴', vi='cái nĩa', real=True), dict(w='ring', g=['r', 'i', 'ng'], emoji='💍', vi='cái nhẫn', real=True),
]
NONSENSE5 = [dict(w='shub', g=['sh', 'u', 'b'], d='shup', dg=['sh', 'u', 'p']), dict(w='cheb', g=['ch', 'e', 'b'], d='chep', dg=['ch', 'e', 'p']),
             dict(w='thom', g=['th', 'o', 'm'], d='thop', dg=['th', 'o', 'p']), dict(w='leep', g=['l', 'ee', 'p'], d='leeb', dg=['l', 'ee', 'b']),
             dict(w='narp', g=['n', 'ar', 'p'], d='narb', dg=['n', 'ar', 'b'])]
# Từ vô nghĩa chặng 2: đọc bằng cách ghép âm đã đạt (tools/phonics_cut.py), không dùng máy đọc
NONSENSE2 = [dict(w='mip', d='pim'), dict(w='gom', d='gop'), dict(w='cag', d='com'), dict(w='dop', d='nop'), dict(w='nok', d='pok')]


def main(stage):
    if stage == 1: letters, blends, nonsense, cut_words, source_words, extra = LETTERS, BLENDS, NONSENSE, CUT_WORDS, SOURCE_WORDS + ['pan'], []
    elif stage == 2: letters, blends, nonsense, cut_words, source_words = LETTERS2, BLENDS2, NONSENSE2, [n['w'] for n in NONSENSE2] + [n['d'] for n in NONSENSE2], []
    elif stage == 5: letters, blends, nonsense, cut_words, source_words = LETTERS5, BLENDS5, NONSENSE5, [n['w'] for n in NONSENSE5] + [n['d'] for n in NONSENSE5], []
    elif stage == 4: letters, blends, nonsense, cut_words, source_words = LETTERS4, BLENDS4, NONSENSE4, [n['w'] for n in NONSENSE4] + [n['d'] for n in NONSENSE4], []
    else: letters, blends, nonsense, cut_words, source_words = LETTERS3, BLENDS3, NONSENSE3, [n['w'] for n in NONSENSE3] + [n['d'] for n in NONSENSE3], []
    out = os.path.join(ROOT, f'ph-{stage}')
    os.makedirs(out, exist_ok=True)
    tts = []
    def add(f, text, speed=0.8, voice=CAST): tts.append(dict(file=f'audio/{f}.mp3', text=text, voice=voice, speed=speed))
    for L in letters: add(f'w-{L["word"]}', L['word'])
    for b in blends: add(f'w-{b["w"]}', b['w'])
    for w in source_words: add(f'w-{w}', w)
    for n in nonsense:
        if n['w'] not in cut_words: add(f'w-{n["w"]}', f'[{n["w"]}](/{n["ph"]}/)')
    for w, vi, sen in TRICKY[stage]: add(f'w-{w}', w); add(f't-{w}', sen)
    add('cue-hear', 'Listen to the sound!'); add('cue-trace', 'Trace the letter!'); add('cue-pick', 'Which sound?'); add('cue-blend', "Let's blend!")
    seen, uniq = set(), []
    for t in tts:
        if t['file'] not in seen: seen.add(t['file']); uniq.append(t)
    sounds = {1: 's a t p i n', 2: 'm d g o c k', 3: 'ck e u r h b f l', 4: 'j v w x y z qu', 5: 'sh ch th ng ee oo ar or'}[stage]
    pack = dict(id=f'ph-{stage}', strand='B', level='k', title=f'Phonics · Stage {stage}', titleVi=f'Chữ & âm · Chặng {stage} ({sounds})', version='0.1.0',
                sources=['vk-self-001', 'kokoro-82m'],
                note='Phonics tổng hợp kiểu Anh, giọng Mỹ máy Kokoro. Âm dạy trước, tên chữ sau. Lời, từ, bài tự soạn.', tts=uniq)
    lf = f'{out}/lesson.json'
    old = {b['w']: b.get('t') for b in json.load(open(lf, encoding='utf-8')).get('blends', [])} if os.path.exists(lf) else {}
    for b in blends:
        if old.get(b['w']): b['t'] = old[b['w']]  # mốc thời gian do tools/phonics_cut.py ghi
    lesson = dict(id=f'ph-{stage}', stage=stage, title=f'Stage {stage}', titleVi=f'Chặng {stage}', letters=letters, blends=blends, nonsense=nonsense, tricky=[dict(w=w, vi=vi, s=sen) for w, vi, sen in TRICKY[stage]])
    json.dump(pack, open(f'{out}/pack.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump(lesson, open(lf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(stage, len(uniq), 'câu')


import sys
for st in ([int(sys.argv[1])] if len(sys.argv) > 1 else [1, 2, 3, 4, 5]): main(st)
