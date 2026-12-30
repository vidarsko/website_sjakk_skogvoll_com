// Taktikklista på forsida.
import { minibrett } from './minibrett.js?v=20261230-110352';
import { hentValg, status } from './oppgaver.js?v=20261230-110352';

const liste = document.getElementById('taktikkliste');

function rad(v) {
  const { prøvd, antall, klare } = status(v);
  const navn = document.createElement('h3');
  navn.textContent = v.navn;
  const tekst = document.createElement('p');
  tekst.textContent = `${prøvd} av ${antall} prøvd${klare ? `, ${klare} å repetere` : ''}`;
  const div = document.createElement('div');
  div.append(navn, tekst);
  const li = document.createElement('li');
  li.className = 'rad';
  const valg = document.createElement('span');
  valg.className = 'radvalg';
  for (const [ord, vei] of [['Lær', 'laer'], ['Øv', 'ov']]) {
    const a = document.createElement('a');
    a.className = 'knapp';
    a.href = `taktikk.html#${v.id}/${vei}`;
    a.textContent = ord;
    a.setAttribute('aria-label', `${ord}: ${v.navn}`);
    valg.append(a);
  }
  const fen = v.eksempel?.fen ?? v.oppgaver[0].fen;
  li.append(minibrett(fen, 'w'), div, valg);
  return li;
}

try {
  const valg = await hentValg();
  liste.replaceChildren(...valg.map(rad));
} catch {
  liste.textContent = 'Taktikkoppgavene kunne ikke lastes.';
}

// Nettleseren kan vise forsida fra minnet når du går tilbake. Da er tallene gamle.
addEventListener('pageshow', (h) => { if (h.persisted) location.reload(); });
