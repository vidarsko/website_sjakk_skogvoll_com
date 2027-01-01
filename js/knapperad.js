// Knappene over brettet. Raden er den samme i læremodus, Utforsk og treningsmodus. Det som ikke gjelder nå, er låst.
const NAVN = { fasit: 'Riktig trekk', ideer: 'Trusler og ideer', auto: 'Automatisk neste', lær: 'Åpne i Utforsk', lichess: 'Åpne i Lichess' };
const knapp = (navn) => document.querySelector(`#knapperad [data-knapp="${navn}"]`);

let handlinger = {};

// tilstand: { fasit: { på, låst } … }. Låst er grunnen, som vises når du holder over knappen.
export function settKnapper(tilstand, nyeHandlinger) {
  handlinger = nyeHandlinger;
  for (const navn in NAVN) {
    const { på, låst, navn: tittel = NAVN[navn] } = tilstand[navn] ?? {};
    const k = knapp(navn);
    k.setAttribute('aria-disabled', String(Boolean(låst)));
    if (på === undefined) k.removeAttribute('aria-pressed'); else k.setAttribute('aria-pressed', String(på && !låst));
    k.dataset.tips = låst ? `${tittel}: ${låst}` : tittel;
    k.setAttribute('aria-label', k.dataset.tips);
  }
}

for (const navn in NAVN) knapp(navn).onclick = (h) => { if (h.currentTarget.getAttribute('aria-disabled') !== 'true') handlinger[navn]?.(); };

// Hele linja blir med til Lichess, og brettet der åpner i samme stilling. trekk er alle trekkene fra start,
// og nr er hvor mange av dem som er spilt i stillingen du ser på.
export function åpneLichess(trekk, nr, side) {
  const linje = trekk.map((t) => encodeURIComponent(t.san)).join('_');
  const farge = `?color=${side === 'w' ? 'white' : 'black'}`;
  window.open(`https://lichess.org/analysis/${linje ? `pgn/${linje}${farge}#${nr}` : `standard${farge}`}`, '_blank', 'noopener');
}
