import json,os,glob,re,collections,sys
root=sys.argv[1]
issues=collections.defaultdict(list)
emo_word=collections.defaultdict(set)
def walk(o,f):
    if isinstance(o,dict):
        yield o
        for v in o.values(): yield from walk(v,f)
    elif isinstance(o,list):
        for v in o: yield from walk(v,f)
for lj in sorted(glob.glob(root+'/content/*/*/lesson.json')):
    d=os.path.dirname(lj); rel=os.path.relpath(d,root+'/content')
    L=json.load(open(lj))
    g=L.get('grade') or L.get('level')
    pk=json.load(open(d+'/pack.json')) if os.path.exists(d+'/pack.json') else {}
    ttsfiles={t['file']:t for t in pk.get('tts',[])}
    # missing files
    for o in walk(L,None):
        for k,v in o.items():
            if isinstance(v,str) and re.search(r'\.(mp3|svg|png|webp)$',v):
                if not os.path.exists(os.path.join(d,v)):
                    issues['missing-file'].append(f'{rel}: {v}' + ('' if v in ttsfiles else ' (không có trong tts)'))
    for w in L.get('words',[]):
        if w.get('img'): emo_word[w['img']].add(w['word'].lower())
    for st in L.get('steps',[]):
        for a in st.get('activities',[]) or []:
            t=a.get('type'); aid=f"{rel}#{st.get('kind')}/{a.get('id')}"
            if g in ('k','g1','g2') and t not in ('flashcard',) and not a.get('audio') and t!='speak':
                issues['no-audio-prereader'].append(f"{aid} [{t}] prompt={a.get('prompt')!r}")
            if t in('choice','listen','fill'):
                ch=a['choices']; ans=a['answer']
                if not (0<=ans<len(ch)): issues['bad-answer'].append(aid)
                keys=[json.dumps(c,ensure_ascii=False) for c in ch]
                if len(set(keys))<len(keys): issues['dup-choice'].append(f'{aid}: {keys}')
                if t=='choice' and g in('k','g1','g2'):
                    if any(c.get('text') and not c.get('img') for c in ch if isinstance(c,dict)) and not re.fullmatch(r'[\d\s.,/+\-×÷=?<>]+',''.join(c.get('text','') for c in ch)):
                        issues['text-choice-prereader'].append(f"{aid}: {[c.get('text') for c in ch]}")
            if t=='count':
                if a.get('choices') and a['n'] not in a['choices']: issues['count-no-answer'].append(aid)
            if t=='order' and len(a['words'])<2: issues['order-short'].append(aid)
            if t=='speak' and not a.get('audio'): issues['speak-no-audio'].append(aid)
print('LESSONS',len(glob.glob(root+'/content/*/*/lesson.json')))
for k,v in issues.items():
    print(f'== {k}: {len(v)}')
    for x in v[:15]: print('  ',x)
amb={e:w for e,w in emo_word.items() if len(w)>1}
print('== emoji dùng cho nhiều từ:',len(amb))
for e,w in list(amb.items())[:60]: print('  ',e,sorted(w))
