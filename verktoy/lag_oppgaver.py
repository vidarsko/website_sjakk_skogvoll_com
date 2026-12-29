"""Velger taktikkoppgaver fra oppgavebasen til Lichess (CC0) og skriver taktikk/oppgaver.json.

Kjøres for hånd når utvalget skal endres: pip install chess zstandard, og så
python verktoy/lag_oppgaver.py. Leser bare begynnelsen av fila. Oppgavene ligger i tilfeldig
rekkefølge der, så det er nok. Et nytt utvalg gir nye oppgaver, men framgangen på de gamle blir
liggende hos den enkelte.
"""
import csv
import io
import json
import random
import urllib.request
from pathlib import Path

import chess

UT = Path(__file__).resolve().parent.parent / "taktikk" / "oppgaver.json"
KILDE = "https://database.lichess.org/lichess_db_puzzle.csv.zst"
RADER = 900_000
TEMAER = {"fork": "gaffel", "pin": "binding", "hangingPiece": "ubeskyttet"}
LAVEST, HOYEST, TRINN = 900, 1700, 10  # ti vanskelighetstrinn, én oppgave fra hvert i en økt
PER_TRINN = {"tema": 10, "blandet": 8}
VERDI = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 100}


def er_gaffel(brett, trekk):
    """Brikka som nettopp flyttet, truer minst to brikker det lønner seg å slå."""
    motstander = brett.turn
    verdi = VERDI[brett.piece_type_at(trekk.to_square)]
    mal = 0
    for rute in brett.attacks(trekk.to_square):
        brikke = brett.piece_at(rute)
        if brikke and brikke.color == motstander and brikke.piece_type != chess.PAWN:
            mal += VERDI[brikke.piece_type] > verdi or not brett.is_attacked_by(motstander, rute)
    return mal >= 2


def har_binding(brett, farge):
    return any(brett.is_pinned(farge, r) for r, b in brett.piece_map().items()
               if b.color == farge and b.piece_type not in (chess.KING, chess.PAWN))


def viser_ideen(tema, fen, trekkene):
    brett = chess.Board(fen)
    brett.push_uci(trekkene[0])
    losers = brett.turn
    funnet = False
    for i, uci in enumerate(trekkene[1:]):
        trekk = brett.parse_uci(uci)
        if brett.turn == losers:
            # Sida godtar bare trekket i løsningen, så ingen matt kan finnes ved siden av.
            for annet in brett.legal_moves:
                brett.push(annet)
                matt = brett.is_checkmate()
                brett.pop()
                if matt:
                    return False
            if tema == "ubeskyttet" and i == 0:
                offer = brett.piece_at(trekk.to_square)
                if not offer or offer.piece_type == chess.PAWN:
                    return False
                # Et bytte er ikke en ubeskyttet brikke: motstanderen kan ikke ha slått her nettopp.
                if chess.Move.from_uci(trekkene[0]).to_square == trekk.to_square and chess.Board(fen).is_capture(
                        chess.Move.from_uci(trekkene[0])):
                    return False
                brett.push(trekk)
                funnet = not any(m.to_square == trekk.to_square for m in brett.legal_moves)
                continue
            brett.push(trekk)
            if tema == "gaffel":
                funnet = funnet or er_gaffel(brett, trekk)
            if tema == "binding":
                funnet = funnet or har_binding(brett, not losers)
        else:
            brett.push(trekk)
    return funnet


def main():
    import zstandard  # bare her, så lag_egne_oppgaver.py slipper den

    foresporsel = urllib.request.Request(KILDE, headers={"User-Agent": "puzzle-selection/1.0"})
    bunker = {(t, n): [] for t in TEMAER.values() for n in range(TRINN)}
    with urllib.request.urlopen(foresporsel, timeout=60) as svar:
        strom = io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(svar), encoding="utf-8", newline="")
        for nr, rad in enumerate(csv.DictReader(strom)):
            if nr >= RADER:
                break
            rating = int(rad["Rating"])
            if not (LAVEST <= rating < HOYEST and int(rad["Popularity"]) >= 90
                    and int(rad["NbPlays"]) >= 1000 and int(rad["RatingDeviation"]) <= 90):
                continue
            merker = set(rad["Themes"].split())
            egne = merker & TEMAER.keys()
            # Nøyaktig ett av temaene, så svaret på «hvilket tema var det?» er entydig.
            if len(egne) != 1 or "mate" in merker or not merker & {"middlegame", "opening"}:
                continue
            trekk = rad["Moves"].split()
            tema = TEMAER[egne.pop()]
            if len(trekk) > 6 or not viser_ideen(tema, rad["FEN"], trekk):
                continue
            bunker[tema, (rating - LAVEST) * TRINN // (HOYEST - LAVEST)].append(
                {"id": rad["PuzzleId"], "tema": tema, "rating": rating, "fen": rad["FEN"], "trekk": rad["Moves"]})

    tilfeldig = random.Random(3)
    ut = []
    per = sum(PER_TRINN.values())
    for (tema, trinn), liste in bunker.items():
        print(tema, trinn, len(liste))
        if len(liste) < per:
            raise SystemExit(f"For få oppgaver: {tema}, trinn {trinn}. Øk RADER.")
        bunker[tema, trinn] = tilfeldig.sample(liste, per)
    # Temabunkene ligger slik at ti på rad går fra lett til vanskelig.
    for tema in TEMAER.values():
        for i in range(PER_TRINN["tema"]):
            ut += [bunker[tema, n][i] for n in range(TRINN)]
    # Den blandede bunken har egne oppgaver, så du ikke kjenner dem igjen fra temaene.
    blandet = [dict(o, blandet=True) for liste in bunker.values() for o in liste[PER_TRINN["tema"]:]]
    tilfeldig.shuffle(blandet)
    ut += blandet
    UT.write_text("[\n" + ",\n".join(json.dumps(o, separators=(",", ":")) for o in ut) + "\n]\n", encoding="utf-8")
    print(len(ut), "oppgaver,", UT.stat().st_size, "byte")


if __name__ == "__main__":
    main()
