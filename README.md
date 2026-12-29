# 3 svake bønder

Nettsida til sjakklubben, på [sjakk.skogvoll.com](https://sjakk.skogvoll.com). Her øver vi på åpninger.

## Legge til en åpning

1. Lag åpningen som en studie på Lichess, med varianter og kommentarer. Kommentaren til et trekk vises når trekket er spilt.
2. Eksporter studien som PGN, og legg fila i `repertoar/`.
3. Legg til en linje i `repertoar/index.json`. `farge` er den du spiller: `hvit` eller `svart`.

```json
{ "fil": "italiensk.pgn", "navn": "Italiensk", "farge": "hvit" }
```

Kapitler som starter i en egen stilling, støttes ikke. Er noe galt i fila, står det på forsida hva.

## Slik virker øvingen

En ny linje vises først med piler, og så spiller du den selv. Et trekk du kan, kommer tilbake etter 1, 3, 7, 16, 35 og 90 dager. Et trekk du bommer på, kommer tilbake samme dag. Framgangen ligger i nettleseren din, så telefon og PC har hver sin.

## Rating

Grafen viser rating per dag fra chess.com. En jobb på GitHub henter nye partier hver natt og lagrer resultatet i `data/ratinger.json`. Den kan også startes for hånd under Actions → Hent ratinger → Run workflow.

Spillerne står i `spillere.json`. Skriv inn brukernavnet på chess.com i `bruker`, så hentes hele historikken neste gang jobben kjører. En spiller uten brukernavn vises ikke. Ikke bytt rekkefølge, for den bestemmer fargen.

## Besøkstall

Sida teller besøk med [GoatCounter](https://www.goatcounter.com), uten informasjonskapsler. I tillegg telles det når noen starter (`ov/italiensk`) og fullfører (`fullfort/italiensk`) en økt. Trekk og framgang sendes aldri. Oppsettet ligger i `js/statistikk.js`.

## Kjøre sida lokalt

```bash
python3 -m http.server 8000
```

Åpne <http://localhost:8000>. Alt som pushes til `main`, legges ut automatisk.

## Lisenser

- [chess.js](https://github.com/jhlywa/chess.js): BSD-2-Clause
- [cm-chessboard](https://github.com/shaack/cm-chessboard): MIT
- Sjakkbrikkene (`vendor/cm-chessboard/assets/pieces/`): Cburnett og Rfc1394, CC BY-SA 3.0
- Bricolage Grotesque: SIL Open Font License
