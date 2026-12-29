# Design

Nettstedet har sitt eget utseende. Det følger ikke designsystemene på Vidars andre sider.

## Form

- **Motivet** er tre bønder, der de ytterste heller. Det brukes i logoen og på forsida, ikke som pynt ellers.
- **Fargene** ligger som variabler øverst i `css/style.css`, i lys og mørk utgave. Bruk dem, og legg ikke til fargekoder andre steder. Hver farge har én betydning: plomme er klubben, smørgult er det viktigste du kan gjøre på sida, grønt er riktig og rødt er feil.
- **Hver spiller har sin faste farge** i grafer (`--spiller-1` til `--spiller-3`), etter rekkefølgen i `spillere.json`. De er valgt så fargeblinde kan skille dem. Skriv alltid navnet ved siden av fargen.
- **Skrifta** er Bricolage Grotesque, som ligger i `font/`.
- **Formene** er rette: 4 px hjørner på knapper, linjer i stedet for bokser, ingen skygger.
- **Ingenting hopper.** Felt der teksten skifter, har fast høyde.

## Ikoner

**Aldri emoji**, verken i knapper, tekst eller pynt. Det gjelder også tegn som ser ut som ikoner (✓, ▶, ←).

**Knapper får egne vektorikoner, tegnet etter denne malen.** Ikke hent ikoner fra et bibliotek. Alle ligger som `<symbol>` i `ikoner.svg`:

- Rute på 24 × 24, med minst 2 enheter luft til kanten på hver side.
- Strek på 2, med runde ender og hjørner. Ingen fyll.
- **Ett fylt bondehode i hvert ikon**: en sirkel med radius 2,5 og klassen `hode`. Det er kjennetegnet som binder settet sammen.
- Bare `currentColor`, så ikonet følger teksten i lyst og mørkt.
- Så få streker at det kan leses i 24 px.

Mal for et nytt ikon:

```svg
<symbol id="navn" viewBox="0 0 24 24"><circle class="hode" cx="12" cy="6" r="2.5"/><path d="…"/></symbol>
```

Slik brukes det:

```html
<button class="knapp">Øv<svg class="ikon" aria-hidden="true"><use href="ikoner.svg#ov"/></svg></button>
```

En knapp med bare ikon må ha `aria-label` og `title`.
