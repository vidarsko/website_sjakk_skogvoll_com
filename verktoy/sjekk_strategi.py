"""Sjekker stillingene i strategi/*.json: at trekkene er lovlige, at pilene treffer, at nøyaktig én plan er riktig,
og med Stockfish at den er klart bedre enn de andre. Bruk:

    python3 verktoy/sjekk_strategi.py --motor
"""
import json, os, shutil, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import chess, chess.engine

ROT = Path(__file__).resolve().parent.parent
KRAV = 0.40   # så mye bedre, i bønder, må planen vår være
SEKUNDER = 5
feil = []


def finn_motor():
    treff = shutil.which('stockfish')
    vindu = Path(os.environ.get('LOCALAPPDATA', '.')) / 'Microsoft/WinGet/Packages'
    return treff or next((str(f) for f in vindu.glob('Stockfish*/stockfish/stockfish*.exe')), None)


def vurder(jobb):
    navn, brett, planer, motor = jobb
    with chess.engine.SimpleEngine.popen_uci(motor) as m:
        m.configure({'Threads': 2, 'Hash': 256})
        svar = m.analyse(brett, chess.engine.Limit(time=SEKUNDER * len(planer)), multipv=len(planer), root_moves=[t for t, _ in planer])
    return navn, brett, dict(planer), {s['pv'][0]: s['score'].pov(brett.turn).score(mate_score=10000) / 100 for s in svar}


jobber = []
motor = finn_motor() if '--motor' in sys.argv else None
for fil in sorted((ROT / 'strategi').glob('*.json')):
    for s in json.loads(fil.read_text(encoding='utf-8'))['stillinger']:
        navn, brett = f"{fil.stem}/{s['id']}", chess.Board()
        for san in s['trekk'].split():
            brett.push_san(san)
        if (s['side'] == 'w') != brett.turn: feil.append(f'{navn}: feil side')
        if sum(bool(p.get('riktig')) for p in s['planer']) != 1: feil.append(f'{navn}: må ha nøyaktig én riktig plan')
        planer = []
        for p in s['planer']:
            b = brett.copy()
            for san in p['trekk'].split():
                b.push_san(san)
            planer.append((brett.parse_san(p['trekk'].split()[0]), bool(p.get('riktig'))))
            for t in filter(None, p['tegn'].split(',')):
                if not b.piece_at(chess.parse_square(t[1:3])): feil.append(f"{navn}, {p['navn']}: {t} starter på et tomt felt")
        jobber.append((navn, brett, planer, motor))

if motor:
    with ThreadPoolExecutor(4) as gruppe:
        for navn, brett, fasit, verdi in gruppe.map(vurder, jobber):
            rett = next(verdi[t] for t, r in fasit.items() if r)
            print(f'{navn}: ' + '  '.join(f"{'*' if fasit[t] else ''}{brett.san(t)} {v:+.2f}" for t, v in verdi.items()))
            feil += [f'{navn}: {brett.san(t)} er bare {rett - v:.2f} dårligere' for t, v in verdi.items() if not fasit[t] and rett - v < KRAV]
print('\n'.join('FEIL ' + f for f in feil) or f'{len(jobber)} stillinger er i orden')
sys.exit(bool(feil))
