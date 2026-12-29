# 3 svake bønder

Nettsida til sjakklubben, på [sjakk.skogvoll.com](https://sjakk.skogvoll.com). Her øver vi på åpninger.

## Legge til en åpning

1. Lag åpningen som en studie på Lichess, med varianter og kommentarer. Kommentaren til et trekk vises når trekket er spilt.
2. Eksporter studien som PGN, og legg fila i `repertoar/`.
3. Legg til en linje i `repertoar/index.json`. `farge` er den du spiller: `hvit` eller `svart`. Lista viser stillingen etter tre trekk fra hver side. Skal den vise en tidligere stilling, setter du `kjennetegn` til antall trekk.

```json
{ "fil": "italiensk.pgn", "navn": "Italiensk", "farge": "hvit" }
```

Hver stilling skal ha ett svar fra oss, også når den nås på flere måter. Motstanderen kan ha så mange varianter som helst. Foreløpig går linjene bare tre av våre egne trekk inn: bredde først, dybde senere.

### Trusler og ideer

Knappen «Trusler og ideer» viser hva som truer og hva vi prøver på, med tegninger på brettet. Det skrives i kommentaren til trekket som nettopp er spilt, altså motstanderens trekk når det er vår tur:

```
4. c3 { Trussel: Bonden til d4. Idé: Angrip e4. [%cal Rd2d4][%csl Ge4] }
```

- `Navn:` er navnet på åpningen, for eksempel `Navn: Spansk.` Det vises i læremodus.
- `Trussel:`, `Idé:` og `Plan:` er hjelpen. Tekst foran dem er forklaringen som vises med en gang.
- Pilene (`%cal`) og feltene (`%csl`) tegnes på brettet i Lichess. Rødt er trussel, alle andre farger er vår idé.
- Ideen skal hjelpe oss å huske, så den røper ikke selve trekket med en pil.
- Bruk norske brikkenavn i teksten, ikke bokstaver.

Kapitler som starter i en egen stilling, støttes ikke. Er noe galt i fila, står det i lista over åpninger hva.

## Læremodus og treningsmodus

Alt vi kan øve på, har to moduser:

- **Læremodus** er til når vi møtes og snakker sammen. For åpningene er det et brett og en meny med trekkene videre. Vi blar ved å flytte brikkene, trykke i menyen eller bruke piltastene, og ingenting blir rettet eller telt.
- **Treningsmodus** er drill, alene. For åpningene kan du spille linjer fra start, eller få en tilfeldig stilling og svare med ett trekk. En økt er ti linjer eller stillinger.

Koden ligger i `js/laer.js` og `js/app.js`, og det de deler, i `js/brett.js`.

## Slik virker øvingen

Fra start vises en ny linje først med piler, og så spiller du den selv. Et trekk du kan, kommer tilbake etter 1, 3, 7, 16, 35 og 90 dager. Et trekk du bommer på, kommer tilbake samme dag. Framgangen ligger i nettleseren din, så telefon og PC har hver sin.

## Taktikk

Oppgavene kommer fra [oppgavebasen til Lichess](https://database.lichess.org/#puzzles), som er fri til all bruk (CC0). Hvert tema har 100 oppgaver med rating 900–1700 på Lichess, og blandet har 240 egne. En økt er ti oppgaver. Bommer du, kommer oppgaven igjen til slutt i økta og så etter 1, 3, 7, 16, 35 og 90 dager, også i blandet. Løser du den på første forsøk, er den borte i 90 dager.

I læremodus velger vi en stilling fra lista og flytter brikkene fritt. Løsningen vises først når noen trykker på «Løsning», og ingenting telles. Adressen peker på stillingen, så den kan sendes til de andre.

- `taktikk/temaer.json` har veiledningen og eksemplet til hvert tema, og kan endres for hånd.
- `taktikk/oppgaver.json` lages av `verktoy/lag_oppgaver.py`, som også sjekker at oppgavene viser temaet sitt.

Et nytt tema trenger en oppføring i `temaer.json` og i `TEMAER` i skriptet, og en sjekk i `viser_ideen`.

### Våre partier

`verktoy/lag_egne_oppgaver.py` går gjennom partiene på chess.com med Stockfish, og plukker ut stillinger der motstanderen nettopp gjorde en feil og nøyaktig ett trekk vinner. En jobb på GitHub gjør det hver natt og lagrer i `taktikk/egne.json`.

Bare spillere med `"taktikk": true` i `spillere.json` er med, for oppgavene viser hva spilleren overså. Første gang tas partiene fra de siste tolv månedene, 150 per natt. Motstandernavn og lenker til partiene lagres ikke.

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

Har du endret noe i `css/`, `js/` eller `ikoner.svg`, kjører du `python3 verktoy/ny_versjon.py` først. Den gir filene ny adresse, så ingen får en ny side med et gammelt skript.

## Lisenser

- [chess.js](https://github.com/jhlywa/chess.js): BSD-2-Clause
- [cm-chessboard](https://github.com/shaack/cm-chessboard): MIT
- Sjakkbrikkene (`vendor/cm-chessboard/assets/pieces/`): Cburnett og Rfc1394, CC BY-SA 3.0
- Nunito: SIL Open Font License
