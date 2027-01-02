# 3 svake bønder

Nettsida til sjakklubben, på [sjakk.skogvoll.com](https://sjakk.skogvoll.com). Her øver vi på åpninger.

## Legge til en åpning

1. Lag åpningen som en studie på Lichess, med varianter og kommentarer. Kommentaren til et trekk vises når trekket er spilt.
2. Eksporter studien som PGN, og legg fila i `repertoar/`.
3. Legg til en linje i `repertoar/index.json`. `farge` er den du spiller: `hvit` eller `svart`. Vil du at den skal være et eget valg i lista, legger du den til i `repertoar/valg.json` også (se under). Ellers havner den under «Sjeldne».

```json
{ "fil": "italiensk.pgn", "navn": "Italiensk", "farge": "hvit" }
```

Hver stilling skal ha ett svar fra oss, også når den nås på flere måter. Motstanderen kan ha så mange varianter som helst. I hovedlinjene øver vi gjerne på seks til åtte egne trekk, til brikkene er ute og kongen er i ly. I andre åpninger holder det ofte med fire eller fem. Følg en felle langt nok til at vi ser hvorfor den virker.

### Valgene i lista

Lista på sida viser ikke filene, men åpningene slik vi kjenner dem igjen. De står i `repertoar/valg.json`, de vi møter oftest først:

```json
{ "id": "siciliansk", "farge": "hvit", "navn": "Siciliansk", "merke": "vulkan", "hvorfor": "En vulkan, for Etna ligger på Sicilia.", "trekk": ["e4 c5"] }
```

- `trekk` er begynnelsene som hører til valget. Den lengste som passer, vinner. En tom begynnelse (`""`) tar alt som er til overs.
- `merke` er en tegning i `merker/`: flagg når åpningen er oppkalt etter et land, ellers en ting som er lett å huske.
- `hvorfor` sier hvorfor merket er som det er. Det vises når du holder over merket, så skriv hva tegningen er og hva den har med åpningen å gjøre.
- `vis` er teksten under navnet, når trekkene selv ikke sier nok. Skriv hvert trekk i krøllparentes med hele veien dit, som `{e4 d6}`. Da vises `d6`, og stillingen kommer fram når du holder over.
- En åpning får sitt eget valg når vi møter den i minst omtrent 3 % av partiene. Færre valg er lettere å huske.
- Framgangen følger stillingen, ikke valget. Den går ikke tapt om du flytter på dem. Felles trekk, som 1. e4, telles i flere valg.

Navnet i lista åpner en artikkel om åpningen, `apninger/<id>.html`. Den er bygd som artiklene om prinsippene: hva vi vil, oppsettet vårt, planen på sikt, hva vi må passe på, og brett med linjer fra repertoaret. Et nytt valg må ha en artikkel. `sjekk_repertoar.py` sier fra om den mangler, om et brett viser trekk vi ikke spiller, og om en lenke til Utforsk ikke virker.

«Oppsettet vårt» og «Planen på sikt» er hver sin `<section>` med tekst og ett brett. Ordene i teksten er knapper som viser stillingen på brettet: `data-metafor="4 Gc5d4"` er stillingen etter fire trekk, med en pil. Uten tall vises siste stilling. En knapp skal vise noe annet enn det brettet viser fra før.

- Planen sier hva vi håper å oppnå, og hvorfor, ikke bare hvor brikkene skal. Brettet viser målet, og bildeteksten begynner med «Dit vil vi».
- Planen går videre enn repertoaret. Veien fram til stillingen står i `data-fra` og må være i repertoaret. Trekkene videre står i `data-trekk`. De er et eksempel, ikke noe vi pugger.
- Kjør `sjekk_repertoar.py --motor`. Den vurderer trekkene våre i planen også, og sjekker at pilene har riktig farge og ikke er stengt.

### Trusler og ideer

Lyspæra viser hva som truer og hva vi prøver på. Det skrives i kommentaren til trekket som nettopp er spilt, både våre og motstanderens:

```
2. Nf3 { Utvikler og angriper samtidig. Idé: Truer e5 | Dekker ikke svart bonden, tar vi den. [%cal Gf3e5] Plan: Rokér | Når løperen er ute, er veien fri. [%cal Ge1g1] }
```

- Det som står før `|`, er lappen på brettet. Hold den på to til fem ord, og la den kunne forstås alene. Resten er utdypingen til høyre. Uten `|` står bare «Trussel», «Idé» eller «Plan» på lappen.
- `Trussel:`, `Idé:` og `Plan:` kan brukes flere ganger. Skriv de viktigste først, og høyst fire. På mobil er de to første åpne. Ikke fyll på hvis det bare er to gode.
- Tegningene står rett etter teksten de hører til. Pilene (`%cal`) og feltene (`%csl`) kan tegnes på brettet i Lichess. Rødt er trussel, alle andre farger er vår idé. Lappen legges ved den første.
- Tekst foran delene er generell, og vises til høyre.
- `Prinsipp:` står på våre egne trekk. Velg det av de fem prinsippene som best forklarer hvorfor vi spiller trekket akkurat nå. Teksten foran skal vise hva vi så på brettet. Flytter vi for eksempel samme brikke to ganger, forklar hva vi får igjen for det.
- Bruk `Hold sentrum` når vi tar plass eller forsvarer den. Bruk `Utfordre sentrum` når vi går løs på motstanderens sentrum. Mot London angriper vi d4 med c-bonden og følger opp med springeren. Begge trekkene hører til samme plan.
- De andre prinsippene er `Få ut brikkene`, `Kongen i sikkerhet` og `Ikke gi bort noe`. Når det haster å møte en trussel, forklar trusselen først.
- `Navn:` er navnet på åpningen, for eksempel `Navn: Spansk.`
- Bruk norske brikkenavn i teksten, ikke bokstaver. Trekk skrives med engelsk notasjon, som `Nf3`.

Alle åpningene er skrevet slik.

### Vanlige feil av motstanderen

Et dårlig trekk som mange spiller, hører hjemme i repertoaret. Merk det med `$2` etter trekket i PGN-fila, slik Lichess eksporterer `?`:

```
2... Bc5 $2 { Løperen er ute, men e5 er ikke dekket. Idé: Ta bonden | Ingen passer på den. [%cal Gf3e5] }
```

- I Utforsk står trekket med `?` foran, etter de andre svarene i lista. I treningsmodus er det umerket, for der skal du se det selv.
- Skriv hva trekket svekker, ikke bare at det er dårlig. Følg linja til vi har fått igjen for feilen.
- Et trekk er merket når det koster minst en halv bonde mot det beste og vi står minst en halv bonde bedre etterpå, regnet av Stockfish.
- Trekkene ble valgt 30. desember 2026 fra 1,35 millioner partier på Lichess (rating 1000–1800, blitz og hurtigsjakk) og 96 000 på chess.com (750–1600). Vi tok med feilene som er vanlige der åpningene våre går.

### Feiltrekk

Når du spiller et annet trekk i treningsmodus, får du en forklaring og et hint om planen. Flere trekk kan være gode. Forklar i så fall hva vi får igjen for vårt valg. Hintet skal hjelpe spilleren å se det samme på brettet selv.

- `verktoy/lag_feiltrekk.py` vurderer alle feiltrekk med Stockfish, lager en forklaring etter faste regler og skriver `repertoar/feiltrekk/<åpning>.json`. Kjør det på nytt når en åpning er endret. Det regner bare ut stillinger som er nye eller endret, `--alt` tar alt på nytt. Finner reglene ingen god grunn, sier teksten bare hvor godt trekket er.
- `verktoy/sjekk_repertoar.py` sjekker at hver stilling har ett svar, prinsipp, hint og feiltrekktekster, at tegningene stemmer med brettet, at `?` bare står på motstanderens trekk, og at eksemplene i artiklene om prinsippene og åpningene følger repertoaret. Med `--motor` sammenlignes trekkene våre også med Stockfish. `FEIL` må rettes, `SE PÅ` må vurderes.
- De vanligste skrives for hånd i `repertoar/feiltrekk/tekster.json`, og går foran. Hver stilling har `hint` og `trekk`, og hvert trekk er `[prinsipp, tekst]` eller `[prinsipp, tekst, pil, lapp]`. Prinsippet er `S` (hold sentrum), `U` (utfordre sentrum), `B` (få ut brikkene), `K` (kongen i sikkerhet) eller `G` (ikke gi bort noe).
- Skriv to til fire korte setninger. Si hvorfor, ikke bare at trekket er dårlig, og kall det ikke dårligere enn det er. Verken tekst eller hint skal røpe det riktige trekket.

Kapitler som starter i en egen stilling, støttes ikke. Er noe galt i fila, står det i lista over åpninger hva.

## Prinsippene

Øverst under Åpningsspill er det en knapp til hvert prinsipp, med en kort artikkel bak. Artiklene ligger i `prinsipper/` som enkel HTML, og navnene og figurene i `js/prinsipper.js`. De er skrevet av oss. Ikke kopier tekst fra andre.

Eksemplene skal stemme med repertoaret: Trekkene våre i dem er de vi øver på. Trenger en artikkel en linje vi ikke har, legges den inn i repertoaret først, hvis den er god.

Et eksempel er en `<figure>` med trekkene fram til stillingen. Trekkene blir knapper under brettet, så leseren kan se stillingene på veien. Tegnene skrives som i Lichess: `G` er vår idé og `R` er trusselen.

```html
<figure data-side="b" data-trekk="d4 d5 c4 e6" data-tegn="Rc4d5,Ge6d5"><figcaption>Bonden på e6 støtter den på d5.</figcaption></figure>
```

## Åpningsfeil

Under prinsippene står det hvor mange av åpningstrekkene i partiene våre på chess.com som var riktige, med en figur av hver av oss. `verktoy/finn_apningsfeil.py` følger hvert parti til vi spiller noe annet enn repertoaret, og skriver `data/apningsfeil.json`. Trykk på en figur for å gå gjennom partiene til den spilleren, det nyeste først: Du ser hva som ble spilt og hvorfor det ikke er trekket vårt, og skal finne det riktige. Nettleseren husker hvilke feil du har rettet (`sjakk-rettet-v1` i `localStorage`), og neste gang får du bare de som er igjen. Figuren og prosenten endrer seg ikke, for de viser hva som ble spilt. En jobb på GitHub gjør det hver natt til mandag, og når repertoaret endres.

- **Etter en samling** nullstiller vi: Actions → Åpningsfeil → Run workflow, og huk av for å nullstille. Feilene ligger da under «Forrige samling» til neste gang.
- **Bare den som har sagt ja, er med.** I `spillere.json` slår `"apninger": true` på feilene, og `"figur": "vidar"` på figuren, også i ratinggrafen. Motstandere og lenker til partier lagres ikke, bare når partiet sluttet, tidskontroll og resultat. Nettleseren slår opp motstanderen hos chess.com når du åpner partiene. Svarer ikke chess.com, vises alt annet.
- **Figurene** ligger i `avatarer/` og tegnes av `verktoy/lag_avatarer.py`. De har åtte nivåer, etter hvor mange prosent som er riktig: under 40, og så fra 40, 50, 60, 70, 80, 90 og 98. Med færre enn ti trekk er figuren nøytral.

## Læremodus, Utforsk og treningsmodus

Alt vi kan øve på, har to moduser:

- **Læremodus** lærer bort åpningen fra bunnen, to linjer om gangen, på en sti av fliser. Annenhver flis er «Lær»: trekket og grunnen til det står der, og du gjør trekket selv. Trusler og ideer kommer når linja er ferdig. Annenhver er «Test», med alle linjene så langt. En flis åpner den neste, også når du bommer. En test uten feil og uten hjelp blir gull, og den siste tar hele åpningen.
  - Det en linje har felles med dem før i samme flis, spilles av. Hvert trekk kommer derfor én gang, også når du bommer.
  - Rekkefølgen er den i PGN-fila, med linjene som har en vanlig feil til slutt. Nye linjer legger seg bakerst for den som er i gang.
  - Svarene i testene teller i «lært» og «mestret». Det du gjør i «Lær», teller ikke. Flisene ligger i nettleseren, under `sjakk-sti-v1`.
- **Utforsk** er til når vi møtes og snakker sammen. Det er et brett og en meny med trekkene videre. Vi blar ved å flytte brikkene, trykke i menyen eller bruke piltastene, og ingenting blir rettet eller telt.
- **Treningsmodus** er drill, alene. Du får en stilling og må finne trekket selv, også når det er nytt. «Tilfeldig» gir én stilling om gangen, og «Fra start» gir hele linjer. Starter stillingen midt i en linje, spilles trekkene fram til den av først. Et trykk på brettet eller pil høyre hopper over, og blar du tilbake, stopper avspillingen der. En økt er ti stillinger eller linjer.

Knapperaden over brettet er den samme i alle: riktig trekk, trusler og ideer, automatisk neste, åpne i Utforsk og åpne i Lichess. Det som ikke gjelder, er låst. Under brettet står trekkene så langt. Der, eller med piltastene, blar du fram og tilbake uten at det påvirker svaret. Lenken til Lichess tar med hele linja, og åpner den på stillingen du ser på. I læremodus og treningsmodus er trusler og ideer låst til linja er ferdig. Da vises de, og blir stående til du går videre. Under «Tilfeldig» er hver stilling for seg, og der vises de bare når du ber om dem. Øyet er da «gi opp»: det viser trekket, og svaret teller ikke som husket. Åpner du stillingen i Utforsk eller Lichess før du har svart, teller ikke svaret, og økta venter til du kommer tilbake.

«Alle åpninger» samler alt, og har bare Utforsk og treningsmodus. Bøndene over brettet i Utforsk bytter mellom hvit og svart, og hvit er valgt først.

Koden ligger i `js/sti.js`, `js/utforsk.js` og `js/app.js`. Det de deler, ligger i `js/brett.js`, `js/lapper.js` og `js/knapperad.js`.

## Slik virker øvingen

Hvert trekk er for seg selv. Husker du det, kommer det tilbake etter 1, 3, 7, 16, 35 og 90 dager. Bommer du, prøver du til du finner trekket, og så går du videre. Linja regnes som gjort, men feltet i framdriften blir bare gull når du klarer den uten feil og uten hjelp. Den kommer ikke igjen i samme økt, men trekket kan komme igjen i neste økt, og pausen blir to trinn kortere.

- **Lært** er et trekk du har husket minst én gang.
- **Mestret** er fire riktige på rad, over minst elleve dager. Blir repetisjonen liggende like lenge som pausen var, regnes trekket bare som lært til du har frisket det opp.

Baren i lista viser begge. Det lagres bare to tall per trekk, nivået og datoen det skal øves igjen, i nettleseren din. Telefon og PC har derfor hver sin framgang.

## Taktikk

Oppgavene kommer fra [oppgavebasen til Lichess](https://database.lichess.org/#puzzles), som er fri til all bruk (CC0). Hvert tema har 100 oppgaver med rating 900–1700 på Lichess, og blandet har 240 egne. En økt er ti oppgaver. Bommer du, kommer oppgaven igjen til slutt i økta og så med lengre og lengre pause, som trekkene i åpningene, også i blandet. Løser du den på første forsøk, er den borte i 90 dager.

I læremodus velger vi en stilling fra lista og flytter brikkene fritt. Løsningen vises først når noen trykker på «Løsning», og ingenting telles. Adressen peker på stillingen, så den kan sendes til de andre.

- `taktikk/temaer.json` har veiledningen og eksemplet til hvert tema, og kan endres for hånd.
- `taktikk/oppgaver.json` lages av `verktoy/lag_oppgaver.py`, som også sjekker at oppgavene viser temaet sitt.

Et nytt tema trenger en oppføring i `temaer.json` og i `TEMAER` i skriptet, og en sjekk i `viser_ideen`.

### Våre partier

`verktoy/lag_egne_oppgaver.py` går gjennom partiene på chess.com med Stockfish, og plukker ut stillinger der motstanderen nettopp gjorde en feil og nøyaktig ett trekk vinner. En jobb på GitHub gjør det hver natt og lagrer i `taktikk/egne.json`.

Bare spillere med `"taktikk": true` i `spillere.json` er med, for oppgavene viser hva spilleren overså. Første gang tas partiene fra de siste tolv månedene, 150 per natt. Motstandernavn og lenker til partiene lagres ikke.

## Strategi

Strategi øves som planer, ikke som trekk. Hvert tema har en læreside, `strategi/<tema>.html`, bygd som artiklene om prinsippene, og øvingsstillinger i `strategi/<tema>.json`. «Velg plan» gir planer å velge mellom. «Skjult plan» viser bare stillingen, og du vurderer selv om du hadde planen.

- Stillingene kommer fra åpningene våre. `trekk` er veien fram til stillingen, og hver plan har sin egen `trekk`: noen få trekk som viser hva som skjer. `tegn` er pilene i sluttstillingen, skrevet som i artiklene.
- En gal plan skal være fristende, helst fordi den er riktig i en stilling som ligner. Teksten sier hva som er godt med den, og hva på brettet som gjør at den ikke virker her.
- Planen vår skal være minst 0,4 bønder bedre enn alternativene. Er noe annet omtrent like godt, står det i teksten og ikke som et galt valg. Kjør `python3 verktoy/sjekk_strategi.py --motor`.
- Et nytt tema legges til i `TEMAER` i `js/strategiliste.js` og i `STRATEGI` i `js/app.js`.

## Rating

Grafen viser rating per dag fra chess.com. En jobb på GitHub henter nye partier hver natt og lagrer resultatet i `data/ratinger.json`. Den kan også startes for hånd under Actions → Hent ratinger → Run workflow.

Spillerne står i `spillere.json`. Skriv inn brukernavnet på chess.com i `bruker`, så hentes hele historikken neste gang jobben kjører. En spiller uten brukernavn vises ikke. Ikke bytt rekkefølge, for den bestemmer fargen.

## Besøkstall

Sida teller besøk med [GoatCounter](https://www.goatcounter.com), uten informasjonskapsler. I tillegg telles det når noen starter (`ov/italiensk`, eller `laer/italiensk` for en flis) og fullfører (`fullfort/italiensk`) en økt. Trekk og framgang sendes aldri. Oppsettet ligger i `js/statistikk.js`.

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
