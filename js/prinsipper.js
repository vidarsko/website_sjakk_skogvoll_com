// Prinsippene våre: knappene øverst under Åpningsspill, og en artikkel til hvert.
// Artiklene ligger i prinsipper/. En <figure> har trekkene fram til stillingen i data-trekk, eller en stilling
// i data-fen. data-tegn er piler og ringer, og data-side="b" snur brettet.
import { Chess } from '../vendor/chess.js';
import { $ } from './brett.js?v=20261229-214326';
import { tegnBrett } from './figurer.js?v=20261229-214326';
import { figurbrett } from './minibrett.js?v=20261229-214326';

export const PRINSIPPER = { sentrum: 'Hold sentrum', brikkene: 'Få ut brikkene', kongen: 'Kongen i sikkerhet', gratis: 'Ikke gi bort noe', utfordre: 'Utfordre sentrum' };

// Figurene på knappene. Reglene for dem står i js/figurer.js.
const FIGURER = {
  sentrum: ['8/8/8/8/3PP3/8/8/8', { utsnitt: 'c3-f6', lys: 'd4 e4 d5 e5' }],
  brikkene: ['8/8/8/8/5B2/2N5/8/8', { utsnitt: 'b1-f5', pil: 'b1c3 c1f4' }],
  kongen: ['8/8/8/8/8/8/5PPP/5RK1', { utsnitt: 'e1-h4', dreining: -.3, størrelse: 1.15 }],
  gratis: ['8/8/8/3p4/4Q3/8/8/8', { utsnitt: 'c3-f6', pil: 'd5e4', veltet: 'e4' }],
  utfordre: ['8/8/8/2p5/3PP3/8/8/8', { utsnitt: 'c3-f6', pil: 'c5d4' }],
};

export function tegnPrinsipper() {
  $('prinsipper').replaceChildren(...Object.entries(PRINSIPPER).map(([id, navn]) => {
    const a = document.createElement('a');
    a.href = `#prinsipp/${id}`;
    a.append(tegnBrett(FIGURER[id][0], { dreining: .3, størrelse: 1.4, ...FIGURER[id][1] }), navn);
    return a;
  }));
}

// Trekkene under et eksempel er knapper. Hold over, eller bruk tab, for å se stillingen etter trekket. Et trykk
// låser den, så det virker på mobil også, og et trykk til går tilbake til eksemplet. Pilene hører til slutten.
function tegnFigur(figur) {
  const { fen, trekk, tegn, side = 'w' } = figur.dataset;
  const spill = new Chess(fen || undefined, { skipValidation: true });
  if (!trekk) { figur.prepend(figurbrett(spill.fen(), side, tegn)); return; }
  const linje = trekk.split(' ').map((san) => { const t = spill.move(san); return { san, fen: spill.fen(), siste: [t.from, t.to] }; });
  const slutt = linje.length - 1;
  const p = document.createElement('p');
  p.className = 'notasjon';
  let låst = slutt;
  const vis = (i) => {
    figur.querySelector('svg')?.remove();
    figur.prepend(figurbrett(linje[i].fen, side, i === slutt ? tegn : '', linje[i].siste));
    knapper.forEach((k, n) => k.setAttribute('aria-pressed', n === i));
  };
  const knapper = linje.map(({ san }, i) => {
    const k = document.createElement('button');
    k.textContent = san;
    k.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') vis(i); });
    k.addEventListener('focus', () => { if (k.matches(':focus-visible')) vis(i); });
    k.addEventListener('blur', () => vis(låst));
    k.addEventListener('click', () => { låst = låst === i ? slutt : i; vis(låst); });
    return k;
  });
  p.addEventListener('pointerleave', () => vis(låst));
  for (let i = 0; i < linje.length; i += 2) {
    const par = document.createElement('span');
    par.append(`${i / 2 + 1}.`, ...knapper.slice(i, i + 2));
    p.append(par);
  }
  figur.querySelector('figcaption').prepend(p);
  vis(slutt);
}

export async function åpnePrinsipp(id) {
  const adresse = location.hash;
  const nøkler = Object.keys(PRINSIPPER);
  const neste = nøkler[(nøkler.indexOf(id) + 1) % nøkler.length];
  $('artikkeltittel').textContent = PRINSIPPER[id];
  $('artikkeltekst').replaceChildren();
  $('nesteartikkel').hidden = true;
  let tekst = '<p>Artikkelen kunne ikke lastes. Prøv igjen om litt.</p>';
  try {
    const svar = await fetch(`prinsipper/${id}.html`, { cache: 'no-cache' });
    if (svar.ok) tekst = await svar.text();
  } catch { /* uten nett */ }
  if (location.hash !== adresse) return;
  $('artikkeltekst').innerHTML = tekst;
  for (const figur of $('artikkeltekst').querySelectorAll('figure')) tegnFigur(figur);
  $('nesteartikkel').textContent = `Neste: ${PRINSIPPER[neste]}`;
  $('nesteartikkel').href = `#prinsipp/${neste}`;
  $('nesteartikkel').hidden = false;
}
