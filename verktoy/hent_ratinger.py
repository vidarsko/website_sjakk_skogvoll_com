"""Henter ratinghistorikk fra chess.com for spillerne i spillere.json.

Skriver data/ratinger.json: for hver spiller og tidskontroll én rating per dag, den etter dagens
siste ratede parti. Bare måneder fra og med den siste vi har, hentes på nytt.
Kjøres hver natt av .github/workflows/ratinger.yml. Trenger bare standardbiblioteket.
"""
import json
import time
import urllib.request
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROT = Path(__file__).resolve().parent.parent
UT = ROT / "data" / "ratinger.json"
SONE = ZoneInfo("Europe/Oslo")
TIDSKONTROLLER = ("rapid", "blitz", "bullet")


def hent(url):
    # Chess.com avviser forespørsler uten en egen User-Agent.
    foresporsel = urllib.request.Request(url, headers={"User-Agent": "rating-chart/1.0"})
    for forsok in range(4):
        try:
            with urllib.request.urlopen(foresporsel, timeout=60) as svar:
                return json.load(svar)
        except OSError:
            if forsok == 3:
                raise
            time.sleep(5 * 2**forsok)


def oppdater(bruker, serier):
    """Legger nye partier inn i serier: {tidskontroll: {dato: rating}}."""
    siste = max((dato for s in serier.values() for dato in s), default="")[:7]
    for url in hent(f"https://api.chess.com/pub/player/{bruker.lower()}/games/archives")["archives"]:
        # En måned i UTC kan ha partier som hører til den neste i norsk tid, derfor <, ikke <=.
        if "-".join(url.split("/")[-2:]) < siste:
            continue
        partier = [p for p in hent(url)["games"]
                   if p["rated"] and p["rules"] == "chess" and p["time_class"] in TIDSKONTROLLER]
        for parti in sorted(partier, key=lambda p: p["end_time"]):
            side = next(parti[f] for f in ("white", "black") if parti[f]["username"].lower() == bruker.lower())
            dato = datetime.fromtimestamp(parti["end_time"], SONE).date().isoformat()
            serier.setdefault(parti["time_class"], {})[dato] = side["rating"]


def main():
    gammel = json.loads(UT.read_text(encoding="utf-8")) if UT.exists() else {}
    ny = {}
    for spiller in json.loads((ROT / "spillere.json").read_text(encoding="utf-8")):
        bruker = spiller["bruker"]
        if not bruker:
            continue
        serier = {k: dict(v) for k, v in gammel.get(bruker, {}).items()}
        oppdater(bruker, serier)
        ny[bruker] = {k: sorted(serier[k].items()) for k in TIDSKONTROLLER if k in serier}
        print(bruker, {k: len(v) for k, v in ny[bruker].items()})
    UT.parent.mkdir(exist_ok=True)
    UT.write_text(json.dumps(ny, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
