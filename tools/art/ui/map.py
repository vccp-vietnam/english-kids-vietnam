"""Bản đồ đồng quê màu nước (public/img/map/world.webp). Chạy: python3 tools/art/ui/map.py"""
import sys,time;sys.path.insert(0,__import__('os').path.dirname(__file__))
from wc import *
W,H=360,1120
s=WC(W,H,2.4);R=s.r
INK='#5b4038'
def box(x,y,w,h):return[(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
def tree(x,y,r,c='#7fb24a',c2='#4f8b3a',trunk=True):
    if trunk:s.wash([(x-r*.13,y-r*.3),(x+r*.13,y-r*.3),(x+r*.17,y+r*.75),(x-r*.17,y+r*.75)],'#9a6a45',smooth=False,rough=.5)
    s.blob(x,y-r*.5,r,r*.85,c,n=11,j=.13,col2=c2)
    s.blob(x+r*.25,y-r*.25,r*.55,r*.42,c2,d=.45,cover=0,edge=.3)
    for a in(-.45,.1,.5):s.ink([(x+a*r-r*.16,y-r*.55-a*a*r*.5),(x+a*r,y-r*.66-a*a*r*.5),(x+a*r+r*.16,y-r*.52-a*a*r*.5)],.8,a=.45)
def palm(x,y,h,lean=4):
    s.wash([(x-1.6,y),(x+1.6,y),(x+lean+1,y-h),(x+lean-1,y-h)],'#a57e55',smooth=False,rough=.4)
    for a in(-160,-130,-100,-70,-40,-15,-185):
        a=math.radians(a+R.uniform(-8,8));L=h*.42
        X,Y=x+lean,y-h;ex,ey=X+math.cos(a)*L,Y+math.sin(a)*L*.7+L*.28;mx,my=X+math.cos(a)*L*.6,Y+math.sin(a)*L*.8
        s.wash([(X,Y),(mx,my-2.2),(ex,ey),(mx,my+2.6)],R.choice(['#6fa443','#558f3f','#8bbb4c']),rough=.5)
def house(x,y,w,wall='#fff1cf',roof='#dd6242',door='#6b93b3',h=None,tall=1):
    """x,y: giữa chân nhà. Nhà ba gian mái ngói."""
    h=h or w*.36*tall;r=w*.34
    s.wash(box(x-w/2,y-h,w,h),wall,smooth=False,rough=.4,edge=.3)
    s.wash(box(x-w*.09,y-h*.78,w*.18,h*.78),door,smooth=False,rough=.4)
    for a in(-.33,.24) if w>26 else():s.wash(box(x+a*w,y-h*.72,w*.12,h*.36),door,d=.8,smooth=False,rough=.3)
    p=[(x-w*.62,y-h*.93),(x-w*.44,y-h-r),(x+w*.44,y-h-r),(x+w*.62,y-h*.93)]
    s.wash(p,roof,smooth=False,rough=.5,col2='#c04a34' if roof=='#dd6242' else None)
    for i in range(1,7):
        t=i/7;s.ink([(x-w*.44+w*.88*t,y-h-r+1),(x-w*.62+w*1.24*t,y-h*.95)],.55,a=.35)
    s.ink(p,1,smooth=False,closed=True);s.ink([(x-w/2,y-h*.9),(x-w/2,y),(x+w/2,y),(x+w/2,y-h*.9)],.9,smooth=False,a=.7)
def cloud(x,y,w,c='#cfe6f4'):
    s.wash([(x-w*.5,y),(x-w*.42,y-w*.13),(x-w*.2,y-w*.17),(x-w*.05,y-w*.3),(x+w*.18,y-w*.24),(x+w*.3,y-w*.13),(x+w*.48,y-w*.1),(x+w*.5,y)],c,d=.55,edge=.25,rough=1.2,col2='#ffffff')
def karst(x,y,w,h,c='#9cc7bd',c2='#d3e8d6'):
    p=[(x-w/2,y),(x-w*.42,y-h*.45),(x-w*.27,y-h*.83),(x-w*.05,y-h),(x+w*.16,y-h*.9),(x+w*.33,y-h*.52),(x+w*.5,y)]
    s.wash(p,c,col2=c2,edge=.4,rough=1.2)
    for a in(-.2,.02,.2):s.ink([(x+a*w,y-h*.75),(x+a*w+3,y-h*.6),(x+a*w-1,y-h*.45)],.8,'#5d8a86',.4)
def bush(x,y,r,c='#8fbf4e'):s.blob(x,y,r,r*.6,c,n=8,j=.2,col2='#5f9a41')
def rice(p,c,c2,rows,dx=0):
    s.wash(p,c,col2=c2,edge=.5)
def tufts(x,y,w,h,n,c='#5f9a41'):
    for _ in range(n):
        a,b=x+R.uniform(-w,w),y+R.uniform(-h,h)
        for d in(-1.8,0,1.8):s.ink([(a,b),(a+d,b-R.uniform(3,5))],.7,c,.65)
def flowers(x,y,w,h,n):
    for _ in range(n):s.blob(x+R.uniform(-w,w),y+R.uniform(-h,h),1.9,1.9,R.choice(['#f2708a','#ffc53d','#ffffff','#e8574a','#b08ae0']),n=6,rough=.3)
t0=time.time()
# --- trời
s.wash([(-30,-30),(390,-30),(390,430),(-30,430)],'#8fd0ee',d=.95,soft=14,smooth=False,col2='#fff4d6',var=.16)
s.blob(300,64,62,58,'#fff0b0',soft=13,cover=1,d=.8);s.blob(300,64,23,23,'#ffc53d',edge=.3)
cloud(60,58,92);cloud(350,150,96);cloud(20,190,80)
# --- núi xa
for a in((40,330,130,120),(330,330,140,150),(250,335,110,92),(130,340,120,70)):karst(*a,c='#a9d3d8',c2='#e6f3ea')
# --- lâu đài trên mây (L5)
cloud(182,186,210,'#bfe0f2')
def tower(x,y,w,h,roof):
    s.wash(box(x-w/2,y-h,w,h),'#fff0dc',smooth=False,rough=.4,col2='#f3cfc0');s.ink(box(x-w/2,y-h,w,h),.9,smooth=False,closed=True,a=.6)
    s.wash([(x-w*.72,y-h),(x,y-h-w*1.25),(x+w*.72,y-h)],roof,smooth=False,rough=.4);s.ink([(x-w*.72,y-h),(x,y-h-w*1.25),(x+w*.72,y-h)],.9,smooth=False,closed=True)
    s.blob(x,y-h*.68,w*.13,w*.2,'#6b93b3',n=8,j=.02,rough=.3)
    s.ink([(x,y-h-w*1.25),(x,y-h-w*1.25-7)],.8);s.wash([(x,y-h-w*1.25-8),(x+8,y-h-w*1.25-5.5),(x,y-h-w*1.25-3)],'#ffc53d',smooth=False,rough=.3)
tower(148,168,19,40,'#7a9ed1');tower(216,168,19,40,'#7a9ed1');tower(182,166,26,62,'#dd6242')
s.wash(box(150,143,64,27),'#fff5e6',smooth=False,rough=.4,col2='#f3cfc0');s.ink([(150,170),(150,143)]+[(150+i*8,143-(4 if i%2 else 0)) for i in range(1,8)]+[(214,143),(214,170)],.9,smooth=False,a=.7)
s.wash([(174,171),(174,158),(182,150),(190,158),(190,171)],'#9a6a45',rough=.4)
cloud(140,190,110,'#d9ecf7');cloud(228,192,104,'#d9ecf7')
# --- đồi gió (L4): ruộng bậc thang
s.wash([(-30,470),(-30,330),(20,296),(80,282),(150,306),(215,356),(250,420),(250,480)],'#c5dc78',col2='#93c255',edge=.5)
for i,y in enumerate((316,338,362,388,416)):
    s.wash([(-30,y+34),(-30,y+6),(40+i*3,y-9),(100+i*10,y-5),(165+i*16,y+20),(190+i*14,y+44)],['#e6d873','#b4d565','#dfe08a','#9fcb5b','#d4dd74'][i],col2='#a6cf60',edge=.75,var=.1)
def mill(x,y,h):
    s.wash([(x-h*.16,y),(x+h*.16,y),(x+h*.1,y-h),(x-h*.1,y-h)],'#fff5e6',smooth=False,rough=.4,col2='#f0d2bd');s.ink([(x-h*.16,y),(x-h*.1,y-h),(x+h*.1,y-h),(x+h*.16,y)],.9,smooth=False,a=.7)
    s.wash([(x-h*.15,y-h),(x,y-h*1.25),(x+h*.15,y-h)],'#dd6242',smooth=False,rough=.4)
    for a in(25,115,205,295):
        a=math.radians(a);c,d=math.cos(a),math.sin(a);X,Y=x,y-h;L=h*.62
        s.wash([(X+c*4,Y+d*4),(X+c*L,Y+d*L),(X+c*L-d*h*.17,Y+d*L+c*h*.17),(X+c*4-d*h*.12,Y+d*4+c*h*.12)],'#8dc3de',smooth=False,rough=.3);s.ink([(X,Y),(X+c*L,Y+d*L)],.9)
    s.wash(box(x-h*.05,y-h*.28,h*.1,h*.28),'#9a6a45',smooth=False,rough=.3)
mill(86,318,42);mill(38,322,26)
house(134,330,24)
# --- đất chính
s.wash([(-30,1160),(-30,500),(40,462),(140,470),(240,440),(320,404),(400,410),(400,1160)],'#cfe48c',col2='#b7d86b',edge=.5,var=.1)
# --- cây đa (Thư viện)
s.blob(290,492,70,13,'#86b04c',cover=0,d=.6)
for a in(-26,-14,0,13,25):s.wash([(290+a*.35-4,440),(290+a*.35+4,440),(290+a+5,494),(290+a-4,494)],'#a87a52',rough=.6)
for x,y,r in((250,428,27),(330,428,28),(272,402,30),(312,400,31),(290,424,34)):s.blob(x,y,r,r*.78,'#7db048',col2='#4d8a3b',n=11)
for x in(252,264,318,330):s.ink([(x,440),(x+1,455),(x-1,R.uniform(462,476))],1,'#8a6242',.7)
s.wash([(282,494),(282,475),(290,467),(298,475),(298,494)],'#ffe08a',rough=.4);s.ink([(282,494),(282,475),(290,467),(298,475),(298,494)],.9)
for x,y,c in((256,430,'#e8574a'),(278,416,'#ffc53d'),(306,420,'#6b93b3'),(326,434,'#f2708a')):s.wash([(x-6,y),(x,y+2),(x+6,y),(x+6,y+7),(x,y+9),(x-6,y+7)],c,smooth=False,rough=.3);s.ink([(x,y+2),(x,y+9)],.7)
# --- sông
river=[(212,404),(206,440),(222,476),(212,520),(166,560),(150,600),(196,640),(196,676),(196,720),(240,770),(300,800),(400,790)]
rl=s.spline(river,False,8)
def ribbon(l,w0,w1):
    n=len(l);A=[];B=[]
    for i,(x,y) in enumerate(l):
        a,b=l[max(0,i-1)],l[min(n-1,i+1)];d=math.dist(a,b) or 1;nx,ny=-(b[1]-a[1])/d,(b[0]-a[0])/d;w=w0+(w1-w0)*i/n;A.append((x+nx*w,y+ny*w));B.append((x-nx*w,y-ny*w))
    return A+B[::-1]
s.wash(ribbon(rl,4,27),'#7cc6e2',smooth=False,col2='#5fb3d8',edge=.6,var=.12)
s.wash([(180,905),(196,848),(250,812),(330,796),(400,800),(400,990),(330,986),(230,966)],'#6fbfe0',col2='#8fd2e6',edge=.6,var=.14)
for x,y in((214,480),(170,566),(172,610),(196,690),(230,860),(340,820),(214,910),(262,962),(346,950),(256,790)):s.ink([(x-9,y),(x-4,y-2),(x,y),(x+4,y-2),(x+9,y)],.9,'#ffffff',.85)
# --- phố bên sông (L3)
for a in((40,556,34,'#ffd98a','#dd6242',1.5),(74,560,30,'#f7b7a0','#8a5a45',1.8),(104,562,32,'#fff1cf','#dd6242',1.35),(56,592,38,'#bfe0ea','#dd6242',1.1),(98,598,36,'#ffd98a','#8a5a45',1.2)):house(a[0],a[1],a[2],a[3],a[4],tall=a[5])
for x,c in((40,'#e8574a'),(62,'#ffc53d'),(84,'#e8574a'),(106,'#ffc53d')):s.blob(x,570,3,3.8,c,n=7,rough=.3)
s.ink([(26,560),(50,567),(84,567),(120,560)],.7)
bd=[(140,592),(152,572),(174,570),(188,586)]
s.wash([(136,598),(148,576),(172,571),(194,590),(194,597),(172,582),(152,586),(142,604)],'#e8a36b',rough=.4);s.ink([(136,598),(150,575),(172,571),(194,590)],1)
for x,y in((146,580),(160,572),(176,573),(188,583)):s.ink([(x,y),(x,y-7)],1)
s.wash([(184,648),(192,655),(208,655),(216,647),(208,650),(192,651)],'#9a6a45',rough=.4);s.wash([(194,649),(200,638),(207,649)],'#ffe08a',rough=.4);s.ink([(184,648),(192,655),(208,655),(216,647)],.9)
# --- rừng cầu vồng (L2)
for i,c in enumerate(('#f0705f','#f7a34b','#ffd755','#8cc95a','#6bb7e0','#a98bd8')):
    r0,r1=58-i*4.4,58-(i+1)*4.4
    s.wash([(285+r0*math.cos(math.radians(a)),650+r0*math.sin(math.radians(a))) for a in range(180,361,12)]+[(285+r1*math.cos(math.radians(a)),650+r1*math.sin(math.radians(a))) for a in range(360,179,-12)],c,smooth=False,d=.75,edge=.15,rough=.5)
for x,y,r,c,d in((236,652,17,'#8fbf4e','#5f9a41'),(338,650,20,'#f2a35c','#dd6a4a'),(260,664,15,'#f3a0b4','#dd6f8d'),(316,668,17,'#8fbf4e','#4f8b3a'),(290,660,20,'#ffd15a','#eba03a'),(350,676,14,'#8fbf4e','#5f9a41'),(238,682,13,'#b39ade','#8a6cc4')):tree(x,y,r,c,d)
# --- đồng cỏ nắng (L1)
s.wash([(-30,770),(40,742),(110,744),(168,770),(150,812),(60,826),(-30,822)],'#e9dd6f',col2='#bfd862',edge=.5)
for i in range(5):s.ink([(-4,770+i*11),(50,757+i*12),(100,758+i*12),(150,772+i*9)],.8,'#93ad3e',.55)
house(44,764,40);tree(16,762,17);palm(76,764,36);palm(84,766,28,-4)
# trâu
bx,by=112,790
s.wash([(bx-17,by),(bx-15,by-10),(bx-4,by-13),(bx+9,by-12),(bx+15,by-7),(bx+14,by+3),(bx+12,by+10),(bx+8,by+10),(bx+7,by+3),(bx-7,by+3),(bx-8,by+10),(bx-13,by+10),(bx-14,by+3)],'#7d7480',rough=.4,smooth=False)
s.blob(bx-20,by-9,6,5.5,'#7d7480',n=8,rough=.4);s.ink([(bx-23,by-13),(bx-31,by-15),(bx-31,by-21)],2.2,'#4a3f45',1);s.ink([(bx-17,by-13),(bx-9,by-15),(bx-9,by-21)],2.2,'#4a3f45',1);s.blob(bx-22,by-9,.8,.8,'#2b2024',n=6,rough=.2);s.ink([(bx+15,by-6),(bx+19,by+2),(bx+17,by+6)],1)
for x,y,c,q in((66,694,'#e8574a',(80,740)),(122,680,'#ffc53d',(104,738))):
    s.wash([(x,y-13),(x+9,y),(x,y+13),(x-9,y)],c,smooth=False,rough=.4);s.ink([(x,y-13),(x+9,y),(x,y+13),(x-9,y)],.9,smooth=False,closed=True);s.ink([(x-9,y),(x+9,y)],.6);s.ink([(x,y-13),(x,y+13)],.6)
    s.ink([(x,y+13),(x+5,y+22),(x-3,y+30),(x+3,y+38)],1,c,.9);s.ink([(x,y),(x+(q[0]-x)*.6,y+30),q],.5,a=.5)
# --- đảo toán
s.wash([(228,912),(236,886),(276,874),(330,878),(352,900),(344,922),(290,934),(244,930)],'#f3dfa2',edge=.55,col2='#e2c479')
s.wash([(238,904),(250,886),(286,878),(328,884),(342,902),(322,914),(270,918)],'#b9d968',edge=.4,col2='#8fc152')
def cube(x,y,a,c,ch):
    s.wash(box(x-a/2,y-a,a,a),c,smooth=False,rough=.35);s.ink(box(x-a/2,y-a,a,a),1,smooth=False,closed=True)
    for q in ch:s.ink([(x+u*a,y-a+v*a) for u,v in q],1.7,'#ffffff',1,smooth=len(q)>3)
ONE=[[(-.12,.32),(.04,.18),(.04,.82)]];TWO=[[(-.2,.33),(0,.18),(.2,.35),(-.02,.6),(-.22,.8)],[(-.22,.8),(.24,.8)]];THR=[[(-.18,.24),(.06,.17),(.18,.34),(0,.48),(.2,.64),(.04,.83),(-.2,.76)]]
cube(270,905,20,'#e8574a',ONE);cube(292,908,20,'#4a9fd0',TWO);cube(281,887,20,'#f0a52e',THR)
palm(322,906,36,-5);palm(334,908,26,5);bush(250,908,8)
# --- làng mầm non
s.blob(100,1010,92,34,'#a8cf5f',cover=0,d=.45,soft=5)
house(58,1000,44,roof='#e08a3e',wall='#ffe9b8');house(106,990,50,wall='#fff5e6');house(150,1008,38,roof='#6fa0c4',wall='#ffe0cf')
tree(20,1004,18);tree(182,1012,15,'#f3a0b4','#dd6f8d');palm(82,968,32)
s.ink([(196,1012),(196,984),(222,984),(222,1012)],1.6,'#a57e55',1,smooth=False);s.ink([(204,984),(204,1002)],.7);s.ink([(214,984),(214,1002)],.7);s.wash(box(201,1001,16,4),'#e8574a',smooth=False,rough=.3)
s.wash([(-30,1160),(-30,1086),(60,1070),(180,1082),(300,1062),(400,1074),(400,1160)],'#9fcb5b',col2='#6fae48',edge=.5)
# --- đường làng
path=[(112,1042),(176,1058),(214,1030),(186,990),(156,940),(120,890),(96,846),(140,826),(176,800),(166,752),(206,728),(262,712),(276,694),(230,694),(140,660),(96,634),(80,612)]
path2=[(130,606),(140,540),(170,500),(180,452),(150,420),(108,384),(94,346),(92,330)]
for q,w in((path,6),(path2,4.6)):
    l=s.spline(q,False,8);s.wash(ribbon(l,w*(1 if q is path else .95),w*.62),'#f6e3b4',smooth=False,edge=.7,rough=.7,col2='#f1d69b')
def bridge(x,y,L,a,w=8):
    c,d=math.cos(a),math.sin(a);P=lambda u,v:(x+u*c-v*d,y+u*d+v*c)
    s.wash([P(-L,-w),P(L,-w),P(L,w),P(-L,w)],'#e0a066',smooth=False,rough=.4)
    for i in range(-5,6):s.ink([P(i*L/5.5,-w),P(i*L/5.5,w)],.7,a=.5)
    for v in(-w,w):
        s.ink([P(-L,v),P(L,v)],1.3);s.ink([P(-L,v-5),P(L,v-5)],1.1)
        for u in(-L,-L/3,L/3,L):s.ink([P(u,v),P(u,v-6)],1.2)
bridge(204,729,30,-.32);bridge(197,680,28,.42)
for i,(x,y) in enumerate(((120,300),(134,276),(142,252),(148,230),(156,210))):cloud(x,y,26-i*2,'#e8f4fb')
# --- điểm xuyết
for a in((30,880,30,40,10),(60,1050,60,12,8),(300,1030,50,24,14),(290,760,26,10,5),(330,560,24,40,10),(250,570,26,40,8),(30,660,24,30,6)):tufts(*a)
for a in((40,900,34,30,14),(300,1040,50,26,20),(270,590,40,30,10),(130,1080,90,10,10)):flowers(*a)
for x,y,r in((336,540,13),(14,640,14),(232,548,11),(10,930,15),(346,740,12),(332,1020,17)):tree(x,y,r)
for x,y,r in((300,560,9),(50,930,9),(350,1048,12),(20,1062,14),(240,1060,10),(190,1080,8)):bush(x,y,r)
import os
s.img().save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../public/img/map/world.webp'),quality=78,method=6)

