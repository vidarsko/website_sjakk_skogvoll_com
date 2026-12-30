# 3 svake bønder

Nettsida til sjakklubben 3 svake bønder, på sjakk.skogvoll.com. Klubben øver på åpninger og taktikk her, og ser på sine egne partier. Tekst på sida er på norsk (bokmål).

- **Repoet er offentlig, og alt på `main` er på nett etter et minutt eller to.** Ikke legg inn noe som ikke kan stå åpent.
- **Sida skal være minst mulig finnbar.** Alle HTML-filer har `<meta name="robots">` med `noindex`, også nye. Ikke steng søkemotorene ute fra HTML-sidene i `robots.txt`, for da ser de ikke `noindex`.
- **Rene filer, ingen byggesteg.** HTML, CSS og JavaScript-moduler. Biblioteker ligger i `vendor/` og endres ikke.
- **Les [DESIGN.md](DESIGN.md) før du endrer utseendet.** Særlig: aldri emoji, ikoner er bare til knapper, og svar på de fire spørsmålene øverst der før du legger til noe nytt.
- **Nye åpninger** legges til slik [README.md](README.md) viser. Ikke finn på trekk eller forklaringer uten å si fra om at de må sjekkes.
- **Ideer, trusler og feiltrekk** skrives slik README viser: korte lapper på brettet, utdyping til høyre. Er et repertoar endret, kjører du `verktoy/lag_feiltrekk.py` på nytt, skriver det som mangler i `tekster.json`, og kjører `verktoy/sjekk_repertoar.py --motor` til den er uten feil.
- **Alt øvingsstoff skal ha en læremodus og en treningsmodus.** Læremodus brukes når klubben møtes og snakker sammen, treningsmodus er drill alene. Se [README.md](README.md).
- **Taktikkoppgavene** skrives ikke for hånd. Kjør `verktoy/lag_oppgaver.py`, og sjekk nye eksempler i `taktikk/temaer.json` med Stockfish.
- **Spør spilleren før partiene brukes.** `"taktikk": true` i `spillere.json` gjør at det en spiller overså, vises åpent på nett. Sett det bare når spilleren selv har sagt ja. Navn på motstandere og lenker til partier skal aldri lagres. I åpningsfeilene slår nettleseren dem opp hos chess.com når sida vises.
- **Åpningsfeil og figurer** vises bare for den som selv har sagt ja, med `"apninger": true` og `"figur"` i `spillere.json`. Vidar, Daniel og Olav har sagt ja. Figuren til en som ikke har sagt ja, skal ikke ligge i repoet.
- **Ikke endre `taktikk/egne.json`, `data/apningsfeil.json` eller `data/ratinger.json` for hånd.** Nattlige jobber på GitHub skriver dem og committer til `main`, så hent ned før du pusher.
- **Framgangen** ligger i `localStorage` hos den enkelte, under nøkkelen `sjakk-framgang-v1`. Endres formatet, må gammel framgang tas vare på.
- **Kjør `python3 verktoy/ny_versjon.py` før du pusher endringer i `css/`, `js/` eller `ikoner.svg`.** Ellers kan nettleseren blande nye og gamle filer i ti minutter, og sida blir blank.
- Endringer pushes rett til `main`, uten pull request.
- Skriv en linje øverst i [CHANGELOG.md](CHANGELOG.md) når noe endres for dem som bruker sida.

## Hva som ligger hvor

| Fil | Hva den gjør |
|---|---|
| `index.html`, `js/app.js` | Forsida, listene for hver fase, og treningsmodus for åpningene |
| `js/laer.js` | Læremodus for åpningene |
| `js/pgn.js`, `repertoar/` | Leser åpningene, som er PGN-filer |
| `js/lapper.js` | Lappene og pilene på brettet: ideer, trusler og feiltrekk |
| `js/prinsipper.js`, `prinsipper/` | Knappene med prinsippene under Åpningsspill, og artiklene |
| `js/knapperad.js` | Knappene over brettet, like i begge moduser |
| `repertoar/feiltrekk/` | Hva som er galt med trekkene vi ikke spiller. `tekster.json` skrives for hånd, resten lages av `verktoy/lag_feiltrekk.py` |
| `taktikk.html`, `js/taktikk.js` | Taktikksida og treningsmodus for taktikk |
| `js/taktikklaer.js` | Læremodus for taktikk |
| `js/oppgaver.js`, `js/taktikkliste.js` | Henter og velger oppgaver, og viser taktikklista under Midtspill |
| `taktikk/` | Veiledningen til temaene, oppgavene fra Lichess og oppgavene fra egne partier |
| `js/brett.js` | Brettet og det modusene deler |
| `js/minibrett.js` | De små brettene i listene og eksemplene i artiklene |
| `js/figurer.js` | Figurene på forsida og på knappene med prinsippene |
| `js/feil.js`, `data/apningsfeil.json` | Åpningsfeil: figurene under prinsippene, og partiene bak hver av dem. Gjennomgangen er treningsmodus i `js/app.js`, på `#feil/vidar` |
| `avatarer/` | Figurene av oss, laget av `verktoy/lag_avatarer.py` |
| `js/framgang.js` | Hva du kan, og når det kommer igjen |
| `js/rating.js`, `data/` | Ratinggrafen |
| `js/statistikk.js` | Besøkstall med GoatCounter |
| `verktoy/`, `.github/workflows/` | Skriptene som henter ratinger og lager oppgaver, og jobbene som kjører dem |
