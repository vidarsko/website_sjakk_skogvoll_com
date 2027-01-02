# Design

Nettstedet har sitt eget utseende. Det følger ikke designsystemene på Vidars andre sider.

Formspråket er trykt sjakk: diagrammer med tynn ramme, trekk skrevet som i en sjakkbok, og et partiskjema med linjer.

## Før du legger til noe

Fire spørsmål, i denne rekkefølgen:

1. **Hva gjør det her?** Ikke legg til noe fordi nettsteder pleier å ha det. Sida har for eksempel ingen meny i toppen, for forsida og lenka tilbake gjør jobben.
2. **Står det allerede et sted?** Si hver ting én gang.
3. **Ser det ut som en mal?** Dette skal vi ikke ha: farget strek langs kanten av en rad eller boks, runde kort med skygge, knapper med tykk kant, bokser rundt valg, store nøkkeltall med liten endring under, pynteikoner, pil etter titler, og ros eller slagord i meldinger.
4. **Er det bedre enn det som er der?** Sett det gamle og det nye ved siden av hverandre, på stor skjerm og på mobil, i lyst og mørkt. Brettet skal ikke bli mindre, og svaret på et trekk skal synes uten å bla.

## Hierarki og nærhet

- **Teksten går bare nedover** i størrelse og vekt inni en del. 32 er sidetittel, 20 er overskrift og melding, 18 er navnet på en rad, 16 er tekst og 14–15 er støtte. Overskrifter har vekt 800, knapper og navn på rader 700.
- **To tekstfarger:** `--tekst` og `--dempet`. Andre farger på tekst betyr noe.
- **Det som hører sammen, står sammen.** Knappene som blar i trekkene, står ved trekkene. Telleren står på framdriften. Valgene for grafen står ved overskrifta til grafen.
- **Like valg ser like ut.** Lær, Utforsk og Øv er likeverdige og har samme knapp.
- **Det som ikke har innhold ennå, er dempet** og ikke en lenke.
- **Ingenting hopper.** Felt der teksten skifter, har fast høyde. En knapp flytter aldri sida, og et bytte av visning skjer på samme plass.
- **Knappen sier hva som er sant nå.** Skifter tilstanden, skifter knappen også.
- **Tilbake betyr dit du var**, til samme sted i lista. Et valg på sida er ikke et nytt sted å gå tilbake til.

## Farger og skrift

- **Fargene** ligger som variabler øverst i `css/style.css`, i lys og mørk utgave. Bruk dem, og legg ikke til fargekoder andre steder. Hver farge har én betydning: plomme er klubben og den fylte knappen, smørgult er bøndene, det siste trekket og gull for det som er gjort uten feil (`--gull` i framdriften, der streken er tynn), grønt er riktig og rødt er feil.
- **På brettet** er rødt en trussel og grønt vår egen idé (`--tegn-trussel` og `--tegn-idé`), og trusler er alltid stiplet, så de kan skilles uten farge. Pilene er gjennomsiktige og uten kant, så brikkene under synes.
- **Riktig og feil** sies alltid med tegn, ord og farge samtidig.
- **Hver spiller har sin faste farge** i grafer (`--spiller-1` til `--spiller-3`), etter rekkefølgen i `spillere.json`. De er valgt så fargeblinde kan skille dem. Skriv alltid navnet ved siden av fargen.
- **Skrifta** er Nunito, som ligger i `font/`.

## Delene

- **Knapper** er 44 px høye med 4 px hjørner. Fylt er bare for steget som fører øvinga videre. Alt annet har strek. Alle tilstander er tegnet: vanlig, over, trykket, fokus og av.
- **Knapper har ord.** Bare ikon er greit når tegnet er kjent (tilbake, fram, til start, lyst eller mørkt), og i knapperaden over brettet. Da trengs `aria-label` og `data-tips`, som viser navnet for mus og tastatur.
- **Knapper som gjør det samme i hver sin retning**, sitter i samme ramme (`.verktøy`).
- **Knapperaden over brettet** har de samme knappene i samme rekkefølge i læremodus, Utforsk og treningsmodus. Det som ikke gjelder nå, er låst, ikke borte, og sier hvorfor når du holder over. Øyet er riktig trekk, og «gi opp» før du har svart. Lyspæra er trusler og ideer.
- **Forklaringen står på brettet**, i lapper ved pilene, så ingen må lete fram og tilbake. Lappene er korte og litt gjennomsiktige, dekker færrest mulig brikker, og kan lukkes til en prikk. Utdypingen står til høyre.
- **Baren** i lista viser lært (lys) og mestret (mørk). Tallene vises når du holder over eller trykker.
- **Ett valg av flere i samme visning** er ord med strek under (`.valg`).
- **Rader** viser et ekte brett, navnet, trekkene og hva som gjenstår. Åpninger er gruppert etter fargen vi har.
- **Brettet** har bokstaver og tall utenfor rutene. Prikker viser hvor en brikke kan gå, slik spillere er vant til.
- **Trekkene går bortover**, i partiskjemaet med hvit over og svart under, og i valgene videre i Utforsk. Plassen nedover er til teksten.
- **Forsida og prinsippknappene har figurer**: et brett sett skrått ovenfra, med enkle, skyggelagte brikker i hvitt og plomme (`js/figurer.js`). Brikkene har samme form som bonden i logoen. På forsida er hele brettet med, og stillingen er mulig: i åpningen har én bonde på hver side flytta, i midtspillet står alt om hverandre, og i sluttspillet er det to konger og en bonde igjen. På knappene er det et utsnitt med få brikker, og smørgult viser poenget. I listene og artiklene er brettene flate.
- **Bøndene** er motivet, der de ytterste heller. De brukes i logoen, i favikonet, på forsida og i treningsmodus, der den svakeste faller når du bommer. Sammen med figurene av oss er de det eneste lekne, og de sier aldri noe som ikke også står med ord. Favikonet er tegnet i `favikon.svg`; `favicon.ico` og `apple-touch-icon.png` er laget av den og må lages på nytt når den endres.
- **Merkene** (`merker/*.svg`) er tegninger av ting og flagg i samme strek som figurene av oss: mørk kontur, hvit kant utenfor, flate farger. De må kunne kjennes igjen på 24 piksler, og navnet står alltid ved siden av. Hold over et merke for å se hvorfor det er valgt. I partiskjemaet og menyen står merket ved trekket som avgjør åpningen, som d4 i skotsk.
- **Figurene av oss** er bønder med ansikt, fra mørbanka til flosshatt. De viser hvor mange åpningstrekk som var riktige, og tallet står alltid under. Baren går fra rød til grønn. Hodet alene står ved enden av linja i ratinggrafen.
- **Alle åpninger** går over hele bredden øverst, så den er framhevet. Under står hvit og svart i hver sin kolonne.
- **`?` foran et trekk** i Utforsk er en vanlig feil av motstanderen. Det står i lista, i partiskjemaet og i tittelen, i rødt. De feilene står sist i lista.
- **Grå piler** i Utforsk er alt motstanderen kan svare. Øyet slår dem av og på, som vårt eget trekk.
- **Flisene i læremodus** går fra venstre mot høyre, med Lær og Test annenhver gang. Den fylte fører deg videre, smørgult er en test uten feil, og de låste er dempet. Pokal, hake eller lås og ordene under sier det samme som fargen.
- **Alt vi øver på, har en modus til å snakke sammen over, og treningsmodus.** Den første heter Utforsk for åpningene og læremodus for taktikk. Den skal være rolig og oversiktlig og aldri rette på noen.

## Ikoner

**Aldri emoji**, verken i knapper, tekst eller pynt. Det gjelder også tegn som ser ut som ikoner (✓, ▶, ←).

Ikoner er til knapper, aldri til pynt. Vi tegner dem selv og henter dem ikke fra et bibliotek. Alle ligger som `<symbol>` i `ikoner.svg`:

- Rute på 20 × 20 og strek på 1,75, med runde ender og hjørner.
- Den formen folk kjenner fra før. Ikke legg noe til for å gjøre den til vår.
- Bare `currentColor`, så ikonet følger teksten i lyst og mørkt.
- **Fyll og strek står som attributter på formene**, aldri i en `<style>` i `ikoner.svg`. Safari bruker ikke den stilen når ikonet hentes med `<use>`, og da blir ikonene svarte klumper.

Mal for et nytt ikon:

```svg
<symbol id="navn" viewBox="0 0 20 20"><path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" d="…"/></symbol>
```

Slik brukes det:

```html
<button class="knapp"><svg class="ikon" aria-hidden="true"><use href="ikoner.svg#vis"/></svg>Trusler og ideer</button>
```
