"""Gir stilarket, skriptene og ikonene ny versjon i adressene, som «js/brett.js?v=20261229-1604».

Nettleseren tar vare på hver fil i ti minutter. Uten ny adresse kan den blande en ny side med et gammelt
skript, og da blir sida blank. Kjør dette hver gang noe i css/, js/ eller ikoner.svg er endret:

    python3 verktoy/ny_versjon.py
"""
import re
from datetime import datetime, timezone
from pathlib import Path

ROT = Path(__file__).resolve().parent.parent
FILER = [*ROT.glob('*.html'), *(ROT / 'js').glob('*.js')]
# Egne filer: css/x.css, js/x.js, ikoner.svg, og «from './x.js'» i skriptene. Aldri noe i vendor/.
ADRESSE = re.compile(r'''((?<=["'`])(?:css/[\w-]+\.css|js/[\w-]+\.js|\./[\w-]+\.js|ikoner\.svg))(?:\?v=[\w-]+)?(?=["'`#])''')

versjon = datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')
antall = 0
for fil in FILER:
    tekst = fil.read_text(encoding='utf-8')
    ny, n = ADRESSE.subn(rf'\1?v={versjon}', tekst)
    antall += n
    if ny != tekst:
        fil.write_text(ny, encoding='utf-8')
print(f'{antall} adresser har versjon {versjon}')
