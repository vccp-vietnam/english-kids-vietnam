"""Biểu tượng bước học + nền đồng cỏ (public/img/ui). Chạy: python3 tools/art/ui/small.py (cần numpy scipy pillow)."""
import sys;sys.path.insert(0,__import__('os').path.dirname(__file__))
from wc import *
O=__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../../public/img/ui/')
def box(x,y,w,h):return[(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
def pic(n,f,seed):
    s=WC(72,72,3,seed);f(s);s.img().save(O+f'i-{n}.webp',quality=86)
def W(s,p,c,**k):s.wash(p,c,smooth=k.pop('smooth',False),rough=.5,**k);s.ink(p,1.6,smooth=False,closed=True)
def chant(s):
    s.wash([(18,34),(54,34),(50,60),(22,60)],'#e8574a',smooth=False,rough=.5,col2='#c23f35');s.blob(36,34,19,7,'#fff1cf',n=14,j=.01,rough=.4)
    s.ink([(36+19*math.cos(a/8*math.pi),34+7*math.sin(a/8*math.pi)) for a in range(16)],1.6,closed=True);s.ink([(17,35),(22,60),(36,63),(50,60),(55,35)],1.6)
    for i in range(4):s.ink([(20+i*8.5,41),(24.5+i*8.5,59),(28.5+i*8.5,41)],1.1,'#fff1cf',.95,smooth=False)
    for a,b in(((10,14),(30,31)),((60,12),(43,31))):s.ink([a,b],3.4,'#b9834f',1);s.blob(b[0],b[1],3.4,3.4,'#ffc53d',n=8,rough=.3)
def words(s):
    W(s,[(12,20),(40,13),(48,49),(20,56)],'#bfe0ea');W(s,[(28,18),(59,22),(54,60),(23,56)],'#ffffff',d=0,edge=.05)
    s.blob(41,41,10.5,10,'#e8574a',col2='#c23f35',n=12,j=.04,rough=.5);s.ink([(41,32),(42,26)],1.7);s.blob(47,27,5,2.6,'#6fa443',rough=.4)
def talk(s):
    W(s,[(8,15),(44,12),(47,36),(26,38),(18,47),(18,38),(10,38)],'#ffd76a');W(s,[(30,34),(64,31),(64,53),(56,54),(57,63),(46,55),(32,56)],'#8fcbe6')
    for x in(19,27,35):s.blob(x,26,2.2,2.2,'#5b4038',n=8,rough=.2)
    for x in(41,48,55):s.blob(x,44,2.2,2.2,'#ffffff',n=8,rough=.2,d=0,edge=0)
def sounds(s):
    s.blob(36,36,25,24,'#f7b7c6',n=12,j=.05,col2='#f08aa3')
    s.ink([(45,29),(36,24),(26,31),(25,43),(33,50),(43,45),(46,33)],4.2,'#ffffff',1);s.ink([(47,26),(46,42),(52,49)],4.2,'#ffffff',1)
    s.ink([(62,20),(66,30),(64,40)],1.8);s.ink([(10,20),(6,30),(8,40)],1.8)
def speak(s):
    s.wash([(26,16),(36,9),(46,16),(46,36),(36,43),(26,36)],'#6bb0d8',rough=.5,col2='#3f86b8');s.ink([(26,16),(36,9),(46,16),(46,36),(36,43),(26,36)],1.6,closed=True)
    for y in(19,25,31):s.ink([(30,y),(42,y)],1.2,'#ffffff',.9)
    s.ink([(19,31),(22,46),(36,51),(50,46),(53,31)],2.2);s.ink([(36,51),(36,61)],2.4);s.ink([(26,62),(46,62)],2.6)
def writing(s):
    W(s,box(11,24,42,38),'#ffffff',d=0,edge=.05)
    for y in(34,43,52):s.ink([(16,y),(48,y)],1,'#8fbede',.9)
    W(s,[(28,45),(54,10),(63,17),(37,51),(27,54)],'#ffc53d');s.wash([(54,10),(58,5),(67,12),(63,17)],'#f08aa3',smooth=False,rough=.4);s.wash([(27,54),(28,49),(32,52)],'#3d2c28',smooth=False,rough=.2)
def game(s):
    W(s,[(14,28),(36,18),(58,28),(36,39)],'#fff1cf');W(s,[(14,28),(36,39),(36,64),(14,52)],'#e8574a');W(s,[(58,28),(36,39),(36,64),(58,52)],'#f0a52e')
    s.blob(36,28,4,2.3,'#5b4038',n=8,rough=.2)
    for x,y in((20,39),(30,54),(25,46.5),(42,54),(52,38)):s.blob(x,y,2.4,3,'#ffffff',n=8,rough=.2,d=0,edge=0)
def chest(s):
    s.wash([(10,36),(14,20),(36,14),(58,20),(62,36)],'#b9774a',rough=.5);s.ink([(10,36),(14,20),(36,14),(58,20),(62,36)],1.7)
    W(s,box(10,36,52,25),'#c98a55',col2='#a0643c')
    for x in(16,50):s.wash(box(x,19,6,42),'#ffc53d',smooth=False,rough=.4)
    s.blob(36,40,6,7,'#ffc53d',n=9,j=.02,rough=.3);s.ink([(36,38),(36,43)],2)
def reading(s):
    W(s,[(36,22),(12,17),(12,52),(36,58)],'#fff7e2');W(s,[(36,22),(60,17),(60,52),(36,58)],'#fff7e2')
    for y in(27,34,41):s.ink([(17,y-2),(31,y+1)],1.3,'#6b93b3',.8);s.ink([(41,y+1),(55,y-2)],1.3,'#6b93b3',.8)
    s.wash([(44,20),(50,19),(50,33),(47,30),(44,34)],'#e8574a',smooth=False,rough=.4);s.ink([(10,20),(10,56),(36,62),(62,56),(62,20)],1.8,'#c04a34',.9,smooth=False)
def listening(s):
    s.ink([(15,42),(16,24),(36,11),(56,24),(57,42)],4.4,'#5b7fb5',1)
    for x in(16,56):s.blob(x,46,8,12,'#ffc53d',n=10,j=.03,rough=.4,col2='#e59a1e');s.ink([(x+8*math.cos(a/6*math.pi),46+12*math.sin(a/6*math.pi)) for a in range(12)],1.5,closed=True)
    s.ink([(31,48),(31,36),(42,33),(42,45)],2,smooth=False);s.blob(28.5,48.5,3.4,2.8,'#5b4038',n=8,rough=.2);s.blob(39.5,45.5,3.4,2.8,'#5b4038',n=8,rough=.2)
def puzzle(s):
    p=[(13,24),(29,24),(28,17),(33,12),(38,17),(37,24),(54,24),(54,38),(61,37),(65,42),(61,47),(54,46),(54,62),(13,62),(13,47),(20,48),(24,43),(20,38),(13,39)]
    s.wash(p,'#8cc95a',smooth=False,rough=.8,col2='#5f9a41');s.ink(p,1.7,smooth=False,closed=True)
    s.ink([(27,37),(33,31),(40,36),(34,44),(34,48)],3.2,'#ffffff',1);s.blob(34,54,2.2,2.2,'#ffffff',n=8,d=0,edge=0,rough=.2)
def move(s):
    s.blob(38,30,19,19,'#e8574a',n=14,j=.01,rough=.4,col2='#c23f35');s.wash([(21,24),(38,30),(56,23),(57,31),(38,38),(20,32)],'#ffe08a',rough=.4)
    s.ink([(38+19*math.cos(a/8*math.pi),30+19*math.sin(a/8*math.pi)) for a in range(16)],1.6,closed=True)
    s.blob(38,63,15,3,'#b9c7cf',cover=0,rough=.5);s.ink([(9,56),(13,46),(12,38)],1.8);s.ink([(62,54),(66,46)],1.8)
for i,(n,f) in enumerate(dict(reading=reading,listening=listening,puzzle=puzzle,move=move,chant=chant,words=words,talk=talk,sounds=sounds,speak=speak,writing=writing,game=game,chest=chest).items()):pic(n,f,20+i)
# nền đường học trong Unit: 360x640, chỗ đứng khớp NODES trong mock.html
s=WC(360,640,2,5);R=s.r
s.wash([(-30,-40),(390,-40),(390,680),(-30,680)],'#dcebA0',col2='#b9d96d',smooth=False,var=.1)
for y,c in((120,'#cfe48c'),(270,'#e9e08a'),(420,'#c2de78'),(560,'#a9d060')):s.wash([(-30,y+60),(-30,y),(90,y-22),(210,y+6),(390,y-16),(390,y+70),(200,y+90)],c,edge=.45,d=.8,var=.08)
for _ in range(26):
    x,y=R.choice([R.uniform(8,24),R.uniform(300,352)]),R.uniform(10,630)
    for d in(-2,0,2):s.ink([(x,y),(x+d*1.2,y-5)],.9,'#6fa443',.7)
for _ in range(22):s.blob(R.choice([R.uniform(6,26),R.uniform(296,354)]),R.uniform(10,630),2.4,2.4,R.choice(['#f2708a','#ffc53d','#ffffff','#e8574a']),n=6,rough=.3)
s.img().save(O+'field.webp',quality=76)
