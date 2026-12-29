"""Finner hvor vi gikk ut av repertoaret i partiene våre på chess.com, og skriver data/apningsfeil.json.

    python3 verktoy/finn_apningsfeil.py                 regner ut perioden siden forrige samling på nytt
    python3 verktoy/finn_apningsfeil.py --nullstill     avslutter perioden: feilene flyttes til «forrige»
    python3 verktoy/finn_apningsfeil.py --fra 2026-12-01  setter når perioden begynte

Vi følger hvert parti så lenge vi spiller det vi skal. Første trekk som ikke er vårt, er feilen, og resten av
partiet teller ikke. Går motstanderen ut, og partiet kommer inn igjen, teller det videre derfra.
Tar bare spillere med "apninger": true i spillere.json. Motstandere og partilenker lagres ikke. Sida slår opp
motstanderen hos chess.com selv, ut fra tidspunktet partiet sluttet.
Kjøres av .github/workflows/apningsfeil.yml. Trenger pip install chess, men ikke Stockfish.
"""
import io
import json
import sys
import time
import urllib.request
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import chess
import chess.pgn

ROT = Path(__file__).resolve().parent.parent
UT = ROT / "data" / "apningsfeil.json"
SONE = ZoneInfo("Europe/Oslo")


def hent(url):
    # Chess.com avviser forespørsler uten User-Agent, og stopper den som henter for fort.
    foresporsel = urllib.request.Request(url, headers={"User-Agent": "rating-chart/1.0"})
    for forsok in range(4):
        try:
            with urllib.request.urlopen(foresporsel, timeout=60) as svar:
                data = json.load(svar)
            time.sleep(1)
            return data
        except OSError:
            if forsok == 3:
                raise
            time.sleep(5 * 2**forsok)


def stilling(brett):
    return " ".join(brett.fen().split(" ")[:3])


def les_repertoar():
    """{farge: {stilling: (fil, linja dit, trekket vårt)}}"""
    ut = {chess.WHITE: {}, chess.BLACK: {}}
    for r in json.loads((ROT / "repertoar" / "index.json").read_text(encoding="utf-8")):
        farge = chess.BLACK if r["farge"] == "svart" else chess.WHITE
        with open(ROT / "repertoar" / r["fil"], encoding="utf-8") as fil:
            spill = chess.pgn.read_game(fil)
        stabel = [(spill, [])]
        while stabel:
            node, linje = stabel.pop()
            brett = node.board()
            for barn in node.variations:
                san = brett.san(barn.move)
                if brett.turn == farge:
                    ut[farge].setdefault(stilling(brett), (r["fil"], " ".join(linje), san))
                stabel.append((barn, [*linje, san]))
    return ut


REMIS = {"agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"}


def folg(parti, bruker, repertoar):
    """Antall riktige trekk, og feilen, eller None."""
    farge = chess.WHITE if parti["white"]["username"].lower() == bruker.lower() else chess.BLACK
    brett = chess.Board()
    riktige = 0
    for trekk in chess.pgn.read_game(io.StringIO(parti["pgn"])).mainline_moves():
        vart = repertoar[farge].get(stilling(brett)) if brett.turn == farge else None
        if vart:
            spilt = brett.san(trekk)
            if spilt != vart[2]:
                svar = parti["white" if farge == chess.WHITE else "black"]["result"]
                return riktige, {
                    "fil": vart[0], "linje": vart[1], "riktig": vart[2], "spilt": spilt,
                    "tid": parti["end_time"], "kontroll": parti["time_class"],
                    "resultat": "vant" if svar == "win" else "remis" if svar in REMIS else "tapte",
                }
            riktige += 1
        brett.push(trekk)
    return riktige, None


def nye_partier(bruker, fra):
    ut = []
    for url in hent(f"https://api.chess.com/pub/player/{bruker.lower()}/games/archives")["archives"]:
        ar, maned = map(int, url.split("/")[-2:])
        if datetime(ar + maned // 12, maned % 12 + 1, 1, tzinfo=ZoneInfo("UTC")).timestamp() < fra:
            continue
        ut += [p for p in hent(url)["games"]
               if p["rules"] == "chess" and p["end_time"] > fra and "pgn" in p and "[SetUp" not in p["pgn"]]
    return ut


def regn_ut(bruker, fra, repertoar):
    partier = nye_partier(bruker, fra)
    riktige, feil = 0, []
    for parti in sorted(partier, key=lambda p: -p["end_time"]):
        antall, bom = folg(parti, bruker, repertoar)
        riktige += antall
        if bom:
            feil.append(bom)
    return {"partier": len(partier), "riktige": riktige, "feil": feil}


def main():
    na = datetime.now(SONE).replace(microsecond=0)
    data = json.loads(UT.read_text(encoding="utf-8")) if UT.exists() else {}
    if "--fra" in sys.argv:
        data["fra"] = datetime.fromisoformat(sys.argv[sys.argv.index("--fra") + 1]).replace(tzinfo=SONE).isoformat()
    fra = data.setdefault("fra", (na - timedelta(days=28)).isoformat())

    repertoar = les_repertoar()
    spillere = [s for s in json.loads((ROT / "spillere.json").read_text(encoding="utf-8")) if s.get("apninger") and s["bruker"]]
    resultat = {s["navn"]: regn_ut(s["bruker"], datetime.fromisoformat(fra).timestamp(), repertoar) for s in spillere}

    if "--nullstill" in sys.argv:
        data["forrige"] = {"fra": fra, "til": na.isoformat(), "spillere": resultat}
        data["fra"] = na.isoformat()
        resultat = {navn: {"partier": 0, "riktige": 0, "feil": []} for navn in resultat}
    elif data.get("forrige"):  # den som ikke er med lenger, skal ikke ligge igjen
        data["forrige"]["spillere"] = {n: r for n, r in data["forrige"]["spillere"].items() if n in resultat}
    ny = {"fra": data["fra"], "spillere": resultat, "forrige": data.get("forrige")}
    UT.write_text(json.dumps(ny, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for navn, r in resultat.items():
        print(navn, r["partier"], "partier,", r["riktige"], "riktige,", len(r["feil"]), "feil")


if __name__ == "__main__":
    main()
