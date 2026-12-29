"""Lager taktikkoppgaver av partiene våre på chess.com, og skriver taktikk/egne.json.

Leter etter stillinger der motstanderen nettopp gjorde en feil og nøyaktig ett trekk vinner.
Tar bare spillere med "taktikk": true i spillere.json, for oppgavene viser hva de overså.
Motstandere og partilenker lagres ikke. Kjøres hver natt av .github/workflows/oppgaver.yml og
fortsetter der den slapp. Trenger Stockfish og pip install chess.
"""
import hashlib
import io
import json
import math
import os
import shutil
import time
import urllib.error
import urllib.request
from concurrent.futures import ProcessPoolExecutor
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import chess
import chess.engine
import chess.pgn

from lag_oppgaver import er_gaffel

ROT = Path(__file__).resolve().parent.parent
UT = ROT / "taktikk" / "egne.json"
STOCKFISH = os.environ.get("STOCKFISH") or shutil.which("stockfish") or "/usr/games/stockfish"
MAKS_PARTIER = int(os.environ.get("MAKS_PARTIER", 150))  # per spiller og kjøring
MANEDER = 12  # så langt tilbake en ny spiller tas med
RASKT = chess.engine.Limit(nodes=20_000)  # for å finne kandidatene
GRUNDIG = chess.engine.Limit(nodes=400_000)  # for å avgjøre om de er gode
VINNER, IKKE_VINNER = 200, 80  # hundredels bønder: beste trekk må over, nest beste må under
MAKS_TREKK = 3  # egne trekk i en løsning


def hent(url):
    # Chess.com avviser forespørsler uten User-Agent, og stopper den som henter for fort.
    foresporsel = urllib.request.Request(url, headers={"User-Agent": "rating-chart/1.0"})
    for forsok in range(4):
        try:
            with urllib.request.urlopen(foresporsel, timeout=60) as svar:
                data = json.load(svar)
            time.sleep(2)
            return data
        except OSError:
            if forsok == 3:
                raise
            time.sleep(10 * 2**forsok)


def poeng(info, farge):
    return info["score"].pov(farge).score(mate_score=10_000)


def sjanse(cp):
    return 2 / (1 + math.exp(-0.00368208 * cp)) - 1


def eneste_vinnertrekk(motor, brett):
    """Trekket hvis bare ett vinner, ellers None."""
    if brett.legal_moves.count() < 3:
        return None
    linjer = motor.analyse(brett, GRUNDIG, multipv=2)
    beste, nest = (poeng(i, brett.turn) for i in linjer)
    if beste >= VINNER and nest <= IKKE_VINNER and sjanse(beste) - sjanse(nest) >= 0.4:
        return linjer[0]["pv"][0]
    return None


def losning(motor, brett):
    brett = brett.copy()
    trekk = []
    while len(trekk) < 2 * MAKS_TREKK:
        eget = eneste_vinnertrekk(motor, brett)
        if not eget:
            break
        trekk.append(eget)
        brett.push(eget)
        if brett.is_game_over():
            return trekk
        svar = motor.analyse(brett, GRUNDIG)["pv"][0]
        trekk.append(svar)
        brett.push(svar)
    return trekk[:-1]  # slutter alltid med eget trekk


def tema(brett, trekk):
    """Bare temaer vi kan kjenne igjen sikkert. Resten står uten."""
    slutt = brett.copy()
    for t in trekk:
        slutt.push(t)
    if slutt.is_checkmate():
        return "matt"
    offer = brett.piece_at(trekk[0].to_square)
    etter = brett.copy()
    etter.push(trekk[0])
    if offer and offer.piece_type != chess.PAWN and not any(m.to_square == trekk[0].to_square for m in etter.legal_moves):
        return "ubeskyttet"
    return "gaffel" if er_gaffel(etter, trekk[0]) else None


def fra_parti(oppdrag):
    parti, bruker, navn = oppdrag
    pgn = chess.pgn.read_game(io.StringIO(parti["pgn"]))
    farge = chess.WHITE if parti["white"]["username"].lower() == bruker.lower() else chess.BLACK
    spilt = list(pgn.mainline_moves())
    ut = []
    with chess.engine.SimpleEngine.popen_uci(STOCKFISH) as motor:
        motor.configure({"Threads": 1, "Hash": 32})
        brett = pgn.board()
        forrige = None
        for i, trekk in enumerate(spilt):
            na = poeng(motor.analyse(brett, RASKT), farge)
            # Motstanderen har akkurat trukket, og stillingen gikk fra ikke vunnet til vunnet.
            if brett.turn == farge and i >= 6 and forrige < VINNER <= na and sjanse(na) - sjanse(forrige) >= 0.3:
                siste = brett.peek()
                for_siste = brett.copy()
                for_siste.pop()
                gjenslag = for_siste.is_capture(siste)
                linje = losning(motor, brett)
                # Å slå tilbake er ingen oppgave.
                if linje and not (gjenslag and linje[0].to_square == siste.to_square):
                    ut.append({
                        "id": hashlib.sha256(f"{parti['url']}#{i}".encode()).hexdigest()[:10],
                        "fen": for_siste.fen(),
                        "trekk": " ".join(t.uci() for t in [siste, *linje]),
                        "spiller": navn,
                        "dato": datetime.fromtimestamp(parti["end_time"], ZoneInfo("Europe/Oslo")).date().isoformat(),
                        "kontroll": parti["time_class"],
                        "spilt": brett.san(trekk),
                        "funnet": trekk == linje[0],
                        "tema": tema(brett, linje),
                    })
            forrige = na
            brett.push(trekk)
    return ut


def nye_partier(bruker, siste):
    """Partiene etter tidspunktet siste, eldste først."""
    ut = []
    for url in hent(f"https://api.chess.com/pub/player/{bruker.lower()}/games/archives")["archives"][-MANEDER:]:
        ar, maned = map(int, url.split("/")[-2:])
        # Hopp over måneder som var helt over ved siste kjøring.
        if datetime(ar + maned // 12, maned % 12 + 1, 1, tzinfo=ZoneInfo("UTC")).timestamp() < siste:
            continue
        ut += [p for p in hent(url)["games"] if p["rules"] == "chess" and p["end_time"] > siste and "pgn" in p
               and "[SetUp" not in p["pgn"]]
        if len(ut) >= MAKS_PARTIER:
            break
    return sorted(ut, key=lambda p: p["end_time"])[:MAKS_PARTIER]


def main():
    data = json.loads(UT.read_text(encoding="utf-8")) if UT.exists() else {"siste": {}, "oppgaver": []}
    for spiller in json.loads((ROT / "spillere.json").read_text(encoding="utf-8")):
        bruker = spiller["bruker"]
        if not bruker or not spiller.get("taktikk"):
            continue
        partier = nye_partier(bruker, data["siste"].get(bruker, 0))
        with ProcessPoolExecutor(max(1, (os.cpu_count() or 2) // 2)) as pool:
            nye = [o for liste in pool.map(fra_parti, [(p, bruker, spiller["navn"]) for p in partier]) for o in liste]
        kjente = {o["id"] for o in data["oppgaver"]}
        data["oppgaver"] += [o for o in nye if o["id"] not in kjente]
        if partier:
            data["siste"][bruker] = partier[-1]["end_time"]
        print(bruker, len(partier), "partier,", len(nye), "oppgaver")
    data["oppgaver"].sort(key=lambda o: o["dato"], reverse=True)
    UT.write_text('{"siste":' + json.dumps(data["siste"]) + ',"oppgaver":[\n'
                  + ",\n".join(json.dumps(o, ensure_ascii=False, separators=(",", ":")) for o in data["oppgaver"])
                  + "\n]}\n", encoding="utf-8")


if __name__ == "__main__":
    main()
