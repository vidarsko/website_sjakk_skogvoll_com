# 3 svake bønder

Nettsida til sjakklubben 3 svake bønder, på sjakk.skogvoll.com. Klubben øver på åpninger her. Tekst på sida er på norsk (bokmål).

- **Repoet er offentlig, og alt på `main` er på nett etter et minutt eller to.** Ikke legg inn noe som ikke kan stå åpent.
- **Rene filer, ingen byggesteg.** HTML, CSS og JavaScript-moduler. Biblioteker ligger i `vendor/` og endres ikke.
- **Les [DESIGN.md](DESIGN.md) før du endrer utseendet.** Særlig: aldri emoji, og ikoner i knapper tegnes selv etter malen der.
- **Nye åpninger** legges til slik [README.md](README.md) viser. Ikke finn på trekk eller forklaringer uten å si fra om at de må sjekkes.
- **Alt øvingsstoff skal ha en læremodus og en treningsmodus.** Læremodus brukes når klubben møtes og snakker sammen, treningsmodus er drill alene. Se [README.md](README.md).
- **Taktikkoppgavene** skrives ikke for hånd. Kjør `verktoy/lag_oppgaver.py`, og sjekk nye eksempler i `taktikk/temaer.json` med Stockfish.
- **Framgangen** ligger i `localStorage` hos den enkelte, under nøkkelen `sjakk-framgang-v1`. Endres formatet, må gammel framgang tas vare på.
- Endringer pushes rett til `main`, uten pull request.
