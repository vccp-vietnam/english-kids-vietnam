"""Kiểm định lần cuối (tạm) bằng máy nghe KHÔNG dùng lúc chọn. words i/n: mọi bản ứng viên của 12 từ; phr i/n: câu vừa đọc lại."""
import sys, json, glob, os
sys.path[:0] = ['tools', 'tools/qa']
import words as W, tts_qa
kind = sys.argv[1]; i, n = map(int, sys.argv[2].split('/')); O = {}; out = f'tools/tmp/out/final-{kind}-{i}.json'
save = lambda: json.dump(O, open(out, 'w'), ensure_ascii=False, indent=0)
if kind == 'words':
    import torch
    from faster_whisper import WhisperModel
    from transformers import HubertForCTC, Wav2Vec2Processor
    ID = 'facebook/hubert-large-ls960-ft'; P = Wav2Vec2Processor.from_pretrained(ID); M = HubertForCTC.from_pretrained(ID).eval()
    L = {s: WhisperModel(s, compute_type='int8') for s in ('large-v3', 'medium.en')}
    RIVAL = {'chick': ['check', 'cheek', 'chuck'], 'wall': ['while', 'wow', 'well', 'whale'], 'eagle': ['ego', 'legal', 'eager'], 'the': ['they', 'though', 'da'], 'gram': ['graham', 'grim', 'grand'],
             'hundredths': ['hundreds', 'hundred'], 'pe': ['pv', 'p', 'pa'], 'nis': ['ness', 'niece', 'nus'], 'hue': ['who', 'way', 'hooey'], 'hot': ['hut', 'hat', 'heart'], 'skip': ['skipper', 'scape', 'skep'], 'nuts': ['nut', 'knots', 'nets']}
    F = [(p, os.path.basename(p).split('-')[0]) for p in sorted(glob.glob('tools/tmp/out/x/*.mp3'))]
    F += [(f, w.split('|')[0].replace('.', '')) for w, f, _ in json.load(open('tools/tmp/picked.json')).values()]
    J, D, R = W.jobs(), json.load(open(W.OUT)), json.load(open(W.REVIEWED))
    F += [(J[k][1][0], 'gram') for k in D if D[k][1].lower() == 'gram' and k in J]
    for p, w in list(dict.fromkeys(F))[i::n]:
        x = W.load(p)
        with torch.no_grad(): lp = torch.log_softmax(M(torch.tensor((x - x.mean()) / (x.std() + 1e-7))[None].float()).logits[0], -1)
        ll = lambda s: -float(torch.nn.functional.ctc_loss(lp[:, None], torch.tensor([P.tokenizer.convert_tokens_to_ids(list(s.upper()))]), torch.tensor([lp.shape[0]]), torch.tensor([len(s)]), blank=0, reduction='sum'))
        g = ll(w); r = sorted(((round(g - ll(q), 2), q) for q in RIVAL[w]))[0]
        h = {s: ' '.join(z.text for z in m.transcribe(x, language='en', beam_size=5, condition_on_previous_text=False)[0]).strip() for s, m in L.items()}
        O[p] = [w, *r, P.batch_decode(lp.argmax(-1)[None])[0], *h.values()]; print(p, *O[p], sep=' | ', flush=True); save()
else:
    W.MODEL = 'facebook/wav2vec2-xlsr-53-espeak-cv-ft'; ear = W.Ear(); wh = W.Whisper(ear); hear = wh.hear
    wh.hear = lambda p, size: hear(p, 'large-v3-turbo')
    J, D = W.jobs(phrases=True), json.load(open(W.PHRASES))
    for k in [k for k in D if k in J and D[k][-1] != 'cũ'][i::n]:
        O[k] = W.judge_phrase(ear, wh, J[k][1][0], J[k][0])
        if O[k][0] != 'ok': print(*O[k], J[k][1][0], sep=' | ', flush=True)
        if len(O) % 20 == 0: save()
save()
