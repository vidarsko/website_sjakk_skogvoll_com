"""Sjekker repertoaret mot reglene i README.md. Kjør det før du pusher en endring i repertoar/ eller prinsipper/:

    pip install chess
    python3 verktoy/sjekk_repertoar.py
    STOCKFISH=/sti/til/stockfish python3 verktoy/sjekk_repertoar.py --motor

FEIL må rettes. SE PÅ er til å vurdere: en pil kan være riktig selv om noe må flytte seg først. Med --motor
vurderer Stockfish hvert av våre trekk og sier fra om dem som er klart dårligere enn det beste.
"""
import json
import os
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import chess
import chess.engine
import chess.pgn

from lag_feiltrekk import STOCKFISH, nøkkel

ROT = Path(__file__).resolve().parent.parent
RASKT, DYPT = 250_000, 4_000_000  # noder. Bare det som ser galt ut, blir sett på en gang til.
GRENSE = 40  # hundredels bønder dårligere enn det beste før vi sier fra
PRINSIPPER = {"S": "Hold sentrum", "U": "Utfordre sentrum", "B": "Få ut brikkene",
              "K": "Kongen i sikkerhet", "G": "Ikke gi bort noe"}
feil = 0


def meld(slag, *hva):
    global feil
    feil += slag == "FEIL"
    print(slag, *hva)


def kan_gå(brett, fra, til):
    """Om brikka på fra angriper eller kan flytte til til, uansett hvem som er i trekket."""
    b = brett.copy()
    b.turn = b.color_at(fra)
    if b.piece_type_at(fra) == chess.KING and chess.square_distance(fra, til) == 2 and b.has_castling_rights(b.turn):
        return True  # rokade som plan, selv om noe står i veien ennå
    return til in b.attacks(fra) or any(t.from_square == fra and t.to_square == til for t in b.pseudo_legal_moves)


def sjekk_kommentar(sted, node, side):
    brett, tekst = node.board(), " ".join(node.comments)
    våre = brett.turn != side
    if not tekst:
        meld("FEIL", sted, "mangler kommentar")
    if våre and node.nags & {2, 4}:
        meld("FEIL", sted, "er vårt trekk, men er merket med ?")
    prinsipp = re.search(r"Prinsipp: ([^.]+)\.", tekst)
    if våre and (not prinsipp or prinsipp[1] not in PRINSIPPER.values()):
        meld("FEIL", sted, "mangler et av prinsippene våre")
    deler = re.split(r"(?=(?:Trussel|Idé|Plan): )", tekst)[1:]
    if not 1 <= len(deler) <= 4:
        meld("FEIL", sted, f"har {len(deler)} ideer og trusler, skal ha én til fire")
    for del_ in deler:
        lapp = del_.split("|")[0].split(":", 1)[1].strip()
        if "|" not in del_ or len(lapp) > 24:
            meld("FEIL", sted, "lappen mangler eller er over 24 tegn:", lapp)
        nådd = set()
        for farge, fra, til in re.findall(r"([GR])([a-h][1-8])([a-h][1-8])", del_):
            felt, mål = chess.parse_square(fra), chess.parse_square(til)
            if fra not in nådd:
                brikke = brett.piece_at(felt)
                if not brikke:
                    meld("SE PÅ", sted, f"pil fra tom rute {fra}{til}:", lapp)
                elif (brikke.color == side) != (farge == "G"):
                    meld("FEIL", sted, f"pila {fra}{til} har feil farge:", lapp)
                elif not kan_gå(brett, felt, mål):
                    meld("SE PÅ", sted, f"{fra}{til} går ikke nå:", lapp)
            nådd.add(til)


def les(fil, side):
    """Går gjennom ett repertoar og gir stillingene vi skal svare i: {nøkkel: (fen, {svar}, sted)}."""
    ut, alle = {}, {}
    with open(ROT / "repertoar" / fil, encoding="utf-8") as f:
        while parti := chess.pgn.read_game(f):
            for e in parti.errors:
                meld("FEIL", fil, e)
            stabel = [(parti, "")]
            while stabel:
                node, sted = stabel.pop()
                brett = node.board()
                alle.setdefault(nøkkel(brett), set())
                if node.parent:
                    sjekk_kommentar(f"{fil}: {sted}", node, side)
                if node.parent and not node.variations and brett.turn == side and not brett.is_game_over():
                    meld("FEIL", f"{fil}: {sted}", "slutter på motstanderens trekk")
                for v in node.variations:
                    san = brett.san(v.move)
                    alle[nøkkel(brett)].add(san)
                    if brett.turn == side:
                        ut.setdefault(nøkkel(brett), (brett.fen(), set(), f"{fil}: {sted}"))[1].add(san)
                    stabel.append((v, f"{sted} {san}".strip()))
    for fen, svar, sted in ut.values():
        if len(svar) > 1:
            meld("FEIL", sted, "har flere svar:", *sorted(svar))
    return ut, alle


def sjekk_feiltekster(navn, stillinger, tekster):
    laget = json.loads((ROT / "repertoar" / "feiltrekk" / f"{navn}.json").read_text(encoding="utf-8"))["stillinger"]
    for k, (fen, svar, sted) in stillinger.items():
        if k not in laget:
            meld("FEIL", sted, "mangler i feiltrekk/. Kjør lag_feiltrekk.py")
        egen = tekster.get(navn, {}).get(k)
        if not egen or not egen.get("hint") or not egen.get("trekk"):
            meld("FEIL", sted, "mangler hint eller egne tekster i tekster.json")
            continue
        brett = chess.Board(fen)
        for san, rad in egen["trekk"].items():
            if san in svar:
                meld("FEIL", sted, san, "er riktig trekk, men har en tekst for feiltrekk")
            try:
                etter = brett.copy()
                etter.push_san(san)
                if len(rad) not in (2, 4) or rad[0] not in PRINSIPPER or (len(rad) == 4 and chess.Move.from_uci(rad[2]) not in etter.legal_moves):
                    raise ValueError
            except ValueError:
                meld("FEIL", sted, san, "har feil form, eller trekket eller svaret er ulovlig")


def valgenes_stillinger():
    """Trekkene Utforsk kan åpne for hvert valg i lista: {id: {"e4 e5", ...}}. Samme regel som i js/valg.js."""
    valgene = json.loads((ROT / "repertoar" / "valg.json").read_text(encoding="utf-8"))
    for v in valgene:
        if not v.get("hvorfor"):
            meld("FEIL", "valg.json:", v["id"], "sier ikke hvorfor merket er som det er")
    ut = {v["id"]: set() for v in valgene}
    for r in json.loads((ROT / "repertoar" / "index.json").read_text(encoding="utf-8")):
        mulige = [(b, v["id"]) for v in valgene if v["farge"] == r["farge"] for b in v["trekk"]]
        with open(ROT / "repertoar" / r["fil"], encoding="utf-8") as f:
            while parti := chess.pgn.read_game(f):
                stabel = [(parti, "")]
                while stabel:
                    node, trekk = stabel.pop()
                    stabel += [(v, f"{trekk} {v.san()}".strip()) for v in node.variations]
                    if not node.variations:
                        id_ = max((m for m in mulige if f"{trekk} ".startswith(f"{m[0]} ".lstrip())), key=lambda m: len(m[0]))[1]
                        san = trekk.split()
                        ut[id_] |= {" ".join(san[:n]) for n in range(len(san) + 1)}
    return ut


def sjekk_tegn(sted, brett, tegn, side):
    """Piler og ringer: G er vår brikke, og R er motstanderens."""
    for farge, fra, til in re.findall(r"\b([GR])([a-h][1-8])([a-h][1-8])?", tegn):
        brikke = brett.piece_at(chess.parse_square(fra))
        if til and (not brikke or (brikke.color == side) != (farge == "G")):
            meld("FEIL", sted, f"pila {farge}{fra}{til} har feil farge eller tom rute")
        elif til and not kan_gå(brett, chess.parse_square(fra), chess.parse_square(til)):
            meld("SE PÅ", sted, f"{fra}{til} går ikke nå")
        elif brikke and (brikke.color == side) != (farge == "G"):
            meld("FEIL", sted, f"ringen {farge}{fra} har feil farge")


def sjekk_deler(sted, tekst):
    """Delene der ordene peker på brettet. Gir planstillingene og svarene våre i dem til --motor."""
    svar = []
    for del_ in re.findall(r"<section[^>]*>(.*?)</section>", tekst, re.S):
        figurer = re.findall(r"<figure([^>]*)>", del_)
        if len(figurer) != 1:
            meld("FEIL", sted, f"en del har {len(figurer)} brett, skal ha ett")
            continue
        a = dict(re.findall(r'data-(\w+)="([^"]*)"', figurer[0]))
        side, brett, stillinger = a.get("side") != "b", chess.Board(), []
        for san in a.get("fra", "").split():
            brett.push_san(san)
        stillinger.append(brett.copy())
        for san in a["trekk"].split():
            if "fra" in a and brett.turn == side:
                svar.append((brett.fen(), [san], sted + " plan"))
            brett.push_san(san)
            stillinger.append(brett.copy())
        for knapp in re.findall(r'data-metafor="([^"]*)"', del_):
            for rute in knapp.split("|"):
                nr, tegn = re.match(r"(\d+ )?(.*)", rute.strip()).groups()
                n = int(nr) if nr else len(stillinger) - 1
                if n >= len(stillinger) or (not n and "fra" not in a):
                    meld("FEIL", sted, f"«{knapp}» viser et trekk som ikke finnes")
                    continue
                sjekk_tegn(f"{sted} «{knapp}»", stillinger[n], tegn, side)
        sjekk_tegn(f"{sted} plan", brett, a.get("tegn", "") if "fra" in a else "", side)
    return svar


def sjekk_artikler(bøker):
    valg, planer = valgenes_stillinger(), []
    for id_ in valg:
        if not (ROT / "apninger" / f"{id_}.html").exists():
            meld("FEIL", f"apninger/{id_}.html mangler")
    for fil in [f for mappe in ("prinsipper", "apninger") for f in sorted((ROT / mappe).glob("*.html"))]:
        tekst, sted = fil.read_text(encoding="utf-8"), f"{fil.parent.name}/{fil.name}:"
        for id_, trekk in re.findall(r'href="#([^"/]+)/utforsk/([^"]*)"', tekst):
            if trekk.replace(",", " ") not in valg.get(id_, ()):
                meld("FEIL", sted, f"lenka #{id_}/utforsk/{trekk} finnes ikke i Utforsk")
        planer += sjekk_deler(sted, tekst)
        for figur in re.findall(r"<figure([^>]*)>", tekst):
            # En plan går videre enn repertoaret, så der er det bare veien fram som må være med.
            trekk = re.search(r'data-fra="([^"]*)"', figur) or re.search(r'data-trekk="([^"]*)"', figur)
            if not trekk:
                continue
            igjen = [b for b in bøker]
            brett = chess.Board()
            for san in trekk[1].split():
                igjen = [b for b in igjen if san in b.get(nøkkel(brett), ())]
                brett.push_san(san)
            if not igjen:
                meld("FEIL", sted, trekk[1], "er ikke i repertoaret")
            if "data-fra" in figur:
                continue
            side = 'data-side="b"' not in figur
            tegn = re.search(r'data-tegn="([^"]*)"', figur)
            for farge, fra, til in re.findall(r"([GR])([a-h][1-8])([a-h][1-8])", tegn[1] if tegn else ""):
                felt = chess.parse_square(fra)
                brikke = brett.piece_at(felt)
                if not brikke or (brikke.color == side) != (farge == "G"):
                    meld("FEIL", sted, f"pila {farge}{fra}{til} har feil farge eller tom rute:", trekk[1])
                elif not kan_gå(brett, felt, chess.parse_square(til)):
                    meld("SE PÅ", sted, f"{fra}{til} går ikke nå:", trekk[1])
    return planer


def vurder(oppgave):
    fen, svar, sted = oppgave
    brett = chess.Board(fen)
    ut = []
    with chess.engine.SimpleEngine.popen_uci(STOCKFISH) as motor:
        for san in svar:
            for noder, grense in ((RASKT, GRENSE / 2), (DYPT, GRENSE)):
                best = motor.analyse(brett, chess.engine.Limit(nodes=noder))
                vårt = motor.analyse(brett, chess.engine.Limit(nodes=noder), root_moves=[brett.parse_san(san)])
                a, b = (i["score"].pov(brett.turn).score(mate_score=10_000) for i in (best, vårt))
                if a - b <= grense:
                    break
            else:
                ut.append(f"{sted} {san}: {b / 100:+.2f}, men {brett.san(best['pv'][0])} gir {a / 100:+.2f}")
    return ut


def main():
    tekster = json.loads((ROT / "repertoar" / "feiltrekk" / "tekster.json").read_text(encoding="utf-8"))
    alle, bøker = [], []
    for r in json.loads((ROT / "repertoar" / "index.json").read_text(encoding="utf-8")):
        stillinger, bok = les(r["fil"], r["farge"] != "svart")
        sjekk_feiltekster(r["fil"].removesuffix(".pgn"), stillinger, tekster)
        alle += stillinger.values()
        bøker.append(bok)
        print(r["fil"], len(stillinger), "stillinger å svare i")
    alle += sjekk_artikler(bøker)
    if "--motor" in sys.argv:
        with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) // 2)) as gruppe:
            for ut in gruppe.map(vurder, alle):
                for linje in ut:
                    meld("SE PÅ", linje)
    print("Ferdig.", f"{feil} feil." if feil else "Ingen feil.")
    sys.exit(bool(feil))


if __name__ == "__main__":
    main()
