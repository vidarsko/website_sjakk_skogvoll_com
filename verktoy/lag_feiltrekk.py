"""Regner ut hva som er galt med trekkene vi ikke spiller, og skriver repertoar/feiltrekk/<åpning>.json.

For hver stilling der vi skal trekke, vurderer Stockfish alle lovlige trekk. Sida bruker det til en kort
forklaring når du bommer. Egne forklaringer på de vanligste feiltrekkene skrives for hånd i
repertoar/feiltrekk/tekster.json. Kjør skriptet på nytt når en åpning er endret:

    pip install chess
    STOCKFISH=/sti/til/stockfish python3 verktoy/lag_feiltrekk.py

Bare nye og endrede stillinger blir regnet ut. Legg til --alt for å regne ut alle, for eksempel når reglene er
endret. En stilling tar noen sekunder per kjerne.

Hvert trekk får [slag, prinsipp, tekst, svar, lapp]. Slagene er m (matt), t (taper materiale), d (klart
dårligere), l (litt dårligere) og s (spillbart). Prinsippet er det trekket bryter med: S (hold sentrum),
B (få ut brikkene), K (kongen i sikkerhet) eller G (ikke gi bort noe). Teksten er et nummer i «tekster».
Svaret er motstanderens beste, og lappen sier hva det gjør. Finner reglene ingen god grunn, er teksten tom.
"""
import json
import os
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import chess
import chess.engine
import chess.pgn

ROT = Path(__file__).resolve().parent.parent
UT = ROT / "repertoar" / "feiltrekk"
WINGET = Path(os.environ.get("LOCALAPPDATA", "/finnes-ikke")) / "Microsoft/WinGet/Packages"  # installert med winget på Windows
STOCKFISH = os.environ.get("STOCKFISH") or shutil.which("stockfish") or str(next(WINGET.glob("Stockfish*/**/stockfish*.exe"), "/usr/games/stockfish"))
NODER = 5_000_000  # per stilling, delt på alle trekkene
KLART, LITT = 100, 45  # hundredels bønder dårligere enn trekket vårt
VERDI = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}
NAVN = {chess.PAWN: "en bonde", chess.KNIGHT: "en springer", chess.BISHOP: "en løper", chess.ROOK: "et tårn", chess.QUEEN: "dronninga"}


def nøkkel(brett):
    """Stillingen uten trekktellere og en passant. js/pgn.js lager den samme."""
    return " ".join(brett.fen().split(" ")[:3])


def stillinger(fil, side):
    """Hver stilling der vi skal trekke, med trekkene som er riktige der."""
    ut = {}
    with open(fil, encoding="utf-8") as f:
        while parti := chess.pgn.read_game(f):
            stabel = [parti]
            while stabel:
                node = stabel.pop()
                stabel.extend(node.variations)
                if node.parent and node.parent.turn() == side:
                    før = node.parent.board()
                    ut.setdefault(nøkkel(før), (før.fen(), set()))[1].add(node.move.uci())
    return ut


def mister(brett, pv, side):
    """Det siden er kvitt når slagene i varianten er over: (verdi, navn på det)."""
    b = brett.copy()
    tapt, vunnet = [], []
    for i, trekk in enumerate(pv[:9]):
        slår = b.is_capture(trekk)
        if i >= 2 and not slår and not b.is_check():
            break
        if slår:
            brikke = chess.PAWN if b.is_en_passant(trekk) else b.piece_type_at(trekk.to_square)
            (vunnet if b.turn == side else tapt).append(brikke)
        b.push(trekk)
    for brikke in list(vunnet):  # like bytter går opp i opp, og løper mot springer er et likt bytte
        lik = next((t for t in tapt if VERDI[t] == VERDI[brikke]), None)
        if lik:
            tapt.remove(lik)
            vunnet.remove(brikke)
    verdi = sum(VERDI[t] for t in tapt) - sum(VERDI[v] for v in vunnet)
    return verdi, NAVN[tapt[0]] if len(tapt) == 1 and not vunnet else "materiale"


# ---------- Hvorfor trekket ikke er vårt ----------

BRIKKE = {chess.PAWN: "bonden", chess.KNIGHT: "springeren", chess.BISHOP: "løperen", chess.ROOK: "tårnet", chess.QUEEN: "dronninga", chess.KING: "kongen"}
MIDTEN = {chess.D4, chess.E4, chess.D5, chess.E5}


def svaret(brett, svar):
    """Hva svaret gjør: (lapp, det samme som en setning), eller None når det ikke er noe klart å si."""
    slår, sjakk = brett.is_capture(svar), brett.gives_check(svar)
    til = chess.square_name(svar.to_square)
    slått = brett.piece_type_at(svar.to_square) or chess.PAWN
    flytter = brett.piece_type_at(svar.from_square)
    etter = brett.copy()
    etter.push(svar)
    if etter.is_checkmate():
        return "Matt", "setter deg matt"
    if slår:
        return (f"Tar {til}", f"tar bonden på {til}") if slått == chess.PAWN else (f"Tar {BRIKKE[slått]}", f"tar {BRIKKE[slått]} på {til}")
    if sjakk:
        return "Sjakk", f"gir sjakk på {til}"
    vår = not brett.turn
    før = brett.attacks(svar.from_square)
    mål = [q for q in etter.attacks(svar.to_square) if etter.color_at(q) == vår and q not in før]
    mål = [q for q in mål if etter.piece_type_at(q) != chess.KING and (VERDI[etter.piece_type_at(q)] > VERDI[flytter] or not etter.attackers(vår, q))]
    if mål:
        q = max(mål, key=lambda q: VERDI[etter.piece_type_at(q)])
        if etter.piece_type_at(q) == chess.PAWN:
            return f"Angriper {chess.square_name(q)}", f"angriper bonden på {chess.square_name(q)}"
        return f"Jager {BRIKKE[etter.piece_type_at(q)]}", f"angriper {BRIKKE[etter.piece_type_at(q)]}, som må flytte"
    if flytter == chess.PAWN and svar.to_square in MIDTEN:
        return "Tar midten", f"tar plass i midten med bonden til {til}"
    if flytter in (chess.KNIGHT, chess.BISHOP) and chess.square_rank(svar.from_square) in (0, 7):
        return "Kommer ut", f"får ut {BRIKKE[flytter]}"
    return None


def feilen(brett, trekk):
    """Hva trekket gjør dårlig, etter prinsippene våre: (prinsipp, tekst), eller None."""
    vår = brett.turn
    rute = lambda navn: chess.parse_square(navn if vår else navn[0] + str(9 - int(navn[1])))
    navn = lambda q: chess.square_name(rute(q))
    hjemme = lambda q, brikke: brett.piece_at(rute(q)) == chess.Piece(brikke, vår)
    slag, fra, til = brett.piece_type_at(trekk.from_square), trekk.from_square, trekk.to_square
    linje, fra_hjemmerad = chess.square_file(fra), chess.square_rank(fra) == (0 if vår else 7)
    kan_rokere = brett.has_castling_rights(vår)
    if brett.is_castling(trekk):
        return "", "Vi skal rokere snart, men her er det noe som haster mer."
    if slag == chess.KING and not kan_rokere:
        return "K", "Kongen står tryggest der den er, og trekket hjelper ingen av brikkene ut."
    if slag == chess.ROOK and not kan_rokere:
        return None
    if slag == chess.QUEEN and fra != rute("d1"):
        return "B", "Vi flytter dronninga en gang til uten å få noe for det. Imens står resten hjemme."
    if slag == chess.KING:
        return "K", "Når kongen har flyttet, kan vi ikke rokere lenger. Den blir stående midt på brettet."
    if slag == chess.ROOK:
        return "K", "Når tårnet har flyttet, kan vi ikke rokere til den sida. Tårnene skal ut etter de andre brikkene."
    if slag == chess.PAWN:
        if linje in (0, 7):
            return "S", "En bonde på kanten hjelper verken midten eller brikkene. Motstanderen får et gratis trekk til å ta plass."
        if til in (rute("g4"), rute("f3"), rute("f4"), rute("g5"), rute("f5")):
            grunn = f" Den tar også {navn('f3')} fra springeren." if til == rute("f3") and hjemme("g1", chess.KNIGHT) else ""
            return "K", "Bonden hører til skjoldet foran kongen, og den kan ikke gå tilbake." + grunn
        if til in (rute("b4"), rute("b5")):
            return "S", "Bonden tar plass på sida, men det er midten som teller nå. Den får heller ikke ut noen brikke."
        if til in (rute("g3"), rute("b3")):
            return "B", f"Bonden gjør plass til løperen på {navn('g2' if til == rute('g3') else 'b2')}. Det går an, men det er en langsom vei ut."
        if brett.is_capture(trekk):
            return None
        if til in (rute("d3"), rute("e3")):
            return "S", "Bonden står trygt, men tar lite plass. Motstanderen får mer av midten enn vi trenger å gi."
        if til == rute("c3") and hjemme("b1", chess.KNIGHT):
            return "S", f"Bonden støtter midten, men tar {navn('c3')} fra springeren, og vi får ikke ut noen brikke."
        return None
    if slag == chess.QUEEN:
        if til == rute("e2") and hjemme("f1", chess.BISHOP):
            return "B", f"Dronninga stiller seg i veien for løperen på {navn('f1')}. Da tar det lenger tid før vi kan rokere."
        if til == rute("d2") and hjemme("c1", chess.BISHOP):
            return "B", f"Dronninga stiller seg i veien for løperen på {navn('c1')}."
        return "B", "Dronninga bør vente. Kommer den ut tidlig, kan den bli jaget, og da får motstanderen ut brikker gratis."
    if not fra_hjemmerad:
        if chess.square_rank(til) == (0 if vår else 7):
            return "B", f"{BRIKKE[slag].capitalize()} går hjem igjen. Da har vi brukt to trekk på ingenting."
        return "B", "Vi flytter den samme brikka en gang til, mens resten står hjemme."
    if slag == chess.KNIGHT:
        if chess.square_file(til) in (0, 7):
            return "B", "På kanten dekker springeren få ruter, og den er langt fra midten."
        if til == rute("e2"):
            stenger = f" Den står også i veien for løperen på {navn('f1')}." if hjemme("f1", chess.BISHOP) else ""
            return "B", f"Springeren kommer ut, men den gjør mindre her enn på {navn('f3')}." + stenger
        if til == rute("d2") and hjemme("c1", chess.BISHOP):
            return "B", f"Springeren kommer ut, men den står i veien for løperen på {navn('c1')}."
        return None
    if slag == chess.BISHOP:
        if til == rute("d3") and hjemme("d2", chess.PAWN):
            return "B", f"Løperen stiller seg foran d-bonden. Da kommer den ikke fram, og løperen på {navn('c1')} blir stengt inne."
        if til == rute("e2"):
            return "B", "Løperen kommer ut og gjør klar til rokade, men her truer den ingenting."
        if til == rute("d2"):
            return "B", "Løperen kommer ut, men her gjør den lite, og den står i veien for dronninga."
        return None
    return None


def forklar(brett, trekk, rad, riktige):
    """Setter sammen [slag, prinsipp, tekst, svar, lapp] av det Stockfish fant og reglene over."""
    slag, svar, hva = (rad + ["", ""])[:3]
    etter = brett.copy()
    etter.push(trekk)
    motstander = "Svart" if brett.turn else "Hvit"
    hendelse = svaret(etter, chess.Move.from_uci(svar)) if svar else None
    lapp, setning = hendelse or ("", "")
    if slag == "m":
        return ["m", "K", f"{motstander} setter deg matt med en gang. Kongen har ingen steder å gå." if lapp == "Matt" else f"{motstander} {setning or 'får et sterkt angrep'}, og etterpå kan vi ikke stoppe matten.", svar, lapp or "Farlig"]
    if slag == "t":
        m = chess.Move.from_uci(svar)
        if etter.is_capture(m):
            slått = etter.piece_type_at(m.to_square) or chess.PAWN
            navn = f"{BRIKKE[slått]} på {chess.square_name(m.to_square)}"
            if m.to_square == trekk.to_square:
                tekst = f"{BRIKKE[slått].capitalize()} kan bli tatt der, og vi får ikke nok igjen."
            else:
                q, vår = m.to_square, brett.turn
                truet = brett.is_attacked_by(not vår, q)
                dekket_før, dekket_nå = brett.is_attacked_by(vår, q), etter.is_attacked_by(vår, q)
                if dekket_nå:
                    tekst = f"{motstander} tar {navn}, og vi kommer dårligst ut av byttene etterpå."
                elif dekket_før:
                    tekst = f"Trekket tar bort forsvaret av {navn}. {motstander} tar gratis."
                elif truet:
                    tekst = f"{motstander} truet allerede {navn}, og trekket gjør ikke noe med det. Nå faller den."
                else:
                    tekst = f"Trekket åpner for at {motstander.lower()} kan ta {navn} gratis."
        else:
            tap = f"mister vi {hva}" if hva != "materiale" else "mister vi mer enn vi får"
            tekst = f"{motstander} {setning}, og etterpå {tap}." if setning else f"Etter det beste svaret {tap}."
        return ["t", "G", tekst, svar, lapp or f"Vi mister {hva}"]
    grunn = feilen(brett, trekk)
    if slag == "s":  # spillbart, så motstanderens svar er ikke poenget
        return ["s", *(grunn or ("", "")), "", ""]
    prinsipp, tekst = grunn or ("S" if setning.startswith(("tar plass", "angriper bonden")) else "", "")
    if setning:
        tekst = f"{tekst} {motstander} {setning}.".strip()
    return [slag, prinsipp, tekst, svar if lapp else "", lapp]


def ferdige(fil, oppgaver):
    """Stillingene som er regnet ut før med de samme riktige trekkene, med teksten satt inn igjen."""
    if "--alt" in sys.argv or not fil.exists():
        return {}
    gammel = json.loads(fil.read_text(encoding="utf-8"))
    ut = {}
    for k, trekkene in gammel["stillinger"].items():
        if k not in oppgaver:
            continue
        fen, riktige = oppgaver[k]
        brett = chess.Board(fen)
        if {brett.san(t) for t in brett.legal_moves if t.uci() not in riktige} == set(trekkene):
            ut[k] = {san: rad[:2] + [gammel["tekster"][rad[2]]] + rad[3:] if len(rad) > 2 else rad[:] for san, rad in trekkene.items()}
    return ut


def skriv(fil, vurdert, oppgaver, ferdig=None):
    """Mange trekk har samme tekst, så tekstene står én gang og trekkene peker på dem."""
    nummer, ut = {"": 0}, {}
    for k in oppgaver:
        if k in (ferdig or {}):
            ut[k] = {san: rad[:2] + [nummer.setdefault(rad[2], len(nummer))] + rad[3:] if len(rad) > 2 else rad for san, rad in ferdig[k].items()}
            continue
        trekkene = vurdert[k]
        fen, riktige = oppgaver[k]
        brett = chess.Board(fen)
        ut[k] = {}
        for san, rad in trekkene.items():
            rad = forklar(brett, brett.parse_san(san), rad, riktige)
            rad[2] = nummer.setdefault(rad[2], len(nummer))
            while rad and rad[-1] == "":
                rad.pop()
            ut[k][san] = rad
    linjer = ",\n".join(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for k, v in ut.items())
    fil.write_text('{"tekster": ' + json.dumps(list(nummer), ensure_ascii=False, indent=0) + ',\n"stillinger": {\n' + linjer + "\n}}\n", encoding="utf-8")


def vurder(oppgave):
    fen, riktige = oppgave
    brett = chess.Board(fen)
    with chess.engine.SimpleEngine.popen_uci(STOCKFISH) as motor:
        svar = motor.analyse(brett, chess.engine.Limit(nodes=NODER), multipv=brett.legal_moves.count())
    poeng = {i["pv"][0].uci(): i["score"].pov(brett.turn) for i in svar}
    vårt = max(poeng[r].score(mate_score=10_000) for r in riktige)
    ut = {}
    for i in svar:
        trekk = i["pv"][0]
        if trekk.uci() in riktige:
            continue
        p = poeng[trekk.uci()]
        tap = vårt - p.score(mate_score=10_000)
        verdi, hva = mister(brett, i["pv"], brett.turn)
        motsvar = i["pv"][1].uci() if len(i["pv"]) > 1 else ""
        if p.is_mate() and p.mate() < 0:
            rad = ["m", motsvar]
        elif tap >= KLART and verdi >= 1:
            rad = ["t", motsvar, hva]
        elif tap >= KLART:
            rad = ["d", motsvar]
        elif tap >= LITT:
            rad = ["l", motsvar]
        else:
            rad = ["s"]
        ut[brett.san(trekk)] = rad
    return ut


def main():
    UT.mkdir(exist_ok=True)
    with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) // 2)) as gruppe:
        for r in json.loads((ROT / "repertoar" / "index.json").read_text(encoding="utf-8")):
            alle = stillinger(ROT / "repertoar" / r["fil"], r["farge"] != "svart")
            fil = UT / r["fil"].replace(".pgn", ".json")
            ferdig = ferdige(fil, alle)
            nye = {k: v for k, v in alle.items() if k not in ferdig}
            skriv(fil, dict(zip(nye, gruppe.map(vurder, nye.values()))), alle, ferdig)
            print(r["fil"], len(alle), "stillinger,", len(nye), "regnet ut nå", flush=True)


if __name__ == "__main__":
    main()
