// Strategilista under Midtspill.
import { Chess } from '../vendor/chess.js';
import { minibrett } from './minibrett.js?v=20261230-122715';
import * as framgang from './framgang.js?v=20261230-122715';

const TEMAER = ['bondekjeden'];
const liste = document.getElementById('strategiliste');

async function rad(id) {
  const svar = await fetch(`strategi/${id}.json`, { cache: 'no-cache' });
  if (!svar.ok) throw new Error(`Fant ikke ${id}`);
  const { navn, stillinger } = await svar.json();
  const spill = new Chess();
  for (const san of stillinger[0].trekk.split(' ')) spill.move(san);
  const h3 = document.createElement('h3');
  h3.textContent = navn;
  const p = document.createElement('p');
  p.textContent = `${stillinger.filter((s) => framgang.sett(`strategi|${id}|${s.id}`)).length} av ${stillinger.length} prøvd`;
  const div = document.createElement('div');
  div.append(h3, p);
  const valg = document.createElement('span');
  valg.className = 'radvalg';
  for (const [ord, href] of [['Lær', `#strategi/${id}`], ['Øv', `strategi.html#${id}/velg`]]) {
    const a = document.createElement('a');
    a.className = 'knapp';
    a.href = href;
    a.textContent = ord;
    a.setAttribute('aria-label', `${ord}: ${navn}`);
    valg.append(a);
  }
  const li = document.createElement('li');
  li.className = 'rad';
  li.append(minibrett(spill.fen(), 'w'), div, valg);
  return li;
}

try {
  liste.replaceChildren(...await Promise.all(TEMAER.map(rad)));
} catch {
  liste.textContent = 'Strategiene kunne ikke lastes.';
}
