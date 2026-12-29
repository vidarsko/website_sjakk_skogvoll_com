# Design

Nettstedet har sitt eget utseende. Det følger ikke designsystemene på Vidars andre sider.

## Form

- **Motivet** er tre bønder, der de ytterste heller. Det brukes i logoen, i favikonet og på forsida, ikke som pynt ellers. Favikonet er tegnet i `favikon.svg`; `favicon.ico` og `apple-touch-icon.png` er laget av den og må lages på nytt når den endres.
- **Fargene** ligger som variabler øverst i `css/style.css`, i lys og mørk utgave. Bruk dem, og legg ikke til fargekoder andre steder. Hver farge har én betydning: plomme er klubben, smørgult er det viktigste du kan gjøre på sida, grønt er riktig og rødt er feil. På brettet er rødt en trussel og grønt vår egen idé (`--tegn-trussel` og `--tegn-idé`), og trusler er alltid stiplet, så de kan skilles uten farge. Alle piler har en lys kant (`--tegn-kant`), så de synes på de mørke rutene.
- **Hver spiller har sin faste farge** i grafer (`--spiller-1` til `--spiller-3`), etter rekkefølgen i `spillere.json`. De er valgt så fargeblinde kan skille dem. Skriv alltid navnet ved siden av fargen.
- **Skrifta** er Bricolage Grotesque, som ligger i `font/`.
- **Formene** er rette: 4 px hjørner på knapper, linjer i stedet for bokser, ingen skygger.
- **Knapper har ikon, ikke tekst.** Navnet på handlingen står i `aria-label` og `title`. Unntakene er valgene over ratinggrafen og over brettet i treningsmodus, og de store valgknappene (`.storknapp`), som har både ikon og tekst.
- **Forsida har tre store knapper**: åpningsspill, midtspill og sluttspill. Det som ligger under dem, vises først når man trykker.
- **Alt vi øver på, har læremodus og treningsmodus**, valgt med to store knapper. Læremodus er til å snakke sammen over et brett, så den skal være rolig og oversiktlig og aldri rette på noen.
- **Hver åpning har sitt eget ikon** i lista.
- **Ingenting hopper.** Felt der teksten skifter, har fast høyde.

## Ikoner

**Aldri emoji**, verken i knapper, tekst eller pynt. Det gjelder også tegn som ser ut som ikoner (✓, ▶, ←).

**Knapper får egne vektorikoner, tegnet etter denne malen.** Ikke hent ikoner fra et bibliotek. Alle ligger som `<symbol>` i `ikoner.svg`:

- Rute på 24 × 24, med minst 2 enheter luft til kanten på hver side.
- Strek på 2, med runde ender og hjørner. Ingen fyll.
- **Ett fylt bondehode i hvert ikon**: en sirkel med radius 2,5 og klassen `hode`. Det er kjennetegnet som binder settet sammen.
- Bare `currentColor`, så ikonet følger teksten i lyst og mørkt.
- **Fyll og strek står som attributter på hvert `<symbol>` og hvert bondehode**, aldri i en `<style>` i `ikoner.svg`. Safari bruker ikke den stilen når ikonet hentes med `<use>`, og da blir ikonene svarte klumper.
- Så få streker at det kan leses i 24 px.

Mal for et nytt ikon:

```svg
<symbol fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" id="navn" viewBox="0 0 24 24"><circle class="hode" fill="currentColor" stroke="none" cx="12" cy="6" r="2.5"/><path d="…"/></symbol>
```

Slik brukes det:

```html
<button class="knapp bareikon" aria-label="Øv" title="Øv"><svg class="ikon" aria-hidden="true"><use href="ikoner.svg#ov"/></svg></button>
```

En knapp må ha `aria-label` og `title`, siden den bare har ikon.
