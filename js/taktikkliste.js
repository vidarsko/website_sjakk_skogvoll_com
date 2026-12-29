// Taktikklista på forsida.
import { hentValg, status } from './oppgaver.js';

const liste = document.getElementById('taktikkliste');

function rad(v) {
  const { prøvd, antall, klare } = status(v);
  const navn = document.createElement('h3');
  navn.textContent = v.navn;
  const tekst = document.createElement('p');
  tekst.textContent = `${prøvd} av ${antall} prøvd${klare ? `, ${klare} å repetere` : ''}`;
  const div = document.createElement('div');
  div.append(navn, tekst);
  const lenke = document.createElement('a');
  lenke.className = 'rad';
  lenke.href = `taktikk.html#${v.id}`;
  lenke.append(div);
  const li = document.createElement('li');
  li.append(lenke);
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
