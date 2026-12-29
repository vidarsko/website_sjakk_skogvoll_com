"""Tegner figurene av oss, som bønder på åtte nivåer: 1 er mørbanka og 8 er den fineste. 0 er nøytral.

    python3 verktoy/lag_avatarer.py [mappe] [navn ...]

Skriver <navn>-<nivå>.png og <navn>-hode.png til avatarer/. Alt er tegnet her, uten bilder som forelegg i
repoet. Bare den som har sagt ja, skal ha figurene sine lagt ut. Trenger pip install playwright pillow, og Chrome.
"""
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

K='#2a1522'; HUD='#f3c3a2'; HUDS='#e2a27f'; HÅR='#7a4f30'; HÅRL='#9c6a42'; SKJEGG='#a8714a'; FRAKK='#a08a78'; FRAKKS='#7f6b5c'; PLOM='#4b1f3f'; GUL='#ffcf5a'
def st(w=4,c=K): return f'stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'
def plaster(x,y,r,l=34):
    return f'<g transform="translate({x} {y}) rotate({r})"><rect x="{-l/2}" y="-7" width="{l}" height="14" rx="7" fill="#f6dfb8" {st(2.5)}/><rect x="-6" y="-7" width="12" height="14" fill="#e6c48f"/><circle cx="-2" cy="-2" r="1.2" fill="{K}"/><circle cx="2.5" cy="2.5" r="1.2" fill="{K}"/></g>'
def figur(n,hvem='vidar'):
    o=hvem=='olav'; d=hvem=='daniel'
    HÅR,HÅRL,FRAKK,FRAKKS=('#35231c','#5d4132','#6b5340','#503d2e') if o else ('#7a4f30','#9c6a42','#a08a78','#7f6b5c')
    if d: HÅR,HÅRL,FRAKK,FRAKKS='#5b3d2a','#7d583d','#eeeae8','#cbc3c4'
    SKJEGG='#8a5f42' if d else '#a8714a'
    HUD,HUDS=('#f5c2a6','#e39c80') if d else ('#f1bd99','#dd9a75') if o else ('#f3c3a2','#e2a27f')
    ille,vondt,uvel=n==1,n in(1,2),n in(1,2,3)
    fin,bart,pen,sløyfe=n==8,n>=7,n>=6,n>=5
    # bonden: fot, kropp og krage, kledd i frakken
    kropp=PLOM if pen else FRAKK; skygge='#351429' if pen else FRAKKS
    u=f'<path d="M50 296Q50 276 72 272Q98 246 98 196H142Q142 246 168 272Q190 276 190 296Z" fill="{kropp}" {st()}/><path d="M142 196Q142 246 168 272Q190 276 190 294H158Q150 250 126 198Z" fill="{skygge}"/><path d="M66 274H174" fill="none" {st(3)}/>'
    if vondt: u+=f'<path d="M84 294L92 282L88 274M160 262L148 254L150 244" fill="none" {st(3)}/>'+plaster(112,248,-28,38)
    if pen:
        u+=f'<path d="M106 198L120 246L134 198Z" fill="#fff" {st(3)}/><circle cx="120" cy="226" r="2.6" fill="{K}"/>'
    elif not o and not d: u+=f'<path d="M108 198L120 222L132 198Z" fill="#3a2b33" {st(3)}/>'
    u+=f'<path d="M98 160H142V200H98Z" fill="{HUDS}" {st()}/>'
    krage=f'<path d="M78 180Q120 200 162 180Q172 198 160 208Q138 212 120 218Q102 212 80 208Q68 198 78 180Z" fill="{kropp}" {st()}/>' if not pen else f'<ellipse cx="120" cy="190" rx="40" ry="10" fill="{GUL}" {st()}/>'
    if (o or d) and not pen: krage=f'<path d="M82 186Q120 204 158 186Q168 198 158 206Q120 220 82 206Q72 198 82 186Z" fill="{FRAKK}" {st()}/><path d="M88 196Q120 210 152 196" fill="none" {st(2.5,FRAKKS)}/>'
    u+=krage
    h=''
    # ører og hode
    for x,s in((52,1),(188,-1)): h+=f'<ellipse cx="{x}" cy="118" rx="13" ry="19" fill="{"#e88f7c" if ille and s<0 else HUD}" {st()}/><path d="M{x-4*s} 110Q{x+5*s} 117 {x-1*s} 127" fill="none" {st(2.5,HUDS)}/>'
    hode='M56 104C56 54 84 38 120 38S184 54 184 104C184 150 160 188 120 188S56 150 56 104Z'
    h+=f'<path d="{hode}" fill="{HUD}"/><clipPath id="h{hvem}{n}"><path d="{hode}"/></clipPath><g clip-path="url(#h{hvem}{n})">'
    h+=f'<path d="M150 36C176 90 164 160 110 192H200V36Z" fill="{HUDS}" opacity=".35"/>'
    # kort skjegg med bart
    if o:
        h+=f'<path d="M96 190Q92 172 104 174Q120 180 136 174Q148 172 144 190Z" fill="{HÅR}" opacity="{.9 if bart else .45}"/>'
        if not bart: h+=f'<path d="M96 149Q106 139 118 143L120 145L122 143Q134 139 144 149Q132 146 120 148Q108 146 96 149Z" fill="{HÅR}" opacity=".6"/>'+''.join(f'<path d="M{x} {y}l1 5" {st(1.8,HÅR)} opacity=".4"/>' for x,y in((74,152),(82,162),(90,170),(152,168),(160,160),(167,150)))
    else: h+=f'<path d="M50 112Q66 122 72 142Q82 146 96 141Q120 130 144 141Q158 146 168 142Q174 122 190 112V200H50Z" fill="{SKJEGG}" opacity="{.95 if bart else .55}"/>'
    if not bart and not o:
        h+=''.join(f'<path d="M{x} {y}l1 5" {st(1.8,HÅR)} opacity=".55"/>' for x,y in((70,150),(78,160),(90,172),(104,178),(120,181),(136,178),(150,172),(162,160),(170,150),(86,152),(154,152)))
    h+='</g>'
    h+=f'<path d="{hode}" fill="none" {st()}/>'
    # blåveis under brillene
    if n==3: h+='<path d="M128 118Q148 136 170 116Q166 134 148 135Q132 133 128 118Z" fill="#6b3f86" opacity=".6"/>'
    if vondt: h+='<path d="M124 104Q148 82 172 102Q178 130 150 134Q124 130 124 104Z" fill="#6b3f86" opacity=".75"/><path d="M130 122Q150 136 168 120Q160 132 148 132Z" fill="#b9a13c" opacity=".7"/><circle cx="84" cy="134" r="9" fill="#d9574a" opacity=".45"/>'
    # øyne
    def øye(x): return f'<ellipse cx="{x}" cy="110" rx="9" ry="10" fill="#fff" {st(2.5)}/><circle cx="{x+1}" cy="111" r="5.2" fill="{"#6d5b40" if o else "#6f8560" if d else "#4a6b78"}"/><circle cx="{x+1}" cy="111" r="2.6" fill="{K}"/><circle cx="{x+3}" cy="108" r="1.7" fill="#fff"/>'
    h+=øye(92)
    h+=f'<path d="M137 113Q148 106 159 113M139 119Q148 114 157 119" fill="none" {st(4)}/>' if ille else øye(148)
    if n==2: h+=f'<path d="M136 112Q148 106 160 112V98H136Z" fill="#9a6d9c"/><path d="M136 112Q148 106 160 112" fill="none" {st(3.5)}/>'
    if o and n in(0,3,4,5,6): h+=''.join(f'<path d="M{x-11} 108Q{x} 101 {x+11} 108V97H{x-11}Z" fill="{HUD}"/><path d="M{x-11} 108Q{x} 101 {x+11} 108" fill="none" {st(3)}/>' for x in(92,148))
    elif n in(0,4,5,6): h+=''.join(f'<path d="M{x-12} 121Q{x} 113 {x+12} 121V126H{x-12}Z" fill="{HUD}"/><path d="M{x-10} 119Q{x} 113 {x+10} 119" fill="none" {st(2.5)}/>' for x in(92,148))
    if bart: h+=f'<path d="M81 107Q92 98 103 107L103 98H81Z" fill="{HUD}"/><path d="M81 107Q92 99 103 107" fill="none" {st(3)}/>'
    # bryn
    b={1:'M78 92Q90 88 103 97M134 91Q148 82 164 90',3:'M78 85Q92 80 105 90M135 90Q148 80 162 85',4:'M77 87Q91 79 105 86M135 86Q149 79 163 87',8:'M77 86Q91 80 105 87M134 78Q149 66 164 78'}[1 if vondt else 3 if n==3 else 8 if bart else 4]
    h+=f'<path d="{b}" fill="none" {st(6 if o else 5,HÅR)}/>'
    # nese
    h+=f'<path d="M118 112Q108 132 116 136Q122 139 129 135" fill="{HUD}" {st(3,"#b8704f")}/>'
    if vondt: h+=plaster(119,122,8,36)
    # briller
    br='#c79320' if pen else '#2f3328'
    g=f'<circle cx="90" cy="111" r="23" fill="#fff" fill-opacity=".16" {st(5,br)}/><circle cx="150" cy="111" r="23" fill="#fff" fill-opacity=".16" {st(5,br)}/><path d="M112 106Q120 100 128 106M67 107L54 102M173 107L186 102" fill="none" {st(5,br)}/>'
    if ille: g=f'<g transform="rotate(9 120 111) translate(0 3)">{g}<path d="M74 98L88 108L84 120L98 128M88 108L104 100" fill="none" {st(2.2,"#fff")}/><path d="M74 98L88 108L84 120L98 128M88 108L104 100" fill="none" {st(1.2)}/></g>'
    if n in(2,3): g=f'<g transform="rotate({8 if n==2 else 5} 120 111) translate(0 2)">{g}</g>'
    if d: g=''
    if o: g='' if not fin else f'<circle cx="148" cy="111" r="21" fill="#fff" fill-opacity=".18" {st(5,br)}/><path d="M138 102L146 97" {st(3,"#fff")}/><path d="M168 118Q182 150 166 186" fill="none" {st(2.5,br)}/>'
    h+=g
    # munn
    if vondt: h+=f'<path d="M94 154Q108 146 120 152Q134 158 146 150Q144 166 122 167Q100 168 94 154Z" fill="#5b1f28" {st(3)}/><path d="M102 151.500L110 150V157H103ZM126 154.500L134 154.500V161H126Z{"M112 150L119 151V157H112Z" if n==2 else ""}" fill="#fff"/><path d="M144 149q8 -2 9 5" fill="none" {st(3,"#b33a3a")}/>'
    elif n==3: h+=f'<path d="M98 160Q109 151 120 158T143 155" fill="none" {st(4.5)}/>'
    elif bart: h+=f'<path d="M100 153Q122 162 145 148" fill="none" {st(4)}/><path d="M145 148q4 -1 5 -5" fill="none" {st(3)}/><path d="M120 146Q106 138 88 146Q84 148 80 141Q84 158 104 152Q116 150 120 146Q124 150 136 152Q156 158 160 141Q156 148 152 146Q134 138 120 146Z" fill="{HÅR}" {st(2)}/>'
    elif o: h+=f'<path d="M100 157Q122 166 144 154" fill="none" {st(4.5)}/><path d="M144 154q4 -2 4 -6" fill="none" {st(3)}/><path d="M112 168Q121 171 130 167" fill="none" {st(2.5,"#b8704f")}/>'
    else: h+=f'<path d="M93 150Q120 158 147 150Q142 173 120 173T93 150Z" fill="#5b1f28" {st(3)}/><path d="M97 152.500Q120 159 143 152.500Q141 161 120 163Q99 161 97 152.500Z" fill="#fff"/>'
    # hår: høy panne, kort på sidene, bustete lugg mot høyre
    if bart:
        hår='M53 104C48 70 60 44 92 38Q150 28 178 58Q190 78 187 104Q180 94 178 80Q172 64 150 60Q110 54 78 66Q66 76 63 90Q60 98 53 104Z'; strå='M74 58Q110 40 158 50M68 68Q104 50 150 55'
    elif vondt:
        hår='M53 106L42 94L51 88L36 72L52 70L42 46L64 52L62 26L82 40L92 12L106 36L126 10L132 36L156 18L156 42L182 34L176 56L200 62L186 76L202 92L187 106Q182 90 178 80L166 86L158 66L142 78L130 62L112 76L100 62L86 80L76 70L64 88Q60 98 53 106Z'; strå='M66 60L74 66M96 34L100 50M130 34L126 50M160 46L152 58'
    else:
        hår='M54 108C46 88 48 68 58 56Q56 48 64 42Q68 44 72 42Q78 26 98 22Q97 27 103 26Q122 10 150 18Q145 22 153 25Q174 24 182 42Q178 43 183 50Q196 74 186 108Q181 100 180 88Q178 74 168 66Q158 70 150 62Q136 58 124 52Q104 52 88 60Q72 70 66 86Q62 100 54 108Z'; strå='M80 48Q98 32 124 38M114 44Q134 28 160 38M146 50Q164 46 174 56'
    if o and vondt:
        hår='M50 128L38 112L48 104L30 88L48 82L34 58L58 58L54 32L78 42L90 14L104 34L124 6L132 32L158 16L156 42L186 36L178 60L204 72L190 86L206 106L191 126Q184 100 180 86L164 92L158 70L140 84L128 66L108 84L98 68L82 88L74 78L64 98Q60 116 50 128Z'
    elif o and not bart:
        hår='M50 132C38 108 38 72 54 52C70 28 100 18 126 22Q136 18 150 26C180 34 200 62 192 106Q192 120 188 130Q182 112 180 92Q176 74 162 60Q150 72 124 78Q92 84 74 100Q64 112 62 126Q58 134 50 132Z'; strå='M62 82Q78 52 122 46M78 82Q112 72 142 48M150 38Q176 50 184 80'
    elif o:
        hår='M50 126C42 80 60 44 92 38Q150 28 178 58Q194 84 190 126Q182 108 179 82Q170 62 150 60Q110 54 78 66Q66 78 63 100Q60 116 50 126Z'
    caps=''
    if d:
        # kort hår ved ørene, og capsen over
        hår='M53 116C48 92 50 74 60 60H76Q66 76 64 92Q61 106 53 116ZM187 116C192 92 190 74 180 60H164Q174 76 176 92Q179 106 187 116Z'; strå='M0 0'
        S2,SL='#33333a','#4a4a54'
        caps=f'<path d="M52 82C48 34 78 10 122 10S194 36 188 82Q120 58 52 82Z" fill="{S2}" {st()}/>'
        caps+=''.join(f'<circle cx="{x}" cy="{y}" r="1.5" fill="#6a6a76"/>' for y in range(24,62,8) for x in range(70+(y//8%2)*5,176,10) if ((x-120)/60)**2+((y-74)/56)**2<1)
        caps+=f'<path d="M120 10Q96 32 94 64M122 10Q148 32 148 64" fill="none" {st(2.5,"#1c1c22")}/><ellipse cx="121" cy="10" rx="8" ry="4" fill="{S2}" {st(3)}/>'
        caps+=f'<path d="M36 88C40 58 74 36 120 36S200 58 204 88Q204 96 194 92Q160 70 120 70T46 92Q36 96 36 88Z" fill="{S2}" {st()}/><path d="M48 80Q78 48 120 47T192 80" fill="none" {st(3.5,SL)}/>'
        caps=f'<g transform="translate(0 -7)">{caps}</g>'
        if n==2: caps=f'<g transform="rotate(-9 120 60) translate(-2 -4)">{caps}</g>'
        if n==3: caps=f'<g transform="rotate(6 120 60)">{caps}</g>'
        if ille:
            caps+=f'<path d="M78 20L90 36L84 42L98 54" fill="none" {st(3,HUD)}/>'
            caps=f'<g transform="rotate(-13 120 60) translate(-4 -10)">{caps}</g>'
    h+=f'<path d="{hår}" fill="{HÅR}" {st()}/><path d="{strå}" fill="none" {st(4,HÅRL)}/>'
    if d and not fin: h+=caps if not ille else ''
    if ille:
        h+=f'<path d="M58 78Q120 44 180 60L183 74Q122 60 58 93Z" fill="#fbf4ea" {st(3)}/><path d="M92 66L98 79M126 58L128 71M154 57L152 70" {st(2,"#c9b9a8")}/>'
        h+=caps
        h+=''.join(f'<path transform="translate({x} {y}) scale({s})" d="M0 -10L3 -3L10 -3L4.500 2L6.500 9L0 5L-6.500 9L-4.500 2L-10 -3L-3 -3Z" fill="{GUL}" {st(2.5)}/>' for x,y,s in((26,34,1.1),(214,26,1.3),(224,80,.8)))
    if n in(2,3,4): h+=plaster(168,136,-52,28)
    if n==2: h+=plaster(80,143,24,26)
    if fin:
        hatt=f'<path d="M78 44L72 -26Q120 -38 168 -26L162 44Z" fill="{PLOM}" {st()}/><path d="M146 -31Q158 -29 168 -26L162 44H146Z" fill="#351429"/><path d="M76 22Q120 32 164 22L162 44Q120 54 78 44Z" fill="{GUL}" {st(3)}/><path d="M44 46Q40 36 56 40Q120 56 184 40Q200 36 196 46Q180 62 120 62T44 46Z" fill="{PLOM}" {st()}/>'
        h+=caps+f'<g transform="translate(121 3) scale(.62) rotate(-5) translate(-120 -54)">{hatt}</g>' if d else hatt
    s=f'<path d="M120 200L92 186Q86 200 92 214ZM120 200L148 186Q154 200 148 214Z" fill="{GUL}" {st()}/><rect x="112" y="192" width="16" height="16" rx="5" fill="#e0a92e" {st(3)}/>'
    ut=u+f'<g transform="rotate({ {1:-7,2:-4,3:3}.get(n,0)} 120 186)">{h}</g>'
    if sløyfe: ut+=f'<g transform="translate(0 {6 if pen else 8})">{s}</g>'
    if vondt: ut=f'<g transform="rotate({6 if ille else 3} 120 296)">{ut}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -58 280 372"><defs><filter id="kant{hvem}{n}" x="-10%" y="-10%" width="120%" height="120%"><feMorphology in="SourceAlpha" operator="dilate" radius="4"/><feComposite in2="SourceAlpha" operator="out" result="k"/><feFlood flood-color="#fff"/><feComposite in2="k" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#kant{hvem}{n})">{ut}</g></svg>'


def hode(svg):
    """Bare hodet, til enden av linja i ratinggrafen."""
    return svg.replace('viewBox="-20 -58 280 372"', 'viewBox="22 -6 196 210"')


def main():
    mappe = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / 'avatarer'
    mappe.mkdir(exist_ok=True)
    with sync_playwright() as p:
        side = p.chromium.launch(channel='chrome').new_page(viewport={'width': 280, 'height': 372})
        def lagre(svg, navn, b, h):
            side.set_viewport_size({'width': b, 'height': h})
            side.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{b}px}}</style>{svg}')
            bilde = Image.open(io.BytesIO(side.screenshot(omit_background=True))).convert('RGBA')
            bilde.quantize(256, method=Image.Quantize.FASTOCTREE).save(mappe / navn, optimize=True)
        for navn in sys.argv[2:] or ['vidar', 'daniel', 'olav']:
            for n in range(9):
                lagre(figur(n, navn), f'{navn}-{n}.png', 280, 372)
            lagre(hode(figur(0, navn)), f'{navn}-hode.png', 112, 120)


if __name__ == '__main__':
    main()
