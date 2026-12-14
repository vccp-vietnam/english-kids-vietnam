"""Sinh nền bản đồ phiêu lưu (Cổng 2, đã duyệt) thành public/img/map/world.svg."""
import sys
def island(id,cx,ty,w,top1,top2,deco='',glow=None):
    h=w*0.32; d=w*0.42
    x0=cx-w/2; x1=cx+w/2; my=ty+h/2
    g=f'''<defs><radialGradient id="t{id}" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="{top1}"/><stop offset="1" stop-color="{top2}"/></radialGradient></defs>'''
    s=g
    if glow: s+=f'<ellipse cx="{cx}" cy="{my+d*0.5}" rx="{w*0.7}" ry="{d*0.9}" fill="{glow}" opacity=".45" filter="url(#bl12)"/>'
    s+=f'<path d="M{x0} {my} Q{x0+w*0.08} {my+d*0.7} {cx-w*0.12} {my+d*0.9} L{cx} {my+d*1.35} L{cx+w*0.14} {my+d*0.88} Q{x1-w*0.06} {my+d*0.7} {x1} {my} Z" fill="url(#cliff)"/>'
    s+=f'<path d="M{x0+w*0.12} {my+d*0.35} Q{cx} {my+d*0.6} {x1-w*0.12} {my+d*0.35}" stroke="#000" stroke-opacity=".12" stroke-width="3" fill="none"/>'
    s+=f'<ellipse cx="{cx}" cy="{my}" rx="{w/2}" ry="{h/2}" fill="url(#t{id})"/>'
    s+=f'<ellipse cx="{cx}" cy="{my-1}" rx="{w/2-2}" ry="{h/2-2}" fill="none" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="2"/>'
    import random as R
    r=R.Random(hash(id)%1000)
    for i in range(5):
        vx=x0+w*(0.2+0.15*i)+r.uniform(-6,6); vl=d*r.uniform(0.6,1.3)
        s+=f'<path d="M{vx:.0f} {my+d*0.3:.0f} q{r.uniform(-8,8):.0f} {vl/2:.0f} {r.uniform(-4,4):.0f} {vl:.0f}" stroke="#1E8C7A" stroke-width="2" fill="none" opacity=".8"/>'
        tc=r.choice(['#7DF9FF','#FF7BE5','#B6FF6B'])
        s+=f'<circle cx="{vx:.0f}" cy="{my+d*0.3+vl:.0f}" r="2.6" fill="{tc}"/><circle cx="{vx:.0f}" cy="{my+d*0.3+vl:.0f}" r="7" fill="{tc}" opacity=".35" filter="url(#bl3)"/>'
    for i in range(6):
        bx=cx+r.uniform(-w*0.42,w*0.42); by=my+r.uniform(-h*0.3,h*0.3); tc=r.choice(['#7DF9FF','#FF7BE5','#B6FF6B','#7DF9FF'])
        s+=f'<circle cx="{bx:.0f}" cy="{by:.0f}" r="2" fill="{tc}"/><circle cx="{bx:.0f}" cy="{by:.0f}" r="6" fill="{tc}" opacity=".4" filter="url(#bl3)"/>'
    return s+deco
def house(x,y,c,r='#C2410C',s=1):
    return f'<g transform="translate({x} {y}) scale({s})"><rect x="-9" y="-14" width="18" height="14" rx="2" fill="{c}"/><rect x="2" y="-14" width="7" height="14" fill="#000" opacity=".12"/><path d="M-12 -13 L0 -25 L12 -13 Z" fill="{r}"/><rect x="-3" y="-8" width="5" height="8" rx="1" fill="#5A3A20"/></g>'
def tree(x,y,s=1,c1='#B8F07A',c2='#3E9A3A'):
    return f'<g transform="translate({x} {y}) scale({s})"><rect x="-2" y="-8" width="4" height="9" fill="#7A4A2A"/><circle cx="0" cy="-16" r="11" fill="url(#leaf)"/><circle cx="-3" cy="-20" r="4" fill="#FFFFFF" opacity=".35"/></g>'
def mist(cx,cy,w):
    s=f'<g filter="url(#bl6)" opacity=".55">'
    for dx,dy,r in [(-0.38,0.05,0.22),(-0.15,-0.08,0.28),(0.12,-0.05,0.27),(0.36,0.06,0.22),(0,0.12,0.3)]:
        s+=f'<circle cx="{cx+dx*w}" cy="{cy+dy*w}" r="{r*w}" fill="#A9C8FF"/>'
    s+='</g>'
    s+=f'<circle cx="{cx}" cy="{cy}" r="20" fill="url(#orb)"/><circle cx="{cx}" cy="{cy}" r="30" fill="#FFD66B" opacity=".25" filter="url(#bl6)"/>'
    s+=f'<text x="{cx}" y="{cy+8}" text-anchor="middle" font-family="Baloo 2, sans-serif" font-weight="800" font-size="24" fill="#5A3A00">?</text>'
    return s
def spark(x,y,s=1,o=1):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0 -8 Q1 -1 8 0 Q1 1 0 8 Q-1 1 -8 0 Q-1 -1 0 -8 Z" fill="#FFF3C4" opacity="{o}"/>'
defs='''<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030820"/><stop offset=".4" stop-color="#08214A"/><stop offset=".75" stop-color="#0B4A66"/><stop offset="1" stop-color="#0E6B78"/></linearGradient>
<linearGradient id="cliff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3D5A6E"/><stop offset=".5" stop-color="#22344A"/><stop offset="1" stop-color="#0C1428"/></linearGradient>
<radialGradient id="leaf" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#7DFFE0"/><stop offset=".5" stop-color="#1FB7A0"/><stop offset="1" stop-color="#0B5E63"/></radialGradient>
<radialGradient id="orb" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FFF6CC"/><stop offset=".6" stop-color="#FFD66B"/><stop offset="1" stop-color="#F0A020"/></radialGradient>
<radialGradient id="moon" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#F2FFFF"/><stop offset="1" stop-color="#9FD8F0"/></radialGradient>
<filter id="bl12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="bl6" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="bl3" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>'''
import random
random.seed(4)
stars=''.join(f'<circle cx="{random.randint(0,390)}" cy="{random.randint(60,420)}" r="{random.choice([0.8,1,1.2,1.6])}" fill="#FFFFFF" opacity="{random.choice([.4,.6,.9])}"/>' for _ in range(55))
body=f'<svg xmlns="http://www.w3.org/2000/svg" width="390" height="844" viewBox="0 0 390 844">{defs}<rect width="390" height="844" fill="url(#sky)"/>{stars}'
body+='<circle cx="320" cy="110" r="26" fill="url(#moon)"/><circle cx="320" cy="110" r="44" fill="#BFF6FF" opacity=".2" filter="url(#bl6)"/>'
body+='<ellipse cx="200" cy="200" rx="260" ry="80" fill="#3FD8FF" opacity=".12" filter="url(#bl12)"/><ellipse cx="200" cy="820" rx="300" ry="90" fill="#2FE6C8" opacity=".18" filter="url(#bl12)"/>'
body+=island('g5',200,120,150,'#C6B8FF','#5B48C8', house(185,156,'#FFFFFF','#7B5CFA',1.1)+house(215,154,'#F3EEFF','#5A3FD0',1.3))
body+=island('g4',110,246,130,'#7FE8D0','#1A6E70', '<g transform="translate(118 268)"><rect x="-3" y="-30" width="6" height="30" fill="#F4EDE0"/><path d="M0 -30 L-16 -44 M0 -30 L16 -40 M0 -30 L4 -50 M0 -30 L-6 -12" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/></g>')
body+=island('lib',305,286,118,'#7DFFD8','#15806E', '<g transform="translate(305 300)"><rect x="-6" y="-30" width="12" height="30" rx="3" fill="#8A5A3A"/><circle cx="0" cy="-46" r="28" fill="url(#leaf)"/><circle cx="-18" cy="-34" r="16" fill="url(#leaf)"/><circle cx="18" cy="-34" r="16" fill="url(#leaf)"/><circle cx="-8" cy="-54" r="7" fill="#FFFFFF" opacity=".3"/><circle cx="12" cy="-40" r="5" fill="#FFE08A"/><circle cx="-12" cy="-30" r="4" fill="#FFE08A"/><circle cx="4" cy="-58" r="3.5" fill="#FFE08A"/></g>', glow='#FFD66B')
body+=island('g3',130,392,156,'#6BF0C0','#137A6A', '<path d="M60 418 Q120 404 200 420" stroke="#5BC8FF" stroke-width="7" fill="none" stroke-linecap="round"/>'+house(100,414,'#FFE6C2','#E2563A',1.2)+house(130,408,'#FFFFFF','#2F6FED',1.4)+house(162,416,'#FFD6A8','#E2563A',1.1)+tree(186,414,0.8), glow='#FFC93C')
body+=island('g2',282,476,124,'#8CF5B0','#1A8A5E', tree(262,500,0.9)+tree(300,498,1.1)+'<path d="M256 494 A26 26 0 0 1 308 494" stroke="#FF6B6B" stroke-width="4" fill="none"/><path d="M261 494 A21 21 0 0 1 303 494" stroke="#FFC93C" stroke-width="4" fill="none"/><path d="M266 494 A16 16 0 0 1 298 494" stroke="#4CC3F0" stroke-width="4" fill="none"/>')
body+=island('g1',100,556,124,'#A6F59A','#2E8E4A', tree(80,580,0.8)+'<g transform="translate(112 578)"><rect x="-1.5" y="-18" width="3" height="18" fill="#3E8A2A"/><circle cx="0" cy="-22" r="8" fill="#FFC93C"/><circle cx="0" cy="-22" r="3.5" fill="#8A4B2A"/></g><g transform="translate(128 582)"><rect x="-1.5" y="-14" width="3" height="14" fill="#3E8A2A"/><circle cx="0" cy="-18" r="6" fill="#FFC93C"/><circle cx="0" cy="-18" r="2.5" fill="#8A4B2A"/></g>')
body+=island('math',292,612,140,'#7DF9FF','#1683A8', '<g transform="translate(292 640)"><path d="M-22 0 L-12 -34 L-2 0 Z" fill="#7BE8FF" opacity=".95"/><path d="M-12 -34 L-2 0 L-8 0 Z" fill="#2FB6E0"/><path d="M2 0 L14 -46 L26 0 Z" fill="#C9B8FF"/><path d="M14 -46 L26 0 L18 0 Z" fill="#8E6CF5"/><text x="-12" y="-38" text-anchor="middle" font-family="Baloo 2,sans-serif" font-weight="800" font-size="14" fill="#FFFFFF">+</text><text x="14" y="-50" text-anchor="middle" font-family="Baloo 2,sans-serif" font-weight="800" font-size="14" fill="#FFFFFF">×</text></g>', glow='#3FE0C8')
body+=island('k',140,672,134,'#FFE08A','#D88A2A', house(118,698,'#FFFFFF','#FF7A5C',1.2)+house(148,694,'#FFE08A','#4CC3F0',1.3)+tree(172,700,0.8))
rr=random.Random(9)
for _ in range(26):
    x=rr.randint(5,385); y=rr.randint(120,760); c=rr.choice(['#7DF9FF','#FF7BE5','#B6FF6B'])
    body+=f'<circle cx="{x}" cy="{y}" r="1.6" fill="{c}"/><circle cx="{x}" cy="{y}" r="5" fill="{c}" opacity=".35" filter="url(#bl3)"/>'
body+='</svg>'
open(sys.argv[1],'w').write(body)
