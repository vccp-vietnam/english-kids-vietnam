import json,glob,re,collections,sys
from spellchecker import SpellChecker
sp=SpellChecker()
EN_KEYS={'prompt','word','text','say','sentence','right','title','lines','words','patterns','choices','bins'}
cnt=collections.Counter(); where={}
def take(s,f):
    for w in re.findall(r"[A-Za-z][A-Za-z'’-]*",s):
        w=w.strip("'’-").lower()
        if len(w)<3: continue
        for part in w.split('-'):
            if part and part not in sp: cnt[part]+=1; where.setdefault(part,f)
def walk(o,f,k=None):
    if isinstance(o,dict):
        for kk,v in o.items():
            if kk in('vi','titleVi','promptVi','audio','img','id','review','note','emoji','strand','kind','icon'): continue
            walk(v,f,kk)
    elif isinstance(o,list):
        for v in o: walk(v,f,k)
    elif isinstance(o,str) and k in EN_KEYS|{None,'chant'}:
        take(o,f)
for lj in glob.glob(sys.argv[1]+'/content/*/*/lesson.json'):
    walk(json.load(open(lj)),lj.split('content/')[1])
for w,c in cnt.most_common():
    print(c,w,where[w])
