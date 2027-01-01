# 3 svake bønder

Nettsida til sjakklubben 3 svake bønder, på sjakk.skogvoll.com. Klubben øver på åpninger og taktikk her, og ser på sine egne partier. Tekst på sida er på norsk (bokmål).

- **Repoet er offentlig, og alt på `main` er på nett etter et minutt eller to.** Ikke legg inn noe som ikke kan stå åpent.
- **Sida skal være minst mulig finnbar.** Alle HTML-filer har `<meta name="robots">` med `noindex`, også nye. Ikke steng søkemotorene ute fra HTML-sidene i `robots.txt`, for da ser de ikke `noindex`.
- **Rene filer, ingen byggesteg.** HTML, CSS og JavaScript-moduler. Biblioteker ligger i `vendor/` og endres ikke.
- **Les [DESIGN.md](DESIGN.md) før du endrer utseendet.** Særlig: aldri emoji, ikoner er bare til knapper, og svar på de fire spørsmålene øverst der før du legger til noe nytt.
- **Nye åpninger** legges til slik [README.md](README.md) viser. Ikke finn på trekk eller forklaringer uten å si fra om at de må sjekkes.
- **Ideer, trusler og feiltrekk** skrives slik README viser: korte lapper på brettet, utdyping til høyre. Er et repertoar endret, kjører du `verktoy/lag_feiltrekk.py` på nytt, skriver det som mangler i `tekster.json`, og kjører `verktoy/sjekk_repertoar.py --motor` til den er uten feil.
- **Alt øvingsstoff skal ha en modus til å snakke sammen over og en treningsmodus.** For åpningene heter den første Utforsk, for taktikk læremodus. Åpningene har i tillegg en læremodus med fliser, bortsett fra «Alle åpninger». Se [README.md](README.md).
- **Taktikkoppgavene** skrives ikke for hånd. Kjør `verktoy/lag_oppgaver.py`, og sjekk nye eksempler i `taktikk/temaer.json` med Stockfish.
- **Strategi** skrives slik README viser. Planene skal ha dekning i en fagkilde, og Stockfish skal kunne felle dem. Kildene står i Vidars notater, aldri i dette repoet: ikke i tekst, kode, kommentarer eller commit-meldinger.
- **Spør spilleren før partiene brukes.** `"taktikk": true` i `spillere.json` gjør at det en spiller overså, vises åpent på nett. Sett det bare når spilleren selv har sagt ja. Navn på motstandere og lenker til partier skal aldri lagres. I åpningsfeilene slår nettleseren dem opp hos chess.com når sida vises.
- **Åpningsfeil og figurer** vises bare for den som selv har sagt ja, med `"apninger": true` og `"figur"` i `spillere.json`. Vidar, Daniel og Olav har sagt ja. Figuren til en som ikke har sagt ja, skal ikke ligge i repoet.
- **Ikke endre `taktikk/egne.json`, `data/apningsfeil.json` eller `data/ratinger.json` for hånd.** Nattlige jobber på GitHub skriver dem og committer til `main`, så hent ned før du pusher.
- **Framgangen** ligger i `localStorage` hos den enkelte, under nøkkelen `sjakk-framgang-v1`. Åpningsfeil som er rettet, ligger under `sjakk-rettet-v1`, og flisene i læremodus under `sjakk-sti-v1`. Endres formatet, må gammel framgang tas vare på.
- **Kjør `python3 verktoy/ny_versjon.py` før du pusher endringer i `css/`, `js/` eller `ikoner.svg`.** Ellers kan nettleseren blande nye og gamle filer i ti minutter, og sida blir blank.
- Endringer pushes rett til `main`, uten pull request.
- Skriv en linje øverst i [CHANGELOG.md](CHANGELOG.md) når noe endres for dem som bruker sida.

## Sluttspill

- Én guide svarer på ett spørsmål: hvordan vinne eller hvordan sikre remis i et bestemt oppsett. Skill mellom oppsett som krever ulike planer, for eksempel sentrumsbonde og randbonde. Legg kortene fra enklest til vanskeligst.
- Samle guidene etter hvilke brikker som er igjen. Vis store brikkesymboler i en sammenleggbar overskrift, med angriperens brikker først, og et nærbilde av oppsettet på 3D-brettet. Under hver brikkegruppe står «Hvordan vinne» og «Hvordan holde remis» som vanlige underoverskrifter der det finnes guider. List opp variantene under riktig mål, for eksempel «Sentrumsbonde» og «Randbonde». Bruk den selvtegnede SVG-pokalen fra `ikoner.svg` ved «Hvordan vinne». Gi hver lenke et lesbart navn som sier både målet og oppsettet.
- Vis brikkene som symboler over overskriften i guiden, i samme rekkefølge som på kortet.
- Brikkegruppene har faste bokstaver fra A og oppover. I guidekodene betyr `.1` vinst og `.2` remis. Selve underoverskriftene viser bare målet med ord. Gi hver guide et fast nummer innenfor underoverskriften, som `A.1.1` for vinst med sentrumsbonde. Bruk samme kode i lista og i guideoverskriften. Behold kodene når nye guider legges til.
- Gi hver guide vanskelighetsgrad `lett`, `middels` eller `vanskelig` i `data-niva` på lenka i lista. Vurder hvor mange valg spilleren må holde rede på. Filteret viser matchende guider, og mestringsbaren teller bare guidene som vises.
- Legg nye guider inn i lista med `verktoy/legg_til_sluttspill.py`. Kontroller først utgangspunktet, målet, hvert trekk i eksemplet og øvingen mot tabellbasen (`tablebase.lichess.ovh`, inntil sju brikker). En stilling som skal være vunnet eller remis, må være det hele veien. Ikke lag guider der løsningen bare er å ta en brikke som står i slag.
- Hver guide har en avhuking for «mestret» til venstre, med grå hake som blir grønn og lagres i nettleseren. Den samme avhukingen står under tittelen i guiden. Hver brikkegruppe har en framdriftsbar i overskriften. Vis antall som skjermlesertekst.
- **Lær spilleren å finne trekket.** Start alle guider med `Utgangspunkt` til venstre og `Mål` til høyre i `.sluttspill-par`. På smale skjermer står de etter hverandre. Teksten står over brettet i begge, og det er ingen innledning før `Utgangspunkt`. Skriv først hvilken farge spilleren har, hvem som trekker, hva hver side har igjen, og hva som er problemet. Avslutt med et spørsmål, og røp ikke løsningen. Under `Mål` står det hva spilleren har oppnådd og hvorfor det holder. Forklar deretter hvilket svar som virker når motstanderen trekker, og bruk det til å utlede trekket vi må spille nå. Spør for eksempel: «Hvor må kongen stå nå for å kunne ta opposisjonen hvis motstanderen går til en av sidene?»
- **La brettet vise forskjellen.** Marker feltene som avgjør, og bruk korte, interaktive eksempler til å vise at regelen virker. Vis begge svarene når motstanderen har to naturlige valg og forskjellen forklarer trekket. Bruk teksten til å si hva spilleren skal legge merke til og hvorfor det avgjør. Ta med fallgruver som endrer valget, som patt når bonden nærmer seg forvandling. Før du kaller guiden ferdig, sjekk at spilleren kan bruke prinsippet til å finne et trekk i en lignende stilling.
- Bruk fargerike metaforer der de gjør planen lettere å se. Velg gjerne et etablert uttrykk og forklar også konkret hva brikkene gjør. Når du holder over uttrykket eller fokuserer på det med tastaturet, skal metaforen vises i brettet. Et trykk skal virke på mobil. «Legger en rød løper» viser veien kongen sikrer for bonden. Legg knappen med `data-metafor` i figurteksten. Løperen på gulvet skrives `Le6e8`.
- **Tegn selve metaforen, ikke piler og sirkler.** Sier teksten mur, skal leseren se en mur. Bildene ligger i `js/metaforer.js` og skrives `navn:felter`, for eksempel `mur:a5-h5`, `kvadrat:d4-g7` og `mine:d5,e4`. `-` skiller endene eller hjørnene, `,` skiller felter. Vanlige tegn fra `data-tegn` kan stå ved siden av, med mellomrom imellom. Et tall først sier hvor mange trekk som er spilt når bildet vises, og ` | ` skiller flere bilder som spilles etter hverandre: `1 gjerde:a6-h6 | 2 gjerde:a7-h7`. Trenger du et nytt bilde, legg det til i `BILDER`. Brikkene må synes, så legg bare bildet i `FORAN` når det må ligge over dem. Ha én metafor i hver figur.
- **Ord som viser til brettet, peker på det.** I `Utgangspunkt` og `Mål` er «en løper mer», «kongen din» og «b7» knapper som setter ring rundt brikkene eller feltene når du holder over eller trykker: `<button class="metafor" type="button" data-metafor="Ge4" aria-pressed="false">en løper mer</button>`. Flere felter skilles med mellomrom: `Gd5 Ge4`. Hold knappeteksten kort, for den kan ikke deles over to linjer.
- Bruk guiden som læremodus. Avslutt med en kontrollert øvingsstilling på Lichess som passer målet. For maskinspill velges nivå 8 i Lichess-dialogen. Bruk gjerne de la Villas sluttspillbok som faglig bakgrunn og skriv forklaringer og velg eksempler selv. Bokreferansen hører ikke hjemme på nettsiden.

## Hva som ligger hvor

| Fil | Hva den gjør |
|---|---|
| `index.html`, `js/app.js` | Forsida, listene for hver fase, og treningsmodus for åpningene |
| `js/sti.js` | Læremodus for åpningene: flisene, rekkefølgen og hva du har gjort. Øvinga i dem ligger i `js/app.js` |
| `js/utforsk.js` | Utforsk for åpningene |
| `js/pgn.js`, `repertoar/` | Leser åpningene, som er PGN-filer |
| `js/valg.js`, `repertoar/valg.json`, `merker/` | Åpningene du velger mellom i lista, og merket til hver. Merket vises også i læremodus, Utforsk, treningsmodus og åpningsfeilene, men aldri før trekkene har avgjort linja |
| `js/stillingsvindu.js` | Minibrettet når du holder over et trekk i lista |
| `js/lapper.js` | Lappene og pilene på brettet: ideer, trusler og feiltrekk |
| `js/prinsipper.js`, `prinsipper/` | Knappene med prinsippene under Åpningsspill, og artiklene |
| `apninger/` | Artikkelen om hver åpning, én fil for hver `id` i `repertoar/valg.json` |
| `sluttspill/` | Sluttspillguidene, med samme interaktive brett som prinsippartiklene |
| `js/knapperad.js` | Knappene over brettet, like i begge moduser |
| `repertoar/feiltrekk/` | Hva som er galt med trekkene vi ikke spiller. `tekster.json` skrives for hånd, resten lages av `verktoy/lag_feiltrekk.py` |
| `taktikk.html`, `js/taktikk.js` | Taktikksida og treningsmodus for taktikk |
| `js/taktikklaer.js` | Læremodus for taktikk |
| `js/oppgaver.js`, `js/taktikkliste.js` | Henter og velger oppgaver, og viser taktikklista under Midtspill |
| `taktikk/` | Veiledningen til temaene, oppgavene fra Lichess og oppgavene fra egne partier |
| `strategi.html`, `js/strategi.js`, `js/strategiliste.js`, `strategi/` | Øving på planer, lista under Midtspill, og læresidene og stillingene |
| `js/brett.js` | Brettet og det modusene deler |
| `js/minibrett.js` | De små brettene i listene og eksemplene i artiklene |
| `js/figurer.js` | Figurene på forsida og på knappene med prinsippene |
| `js/feil.js`, `data/apningsfeil.json` | Åpningsfeil: figurene under prinsippene, og partiene bak hver av dem. Gjennomgangen er treningsmodus i `js/app.js`, på `#feil/vidar` |
| `avatarer/` | Figurene av oss, laget av `verktoy/lag_avatarer.py` |
| `js/framgang.js` | Hva du kan, og når det kommer igjen |
| `js/rating.js`, `data/` | Ratinggrafen |
| `js/statistikk.js` | Besøkstall med GoatCounter |
| `verktoy/`, `.github/workflows/` | Skriptene som henter ratinger og lager oppgaver, og jobbene som kjører dem |
