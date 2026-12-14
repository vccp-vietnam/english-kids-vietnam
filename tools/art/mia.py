# Thầy Mía (trước là Anh Mía) - gia sư AI của VietKids English (cậu bé tóc dựng, vest xanh than, cầm micro).
# Vẽ kiểu chibi (14/12/2026); chỉ dùng hình vẽ, không dùng ảnh thật trong app.
# Chạy: python3 tools/art/mia.py <ra.svg> [mic|book|wave] [face]
import sys, math
P='mi'
def defs():
    return f'''<defs>
<radialGradient id="{P}Sk" cx="42%" cy="34%" r="75%"><stop offset="0" stop-color="#FFF1E4"/><stop offset=".55" stop-color="#FFD2B0"/><stop offset=".9" stop-color="#EBA67C"/><stop offset="1" stop-color="#D48A60"/></radialGradient>
<radialGradient id="{P}Sk2" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#FFE7D4"/><stop offset="1" stop-color="#E8A47A"/></radialGradient>
<linearGradient id="{P}Hr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A4D78"/><stop offset=".5" stop-color="#25243F"/><stop offset="1" stop-color="#14131F"/></linearGradient>
<radialGradient id="{P}Bz" cx="40%" cy="20%" r="90%"><stop offset="0" stop-color="#4F6BC4"/><stop offset=".5" stop-color="#2A3C80"/><stop offset="1" stop-color="#141E4A"/></radialGradient>
<linearGradient id="{P}Lp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5A78D0"/><stop offset="1" stop-color="#22336E"/></linearGradient>
<linearGradient id="{P}Tie" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B4E9E"/><stop offset="1" stop-color="#18224E"/></linearGradient>
<linearGradient id="{P}Jn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3D6FCB"/><stop offset=".5" stop-color="#6E9BEA"/><stop offset="1" stop-color="#2E57A8"/></linearGradient>
<radialGradient id="{P}Sh" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#D9DEE8"/><stop offset="1" stop-color="#9AA3B6"/></radialGradient>
<radialGradient id="{P}Ey" cx="45%" cy="65%" r="70%"><stop offset="0" stop-color="#C98A52"/><stop offset=".45" stop-color="#7A4320"/><stop offset=".85" stop-color="#3A1C0C"/><stop offset="1" stop-color="#1C0D06"/></radialGradient>
<radialGradient id="{P}Mc" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#C9CED8"/><stop offset="1" stop-color="#6E7586"/></radialGradient>
<linearGradient id="{P}Mh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8E95A6"/><stop offset=".45" stop-color="#F2F4F8"/><stop offset="1" stop-color="#7A8194"/></linearGradient>
<linearGradient id="{P}Bk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE48A"/><stop offset="1" stop-color="#F2A93B"/></linearGradient>
<filter id="{P}B" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="{P}B2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
</defs>'''

HX,HY,RX,RY=200,140,90,86   # head

def hair():
    o=[]
    pts=[]
    a0,a1=200,340
    n=17
    for i in range(n+1):
        a=math.radians(a0+(a1-a0)*i/n)
        top=1-abs((a0+(a1-a0)*i/n)-270)/80    # 1 at top, 0 at sides
        r=(1.02 if i%2==0 else 1.08+0.3*top) - (0.04*(1-top) if i%2 else 0)
        # spikes lean outward from centre
        lean=(i-n/2)*1.2 if i%2 else 0
        pts.append((HX+RX*r*math.cos(a)+lean, HY+RY*r*math.sin(a)))
    d=f'M{HX-RX*0.97:.1f} {HY-4}'
    for x,y in pts: d+=f' L{x:.1f} {y:.1f}'
    d+=f' L{HX+RX*0.97:.1f} {HY-4}'
    # sideburn right, then fringe zigzag (spiked-up front) back to left
    d+=f' Q{HX+RX*0.86:.1f} {HY-30} {HX+62} {HY-38}'
    fr=[(HX+44,HY-52),(HX+30,HY-44),(HX+14,HY-58),(HX,HY-48),(HX-16,HY-60),(HX-30,HY-46),(HX-46,HY-54),(HX-62,HY-38)]
    for x,y in fr: d+=f' L{x} {y}'
    d+=f' Q{HX-RX*0.86:.1f} {HY-30} {HX-RX*0.97:.1f} {HY-4} Z'
    o.append(f'<path d="{d}" fill="url(#{P}Hr)" stroke="#0E0D18" stroke-width="2.5" stroke-linejoin="round"/>')
    # sheen
    for x1,y1,x2,y2 in [(150,76,176,58),(186,62,204,44),(222,60,244,48),(254,82,272,70)]:
        o.append(f'<path d="M{x1} {y1} L{x2} {y2}" stroke="#8FA6FF" stroke-width="5" stroke-linecap="round" opacity=".55"/>')
    o.append(f'<ellipse cx="190" cy="72" rx="40" ry="10" fill="#9DB3FF" opacity=".22" filter="url(#{P}B2)"/>')
    return '\n'.join(o)

def face(big):
    o=[]
    s=1.18 if big else 1.0
    for cx in (HX-38,HX+38):
        ey=HY+16
        o.append(f'<ellipse cx="{cx}" cy="{ey}" rx="{17*s}" ry="{21*s}" fill="#1C0D06"/>')
        o.append(f'<ellipse cx="{cx}" cy="{ey+1.5}" rx="{15*s}" ry="{19*s}" fill="url(#{P}Ey)"/>')
        o.append(f'<circle cx="{cx-5*s}" cy="{ey-7*s}" r="{6.5*s}" fill="#FFF"/>')
        o.append(f'<circle cx="{cx+6*s}" cy="{ey+8*s}" r="{3*s}" fill="#FFF" opacity=".85"/>')
        if big:
            o.append(f'<path d="M{cx+6} {ey-14} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFF" opacity=".9"/>')
        # brows (confident, slightly arched)
        o.append(f'<path d="M{cx-14} {ey-31*s} Q{cx} {ey-39*s} {cx+14} {ey-31*s}" stroke="#2A1A12" stroke-width="4.5" fill="none" stroke-linecap="round"/>')
    for cx in (HX-62,HX+62):
        o.append(f'<ellipse cx="{cx}" cy="{HY+44}" rx="15" ry="9" fill="#FF8A9A" opacity=".55" filter="url(#{P}B2)"/>')
    o.append(f'<path d="M{HX-4} {HY+38} Q{HX} {HY+42} {HX+4} {HY+38}" stroke="#C47552" stroke-width="2.5" fill="none" stroke-linecap="round"/>')
    # open happy mouth
    o.append(f'<path d="M{HX-15} {HY+50} Q{HX} {HY+53} {HX+15} {HY+50} Q{HX+12} {HY+70} {HX} {HY+70} Q{HX-12} {HY+70} {HX-15} {HY+50} Z" fill="#7A2430" stroke="#4A1018" stroke-width="2" stroke-linejoin="round"/>')
    o.append(f'<path d="M{HX-9} {HY+65} Q{HX} {HY+58} {HX+9} {HY+65} Q{HX} {HY+71} {HX-9} {HY+65} Z" fill="#FF8C9E"/>')
    o.append(f'<path d="M{HX-12} {HY+51.5} Q{HX} {HY+54} {HX+12} {HY+51.5} L{HX+11} {HY+55} Q{HX} {HY+57} {HX-11} {HY+55} Z" fill="#FFF"/>')
    return '\n'.join(o)

def head(big=False):
    o=[]
    for cx in (HX-RX+4,HX+RX-4):
        o.append(f'<ellipse cx="{cx}" cy="{HY+18}" rx="15" ry="20" fill="url(#{P}Sk2)" stroke="#B86E48" stroke-width="2"/>')
        o.append(f'<ellipse cx="{cx}" cy="{HY+18}" rx="7" ry="11" fill="#E8A07A" opacity=".7"/>')
    o.append(f'<ellipse cx="{HX}" cy="{HY}" rx="{RX}" ry="{RY}" fill="url(#{P}Sk)" stroke="#B86E48" stroke-width="2.5"/>')
    o.append(hair())
    o.append(face(big))
    return '\n'.join(o)

def wave_hand(x,y):
    o=''
    for dx,dy,a in [(-13,-12,-25),(-5,-17,-8),(4,-18,8),(12,-14,25)]:
        o+=f'<ellipse cx="{x+dx}" cy="{y+dy}" rx="5" ry="9" transform="rotate({a} {x+dx} {y+dy})" fill="url(#{P}Sk2)" stroke="#B86E48" stroke-width="2"/>'
    o+=f'<ellipse cx="{x+15}" cy="{y+4}" rx="5" ry="8" transform="rotate(50 {x+15} {y+4})" fill="url(#{P}Sk2)" stroke="#B86E48" stroke-width="2"/>'
    o+=f'<circle cx="{x}" cy="{y}" r="15" fill="url(#{P}Sk2)" stroke="#B86E48" stroke-width="2.2"/>'
    return o

def arm(path,hand):
    hx,hy=hand
    return (f'<path d="{path}" stroke="#0E1530" stroke-width="36" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="{path}" stroke="url(#{P}Bz)" stroke-width="31" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<circle cx="{hx}" cy="{hy}" r="15" fill="url(#{P}Sk2)" stroke="#B86E48" stroke-width="2.2"/>')

def body():
    o=[]
    # legs (jeans)
    for side in (-1,1):
        X=lambda x: 200+side*(x-200)
        o.append(f'<path d="M{X(152)} 312 L{X(197)} 312 L{X(195)} 360 Q{X(174)} 364 {X(156)} 360 Z" fill="url(#{P}Jn)" stroke="#1E3C7A" stroke-width="2.2" stroke-linejoin="round"/>')
        o.append(f'<path d="M{X(156)} 352 Q{X(175)} 356 {X(195)} 352" stroke="#A9C6FF" stroke-width="2.5" fill="none" stroke-dasharray="4 3"/>')
        # sneakers
        o.append(f'<path d="M{X(146)} 372 Q{X(146)} 352 {X(172)} 352 Q{X(200)} 352 {X(202)} 372 Z" fill="url(#{P}Sh)" stroke="#5B6377" stroke-width="2.2"/>')
        o.append(f'<rect x="{min(X(144),X(204))}" y="369" width="60" height="9" rx="4.5" fill="#FFF" stroke="#5B6377" stroke-width="2"/>')
        for k in range(3):
            o.append(f'<path d="M{X(164+k*7)} 357 l{6*side} 5" stroke="#3B4256" stroke-width="2" stroke-linecap="round"/>')
    # blazer
    o.append(f'<path d="M142 234 Q200 220 258 234 Q276 244 274 268 L270 322 Q200 334 130 322 L126 268 Q124 244 142 234 Z" fill="url(#{P}Bz)" stroke="#0E1530" stroke-width="2.5" stroke-linejoin="round"/>')
    o.append(f'<path d="M200 284 L200 326" stroke="#0E1530" stroke-width="2"/>')
    # shirt V
    o.append(f'<path d="M176 226 L224 226 L200 290 Z" fill="#FFFFFF" stroke="#9AA3B6" stroke-width="1.5"/>')
    # tie
    o.append(f'<path d="M193 236 L207 236 L205 247 L195 247 Z" fill="url(#{P}Tie)" stroke="#0E1530" stroke-width="1.5"/>')
    o.append(f'<path d="M195 246 L205 246 L211 282 L200 294 L189 282 Z" fill="url(#{P}Tie)" stroke="#0E1530" stroke-width="1.5" stroke-linejoin="round"/>')
    o.append(f'<path d="M193 262 L208 256 M191 274 L210 266" stroke="#7DF9FF" stroke-width="2" opacity=".55"/>')
    # collar
    o.append(f'<path d="M180 226 L200 237 L190 244 Z M220 226 L200 237 L210 244 Z" fill="#FFF" stroke="#9AA3B6" stroke-width="1.5" stroke-linejoin="round"/>')
    # lapels
    for side in (-1,1):
        X=lambda x: 200+side*(x-200)
        o.append(f'<path d="M{X(176)} 226 L{X(200)} 292 L{X(186)} 296 L{X(160)} 252 L{X(170)} 244 L{X(162)} 236 Z" fill="url(#{P}Lp)" stroke="#0E1530" stroke-width="2" stroke-linejoin="round"/>')
    o.append(f'<circle cx="200" cy="306" r="4" fill="#0E1530"/><circle cx="199" cy="305" r="1.5" fill="#6E86D8"/>')
    o.append(f'<path d="M232 276 L256 272" stroke="#0E1530" stroke-width="2.2" stroke-linecap="round"/>')
    return '\n'.join(o)

def mic(hx,hy,tx,ty):
    return (f'<path d="M{hx} {hy+4} L{tx} {ty}" stroke="#4A5164" stroke-width="13" stroke-linecap="round"/>'
            f'<path d="M{hx} {hy+4} L{tx} {ty}" stroke="url(#{P}Mh)" stroke-width="10" stroke-linecap="round"/>'
            f'<circle cx="{tx}" cy="{ty}" r="7" fill="#3FC8FF" stroke="#1A6E9E" stroke-width="1.5"/>'
            f'<circle cx="{tx}" cy="{ty-14}" r="17" fill="url(#{P}Mc)" stroke="#4A5164" stroke-width="2.2"/>'
            f'<path d="M{tx-14} {ty-14} H{tx+14} M{tx} {ty-28} V{ty} M{tx-10} {ty-24} L{tx+10} {ty-4} M{tx+10} {ty-24} L{tx-10} {ty-4}" stroke="#7A8194" stroke-width="1.3" opacity=".7"/>'
            f'<circle cx="{tx-6}" cy="{ty-21}" r="4" fill="#FFF" opacity=".9"/>')

def book(x,y):
    return (f'<g transform="rotate(-8 {x} {y})"><path d="M{x-46} {y-30} Q{x-22} {y-38} {x} {y-28} Q{x+22} {y-38} {x+46} {y-30} L{x+46} {y+22} Q{x+22} {y+14} {x} {y+24} Q{x-22} {y+14} {x-46} {y+22} Z" fill="url(#{P}Bk)" stroke="#9A5A12" stroke-width="2.2" stroke-linejoin="round"/>'
            f'<path d="M{x-40} {y-26} Q{x-20} {y-32} {x-3} {y-24} L{x-3} {y+18} Q{x-20} {y+10} {x-40} {y+16} Z M{x+40} {y-26} Q{x+20} {y-32} {x+3} {y-24} L{x+3} {y+18} Q{x+20} {y+10} {x+40} {y+16} Z" fill="#FFFDF5"/>'
            f'<text x="{x-21}" y="{y+2}" font-family="Baloo 2, Arial Rounded MT Bold, sans-serif" font-weight="800" font-size="20" fill="#E0457B" text-anchor="middle">AB</text>'
            f'<text x="{x+21}" y="{y+2}" font-family="Baloo 2, Arial Rounded MT Bold, sans-serif" font-weight="800" font-size="20" fill="#2E8BD8" text-anchor="middle">C</text></g>')

def build(pose='mic', big=False):
    s=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">', defs()]
    s.append(f'<ellipse cx="200" cy="200" rx="150" ry="170" fill="#7DF9FF" opacity=".16" filter="url(#{P}B)"/>')
    s.append(f'<ellipse cx="200" cy="380" rx="100" ry="12" fill="#1F2A44" opacity=".3" filter="url(#{P}B)"/>')
    s.append(body())
    after=[]
    if pose=='mic':
        s.append(arm('M134 248 Q100 262 96 230',(96,222)).rsplit('<circle',1)[0]+wave_hand(94,214))
        after.append(arm('M266 248 Q298 286 262 278',(258,276)))
        after.append(mic(258,276,252,234))
    elif pose=='book':
        s.append(arm('M134 248 Q112 280 150 300',(156,300)))
        after.append(arm('M266 248 Q298 236 292 200',(292,194)))
        after.append(f'<ellipse cx="292" cy="172" rx="5.5" ry="13" fill="url(#{P}Sk2)" stroke="#B86E48" stroke-width="2"/><circle cx="292" cy="194" r="15" fill="url(#{P}Sk2)" stroke="#B86E48" stroke-width="2.2"/>')
        after.append(book(178,300))
    s.append(head(big))
    s+=after
    s.append('</svg>')
    return '\n'.join(s)

if __name__=='__main__':
    pose=sys.argv[2] if len(sys.argv)>2 else 'mic'
    big='big' in sys.argv[3:]
    out=build(pose,big)
    if 'face' in sys.argv[3:]:
        out=out.replace('viewBox="0 0 400 400"','viewBox="80 16 240 240"',1)
    open(sys.argv[1],'w').write(out)
