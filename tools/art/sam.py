# Lucky (mã nội bộ vẫn là "sam") - rồng con dạng mèo, theo tranh con trai anh Phúc vẽ (13/12/2026). Chạy: python3 tools/art/sam.py public/img/sam.svg
import sys
P='sm'
def defs():
    return f'''<defs>
<radialGradient id="{P}G" cx="38%" cy="28%" r="78%"><stop offset="0" stop-color="#EFFFB8"/><stop offset=".45" stop-color="#A8DB4A"/><stop offset=".88" stop-color="#5E9A22"/><stop offset="1" stop-color="#447A16"/></radialGradient>
<radialGradient id="{P}G2" cx="35%" cy="25%" r="85%"><stop offset="0" stop-color="#D6F57E"/><stop offset=".6" stop-color="#86C232"/><stop offset="1" stop-color="#4C8418"/></radialGradient>
<linearGradient id="{P}Gt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C4EC62"/><stop offset=".6" stop-color="#7DB82C"/><stop offset="1" stop-color="#4A7F17"/></linearGradient>
<radialGradient id="{P}Ear" cx="50%" cy="70%" r="80%"><stop offset="0" stop-color="#FFD0EC"/><stop offset=".55" stop-color="#F28CC4"/><stop offset="1" stop-color="#C2549A"/></radialGradient>
<radialGradient id="{P}Bel" cx="45%" cy="25%" r="80%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#EEF2F6"/><stop offset="1" stop-color="#C9D0DE"/></radialGradient>
<radialGradient id="{P}E" cx="42%" cy="62%" r="70%"><stop offset="0" stop-color="#D9A8FF"/><stop offset=".45" stop-color="#9A55E0"/><stop offset=".8" stop-color="#4A2380"/><stop offset="1" stop-color="#1E0E3A"/></radialGradient>
<radialGradient id="{P}N" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#FFB0B8"/><stop offset="1" stop-color="#D2566A"/></radialGradient>
<radialGradient id="{P}H" cx="40%" cy="25%" r="80%"><stop offset="0" stop-color="#FFF2FA"/><stop offset="1" stop-color="#E7A9CF"/></radialGradient>
<linearGradient id="{P}K" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE48A"/><stop offset="1" stop-color="#E09A1E"/></linearGradient>
<filter id="{P}B" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="{P}B2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
</defs>'''

def ear(side):
    # side=-1 left, 1 right; mirrored around x=200
    def X(x): return 200+side*(x-200)
    o=[]
    # outer green ear/fin (wing-like, spiky lower edge)
    pts=[(150,112),(118,20),(64,60),(52,120),(70,132),(56,150),(80,160),(66,178),(96,182),(86,204),(132,196)]
    d='M'+' L'.join(f'{X(x)} {y}' for x,y in pts)
    o.append(f'<path d="{d} Z" fill="url(#{P}Gt)" stroke="#3F6E14" stroke-width="2.5" stroke-linejoin="round"/>')
    # pink inner membrane
    pin=[(146,112),(118,30),(74,70),(68,116),(100,124),(136,150)]
    d='M'+' L'.join(f'{X(x)} {y}' for x,y in pin)
    o.append(f'<path d="M{X(146)} 112 L{X(118)} 30 Q{X(84)} 52 {X(74)} 70 Q{X(64)} 96 {X(68)} 116 L{X(136)} 150 Z" fill="url(#{P}Ear)"/>')
    # ridges (stripes) on membrane
    for a,b in [((110,46),(132,64)),((92,62),(138,86)),((80,82),(140,108)),((72,104),(140,130))]:
        o.append(f'<path d="M{X(a[0])} {a[1]} Q{X((a[0]+b[0])/2)} {(a[1]+b[1])/2-8} {X(b[0])} {b[1]}" stroke="#A83E82" stroke-width="3" fill="none" stroke-linecap="round" opacity=".75"/>')
    # gloss
    o.append(f'<path d="M{X(116)} 40 Q{X(96)} 58 {X(86)} 80" stroke="#FFE6F5" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>')
    return '\n'.join(o)

def build(mood='happy'):
    s=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">', defs()]
    s.append(f'<ellipse cx="200" cy="374" rx="112" ry="15" fill="#1F2A44" opacity=".28" filter="url(#{P}B)"/>')
    # tail: curls from body back-left up to tip
    s.append(f'<path d="M150 344 Q70 352 50 290 Q36 236 70 196 Q78 190 82 198 Q58 240 72 284 Q90 324 160 318 Z" fill="url(#{P}Gt)" stroke="#3F6E14" stroke-width="2.5" stroke-linejoin="round"/>')
    s.append(f'<path d="M150 342 Q74 348 54 290" stroke="#9C8CC8" stroke-width="7" fill="none" stroke-linecap="round" opacity=".6"/>')
    # tail spikes (yellow-orange)
    import math
    spikes=[(78,206,-.3),(66,232,-.15),(64,258,0),(70,284,.3),(84,306,.65),(104,320,1.0),(126,326,1.3)]
    for x,y,a in spikes:
        # spike pointing inward/up from tail inner edge
        dx,dy=math.cos(a)*14, -math.sin(a)*0-14
        nx,ny=math.cos(a),math.sin(a)
        tx,ty=x+ 14*nx*0.9+6, y-12+14*ny*0.2
        s.append(f'<path d="M{x-5} {y+3} L{x+10} {y-8} L{x+6} {y+8} Z" fill="url(#{P}K)" stroke="#B9731A" stroke-width="1.2" stroke-linejoin="round"/>')
    # body
    s.append(f'<path d="M134 236 Q120 300 128 346 Q200 368 272 346 Q280 300 266 236 Q200 214 134 236 Z" fill="url(#{P}G)" stroke="#3F6E14" stroke-width="2.5"/>')
    # belly with heart chevrons
    s.append(f'<path d="M168 232 Q160 290 176 350 Q200 358 224 350 Q240 290 232 232 Q200 222 168 232 Z" fill="url(#{P}Bel)"/>')
    for y in (250,272,294,316):
        s.append(f'<path d="M176 {y} Q188 {y-8} 200 {y+6} Q212 {y-8} 224 {y}" stroke="#E07ABA" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".8"/>')
    # front legs (tall, as in drawing)
    for side in (-1,1):
        X=lambda x: 200+side*(x-200)
        s.append(f'<path d="M{X(138)} 250 Q{X(124)} 300 {X(140)} 350 L{X(178)} 352 Q{X(184)} 300 {X(168)} 246 Z" fill="url(#{P}G2)" stroke="#3F6E14" stroke-width="2.5" stroke-linejoin="round"/>')
        # paw
        s.append(f'<ellipse cx="{X(150)}" cy="352" rx="30" ry="15" fill="url(#{P}G2)" stroke="#3F6E14" stroke-width="2.5"/>')
        for k in range(4):
            cx=X(128+k*13)
            s.append(f'<path d="M{cx-4} 360 L{cx} 374 L{cx+4} 360 Z" fill="url(#{P}K)" stroke="#B9731A" stroke-width="1"/>')
    # ears behind head
    s.append(ear(-1)); s.append(ear(1))
    # head-top horns (small pale pink spikes)
    for x,y,h in [(150,74,22),(182,56,22),(218,56,22),(250,74,22)]:
        s.append(f'<path d="M{x-10} {y+12} L{x} {y-h+12} L{x+10} {y+12} Z" fill="url(#{P}H)" stroke="#B9739E" stroke-width="2" stroke-linejoin="round"/>')
    # cheek fins
    for side in (-1,1):
        X=lambda x: 200+side*(x-200)
        s.append(f'<path d="M{X(120)} 168 L{X(78)} 200 L{X(116)} 204 L{X(96)} 226 L{X(140)} 214 Z" fill="url(#{P}Gt)" stroke="#3F6E14" stroke-width="2.5" stroke-linejoin="round"/>')
    # head
    s.append(f'<ellipse cx="200" cy="152" rx="90" ry="88" fill="url(#{P}G)" stroke="#3F6E14" stroke-width="2.5"/>')
    s.append(f'<ellipse cx="172" cy="96" rx="34" ry="18" fill="#FFFFFF" opacity=".25" filter="url(#{P}B2)"/>')
    # forehead triangle marks
    for x,y,r in [(176,106,7),(224,106,7),(200,124,9)]:
        s.append(f'<path d="M{x-r} {y+r*.7} L{x} {y-r} L{x+r} {y+r*.7} Z" fill="url(#{P}H)" stroke="#6B4A5E" stroke-width="1.6" stroke-linejoin="round"/>')
    # eyes
    for cx in (160,240):
        s.append(f'<ellipse cx="{cx}" cy="170" rx="30" ry="33" fill="#1A0F2E"/>')
        s.append(f'<ellipse cx="{cx}" cy="172" rx="27" ry="30" fill="url(#{P}E)"/>')
        s.append(f'<circle cx="{cx-9}" cy="157" r="9" fill="#FFFFFF"/>')
        s.append(f'<circle cx="{cx+10}" cy="186" r="4" fill="#FFFFFF" opacity=".85"/>')
        s.append(f'<path d="M{cx-18} 188 Q{cx} 202 {cx+18} 188" stroke="#F3D9FF" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>')
    # blush
    for cx in (128,272):
        s.append(f'<ellipse cx="{cx}" cy="204" rx="14" ry="8" fill="#FF8CB8" opacity=".55" filter="url(#{P}B2)"/>')
    # nose + mouth (cat)
    s.append(f'<path d="M191 196 Q200 192 209 196 Q207 205 200 208 Q193 205 191 196 Z" fill="url(#{P}N)" stroke="#8A3040" stroke-width="1.5"/>')
    s.append(f'<ellipse cx="197" cy="197" rx="3.5" ry="2" fill="#FFFFFF" opacity=".7"/>')
    if mood=='happy':
        s.append(f'<path d="M200 208 V214 M178 213 Q189 228 200 214 Q211 228 222 213" stroke="#2E4A12" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    # whiskers
    for side in (-1,1):
        X=lambda x: 200+side*(x-200)
        for y1,y2 in [(210,204),(216,218),(222,232)]:
            s.append(f'<path d="M{X(156)} {y1} L{X(108)} {y2}" stroke="#2E3A20" stroke-width="2" stroke-linecap="round" opacity=".8"/>')
    s.append('</svg>')
    return '\n'.join(s)
open(sys.argv[1],'w').write(build())
