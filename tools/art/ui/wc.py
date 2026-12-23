"""Bộ vẽ màu nước nhỏ: mảng loang + viền đọng màu + nét mực, trên giấy trắng."""
import numpy as np, math, random
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as gf, zoom
class WC:
    def __init__(s,w,h,k=2,seed=7):
        s.k=k;s.W,s.H=int(w*k),int(h*k);s.r=random.Random(seed);n=np.random.default_rng(seed)
        s.c=np.ones((s.H,s.W,3),np.float32)
        def no(sig):
            f=max(1,int(sig/2));a=gf(n.random((s.H//f+3,s.W//f+3)).astype(np.float32),sig/f)
            a=(a-a.mean())/a.std();a=np.asarray(Image.fromarray(a).resize((s.W+f,s.H+f),3))[:s.H,:s.W];return a
        s.lo=no(26*k/2);s.mid=no(7*k/2);s.fi=no(1.6*k/2);s.hi=no(.8)
    @staticmethod
    def rgb(c): return np.array([int(c[i:i+2],16)/255 for i in(1,3,5)],np.float32)
    @staticmethod
    def spline(p,closed=True,n=10):
        out=[];m=len(p);g=(lambda i:p[i%m]) if closed else (lambda i:p[min(max(i,0),m-1)])
        for i in range(m if closed else m-1):
            a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
            for j in range(n):
                t=j/n;out.append(tuple(.5*((2*b[q])+(-a[q]+c[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(-a[q]+3*b[q]-3*c[q]+d[q])*t**3) for q in(0,1)))
        if not closed: out.append(p[-1])
        return out
    def wash(s,p,col,d=.85,edge=.45,rough=1.,cover=1.,smooth=True,col2=None,gran=.07,soft=0,var=.13):
        """p: đa giác (đơn vị css). col2: màu loang dần xuống dưới. soft: mép nhòe (px css)."""
        k=s.k;q=s.spline(p) if smooth else p
        xs=[a[0]*k for a in q];ys=[a[1]*k for a in q];pad=int(10*k+soft*3*k)
        x0,x1=max(0,int(min(xs))-pad),min(s.W,int(max(xs))+pad);y0,y1=max(0,int(min(ys))-pad),min(s.H,int(max(ys))+pad)
        if x1<=x0 or y1<=y0:return
        im=Image.new('L',(x1-x0,y1-y0),0);ImageDraw.Draw(im).polygon([(a-x0,b-y0) for a,b in zip(xs,ys)],fill=255)
        m=np.asarray(im,np.float32)/255;sl=np.s_[y0:y1,x0:x1]
        if soft: a=np.clip(gf(m,soft*k)*1.15+s.mid[sl]*.05*(gf(m,soft*k)>.02),0,1);inn=0
        else:
            b=gf(m,1.6*k*max(.4,min(rough,1.4)));a=np.clip((b+s.fi[sl]*.05*rough+s.mid[sl]*.05*rough-.5)*3.2/max(.5,rough)+.5,0,1)
            inn=a*(1-gf(a,1.7*k))
        den=a*(d+var*s.lo[sl]*d+gran*s.hi[sl])+edge*inn
        den=np.clip(den,0,1.25)[...,None]
        c=s.rgb(col)
        if col2:
            t=np.clip((np.arange(y0,y1)-min(ys))/max(1,max(ys)-min(ys)),0,1)[:,None,None]+s.lo[sl][...,None]*.1
            t=np.clip(t,0,1);c=c*(1-t)+s.rgb(col2)*t
        base=s.c[sl]*(1-a[...,None]*cover)+a[...,None]*cover
        s.c[sl]=base*np.clip(1-den*(1-c),0,1)
    def blob(s,x,y,rx,ry,col,n=9,j=.12,**k):
        s.wash([(x+rx*(1+s.r.uniform(-j,j))*math.cos(2*math.pi*i/n),y+ry*(1+s.r.uniform(-j,j))*math.sin(2*math.pi*i/n)) for i in range(n)],col,**k)
    def ink(s,p,w=1.1,col='#5b4038',a=.8,smooth=True,closed=False):
        """Nét mực nâu, đậm nhạt nhẹ như bút lông kim."""
        k=s.k;z=2;q=s.spline(p,closed,8) if smooth and len(p)>2 else list(p)+([p[0]] if closed else [])
        if not smooth or len(p)==2:
            o=[]
            for A,B in zip(q,q[1:]):
                n=max(2,int(math.dist(A,B)/3));o+=[(A[0]+(B[0]-A[0])*i/n+s.r.uniform(-.15,.15),A[1]+(B[1]-A[1])*i/n+s.r.uniform(-.15,.15)) for i in range(n)]
            q=o+[q[-1]]
        xs=[a[0]*k for a in q];ys=[a[1]*k for a in q];x0,x1=max(0,int(min(xs))-6),min(s.W,int(max(xs))+6);y0,y1=max(0,int(min(ys))-6),min(s.H,int(max(ys))+6)
        if x1<=x0 or y1<=y0:return
        im=Image.new('L',((x1-x0)*z,(y1-y0)*z),0);D=ImageDraw.Draw(im);ph=s.r.random()*6
        for i in range(len(q)-1):
            ww=w*k*z*(.8+.3*math.sin(ph+i*.35))
            A=((xs[i]-x0)*z,(ys[i]-y0)*z);B=((xs[i+1]-x0)*z,(ys[i+1]-y0)*z);D.line([A,B],fill=255,width=max(1,round(ww)));r=ww/2-.5
            if r>.8:D.ellipse([B[0]-r,B[1]-r,B[0]+r,B[1]+r],fill=255)
        m=np.asarray(im.resize((x1-x0,y1-y0),1),np.float32)[...,None]/255*a
        sl=np.s_[y0:y1,x0:x1];s.c[sl]=s.c[sl]*(1-m)+s.rgb(col)*m
    def img(s): return Image.fromarray((np.clip(s.c,0,1)*255).astype(np.uint8))
