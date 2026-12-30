"""Legg inn sluttspill fra JSON-manifester. Krever python-chess.

Hver oppføring har slug, title, label, kind (v/r), white, black og difficulty.
white og black oppgir brikkene med små bokstaver og konge først, som krp og kr.
Guiden må finnes i sluttspill/ før den registreres. Bruk --par FIL ... for å
sette de to første brettene sammen uten å legge til lenker i katalogen.
"""
import argparse
from collections import Counter
from html import escape, unescape
import json
from pathlib import Path
import re
from textwrap import indent

import chess


ROT = Path(__file__).resolve().parent.parent
FIGUR = re.compile(r'<figure\b[^>]*>.*?</figure>', re.S)
GRUPPE = re.compile(r'<li>\s*<details\b.*?</details>\s*</li>', re.S)
DEL = re.compile(r'<section>.*?</section>', re.S)
BRIKKER = 'kqrbnp'
NAVN = {
    'k': ('konge', 'konger'), 'q': ('dronning', 'dronninger'), 'r': ('tårn', 'tårn'),
    'b': ('løper', 'løpere'), 'n': ('springer', 'springere'), 'p': ('bonde', 'bønder'),
}


def attributt(tekst, navn, standard=''):
    treff = re.search(rf'\b{navn}="([^"]*)"', tekst)
    return unescape(treff[1]) if treff else standard


def brett(figur):
    posisjon = chess.Board(attributt(figur, 'data-fen'))
    if not posisjon.is_valid():
        raise ValueError(f'Ugyldig stilling: {posisjon.fen()}')
    return posisjon


def frem(b, trekk):
    b = b.copy()
    for san in trekk.split():
        b.push_san(san)
    return b


def målfigur(posisjon, side, tekst, tegn=''):
    merker = f' data-tegn="{escape(tegn, quote=True)}"' if tegn else ''
    return (
        f'<figure data-side="{side}" data-fen="{posisjon.fen()}"{merker}>\n'
        f'  <figcaption>{escape(tekst)}</figcaption>\n</figure>'
    )


def del_med_tekst(tittel, figur):
    """Teksten står over brettet, ikke i en figcaption."""
    tekst = re.search(r'<figcaption>(.*?)</figcaption>', figur, re.S)[1].strip()
    figur = re.sub(r'\s*<figcaption>.*?</figcaption>\s*', '', figur, flags=re.S)
    return f'  <section>\n    <h2>{tittel}</h2>\n    <p>{tekst}</p>\n{indent(figur, "    ")}\n  </section>\n'


def sett_sammen_par(fil):
    tekst = fil.read_text(encoding='utf-8')
    if 'class="sluttspill-par"' in tekst:
        return
    alle = list(FIGUR.finditer(tekst))
    mål = alle[0]
    eksempel = next(f for f in alle[1:] if attributt(f[0], 'data-trekk'))
    start = brett(eksempel[0])
    side = attributt(eksempel[0], 'data-side', 'w')
    farge = 'Hvit' if start.turn else 'Svart'
    merknad = ' Du spiller hvit.' if side == 'w' else ' Du spiller svart.'
    start_html = målfigur(start, side, f'{farge} trekker.{merknad}')
    mål_html = mål[0]
    if attributt(mål_html, 'data-trekk'):
        slutt = frem(brett(mål_html), attributt(mål_html, 'data-trekk'))
        beskrivelser = {
            'randbonde-remis': 'Svart har nådd forvandlingshjørnet. Etter a7 er det patt.',
            'tarn-matt': 'Tårnet gir matt langs kanten. Kongen dekker fluktrutene på raden innenfor.',
        }
        beskrivelse = beskrivelser.get(fil.stem)
        if beskrivelse:
            mål_html = målfigur(slutt, side, beskrivelse, attributt(mål_html, 'data-tegn'))
    if brett(mål_html).board_fen() == start.board_fen():
        detaljer = {
            'kvadratregelen': (-1, 'Kongen har rukket c7 og kan ta brikken på b8.', 'Gc7b8'),
            'philidor': (None, 'Tårnet gir sjakk bakfra etter at bonden har gått til sjette rad.', 'Ge1e6'),
            'bonde-mot-tarn-remis': (None, 'Etter slagene står bare kongene igjen. Det er remis.', ''),
            'sammenhengende-bonder': (None, 'Kongen har kommet nærmere mens bonden på e4 fortsatt dekker d5.', 'Ge4d5,Gc3d4'),
        }
        avkorting, måltekst, tegn = detaljer.get(
            fil.stem, (None, 'Dette er stillingen eksemplet skal føre fram til.', attributt(eksempel[0], 'data-tegn'))
        )
        linje = attributt(eksempel[0], 'data-trekk').split()[:avkorting]
        mål_html = målfigur(frem(start, ' '.join(linje)), side, måltekst, tegn)
    par = (
        '<div class="sluttspill-par">\n'
        + del_med_tekst('Utgangspunkt', start_html)
        + del_med_tekst('Mål', mål_html) +
        '</div>'
    )
    fil.write_text(tekst[:mål.start()] + par + tekst[mål.end():], encoding='utf-8', newline='')


def materiale(brikker):
    return ''.join(sorted(brikker.lower(), key=BRIKKER.index))


def norsk_materiale(brikker):
    navn = []
    for symbol, antall in Counter(brikker).items():
        entall, flertall = NAVN[symbol]
        mengde = {2: 'to', 3: 'tre'}.get(antall, antall)
        navn.append(entall if antall == 1 else f'{mengde} {flertall}')
    return ' og '.join(navn) if len(navn) < 3 else ', '.join(navn[:-1]) + ' og ' + navn[-1]


def bokstav(nummer):
    kode = ''
    while nummer:
        nummer, rest = divmod(nummer - 1, 26)
        kode = chr(65 + rest) + kode
    return kode


def brikkesymboler(farge, brikker):
    return '\n'.join(
        f'                    <svg viewBox="0 0 40 40"><use href="vendor/cm-chessboard/assets/pieces/standard.svg#{farge}{b}"/></svg>'
        for b in brikker
    )


def lag_gruppe(kode, hvit, svart, eksempel):
    navn = f'{kode}) {norsk_materiale(hvit).capitalize()} mot {norsk_materiale(svart)}'
    filer = [chess.square_file(s) for s in eksempel.piece_map()]
    rader = [chess.square_rank(s) for s in eksempel.piece_map()]
    nedre = chess.square(max(0, min(filer)-1), max(0, min(rader)-1))
    øvre = chess.square(min(7, max(filer)+1), min(7, max(rader)+1))
    utsnitt = f'{chess.square_name(nedre)}-{chess.square_name(øvre)}'
    return f'''<li>
          <details>
            <summary aria-label="{navn}">
              <h2 aria-label="{navn}">
                <span class="sluttspill-brikker" aria-hidden="true">
                  <span class="sluttspill-gruppekode">{kode})</span>
                  <span>
{brikkesymboler('w', hvit)}
                  </span>
                  <span>
                    <span class="sluttspill-mot">vs</span>
{brikkesymboler('b', svart)}
                  </span>
                </span>
                <span class="sluttspill-figur" data-figur="{eksempel.board_fen()}" data-utsnitt="{utsnitt}" aria-hidden="true"></span>
              </h2>
            </summary>
            <div class="sluttspill-guider">
            </div>
          </details>
        </li>'''


def gruppeinfo(tekst):
    hvit = materiale(''.join(re.findall(r'standard\.svg#w([kqrbnp])"', tekst)))
    svart = materiale(''.join(re.findall(r'standard\.svg#b([kqrbnp])"', tekst)))
    kode = re.search(r'class="sluttspill-gruppekode">([A-Z]+)\)', tekst)[1]
    return (hvit, svart), kode


def legg_til_i_gruppe(tekst, kode, rad, ikonfil):
    vinst = rad['kind'] == 'v'
    overskrift, ikon, metode = ('Hvordan vinne', 'pokal', 1) if vinst else ('Hvordan holde remis', 'remis', 2)
    deltreff = next((d for d in DEL.finditer(tekst) if f'{overskrift}</h3>' in d[0]), None)
    gammel = deltreff[0] if deltreff else (
        f'<section>\n                <h3><svg class="ikon" aria-hidden="true">'
        f'<use href="{ikonfil}#{ikon}"/></svg>{overskrift}</h3>\n'
        '                <ul>\n                </ul>\n              </section>'
    )
    prefiks = f'{kode}.{metode}.'
    nummer = max((int(n) for n in re.findall(rf'class="sluttspill-kode">{re.escape(prefiks)}(\d+)\)', gammel)), default=0) + 1
    idkode = f'{prefiks}{nummer})'
    slug = rad['slug']
    tittel = escape(rad['title'], quote=True)
    nivå = rad['difficulty']
    etikett = escape(rad['label'])
    lenke = (f'                  <li><a href="#sluttspill/{slug}" aria-label="{idkode} {tittel}" data-niva="{nivå}">'
             f'<span class="sluttspill-kode">{idkode}</span> {etikett}</a></li>\n')
    ny = gammel.replace('                </ul>', lenke + '                </ul>', 1)
    if deltreff:
        return tekst[:deltreff.start()] + ny + tekst[deltreff.end():]
    if vinst and (første := DEL.search(tekst)):
        return tekst[:første.start()] + ny + '\n              ' + tekst[første.start():]
    return tekst.replace('            </div>', '              ' + ny + '\n            </div>', 1)


def registrer(manifester):
    indeks = ROT / 'index.html'
    side = indeks.read_text(encoding='utf-8')
    start = side.index('      <ol id="sluttspill-liste"')
    slutt = side.index('      </ol>', start)
    katalog = side[start:slutt]
    grupper = dict((gruppeinfo(g[0])[0], g[0]) for g in GRUPPE.finditer(katalog))
    ikonfil = re.search(r'href="(ikoner\.svg(?:\?[^"#]+)?)#pokal"', katalog)[1]
    kjente = set(re.findall(r'href="#sluttspill/([^"]+)"', katalog))
    nye = 0
    for manifest in manifester:
        for rad in json.loads(manifest.read_text(encoding='utf-8-sig')):
            slug = rad['slug']
            if slug in kjente:
                continue
            if not re.fullmatch(r'[a-z0-9-]+', slug) or rad['kind'] not in ('v', 'r') or rad['difficulty'] not in ('lett', 'middels', 'vanskelig'):
                raise ValueError(f'Ugyldig registrering: {rad}')
            fil = ROT / 'sluttspill' / f'{slug}.html'
            sett_sammen_par(fil)
            eksempel = brett(FIGUR.search(fil.read_text(encoding='utf-8'))[0])
            nøkkel = tuple(materiale(rad[farge]) for farge in ('white', 'black'))
            gruppe = grupper.get(nøkkel)
            if gruppe:
                kode = gruppeinfo(gruppe)[1]
            else:
                kode = bokstav(len(grupper)+1)
                gruppe = lag_gruppe(kode, *nøkkel, eksempel)
            endret = legg_til_i_gruppe(gruppe, kode, rad, ikonfil)
            katalog = katalog.replace(gruppe, endret, 1) if nøkkel in grupper else katalog + '        ' + endret + '\n'
            grupper[nøkkel] = endret
            kjente.add(slug)
            nye += 1
    if nye:
        indeks.write_text(side[:start] + katalog + side[slutt:], encoding='utf-8', newline='')
    print(f'La til {nye} guider. Totalt {len(kjente)}.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--par', nargs='+', type=Path, default=[])
    parser.add_argument('manifester', nargs='*', type=Path)
    argumenter = parser.parse_args()
    for fil in argumenter.par:
        sett_sammen_par(fil)
    if argumenter.manifester:
        registrer(argumenter.manifester)
