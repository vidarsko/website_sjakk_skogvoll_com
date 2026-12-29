// Felles for læremodus og treningsmodus: brettet, hjelpen og trekklista.
import { Chess } from '../vendor/chess.js';
import { Chessboard } from '../vendor/cm-chessboard/src/Chessboard.js';
import { Markers, MARKER_TYPE } from '../vendor/cm-chessboard/src/extensions/markers/Markers.js';
import { Arrows } from '../vendor/cm-chessboard/src/extensions/arrows/Arrows.js';
import { Accessibility } from '../vendor/cm-chessboard/src/extensions/accessibility/Accessibility.js';

export const $ = (id) => document.getElementById(id);
export const vent = (ms) => new Promise((r) => setTimeout(r, ms));
export const START = new Chess().fen();

// Norske brikkebokstaver: konge, dronning, tårn, løper, springer.
export const norsk = (san) => san.replace(/[KQRBN]/g, (b) => ({ K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' })[b]);

// Tegner en bredere, lys pil under hver pil, så den synes på mørke ruter. Ikke bruk CSS-filter til dette: Safari er ustø på det i SVG.
class PilerMedKant extends Arrows {
  drawArrow(pil, nr) {
    super.drawArrow(pil, nr);
    const gruppe = this.arrowGroup.lastChild;
    const kant = gruppe.cloneNode(true);
    kant.setAttribute('class', 'arrow arrow-kant');
    kant.removeAttribute('data-arrow');
    const hode = kant.querySelector('marker');
    const linje = kant.querySelector('line');
    const bredde = parseFloat(linje.getAttribute('stroke-width'));
    const ny = bredde * 1.6;
    // Hodet skaleres med linja, så det må ned igjen for å bli like stort som originalen.
    hode.id += '-kant';
    hode.setAttribute('markerWidth', this.props.headSize * bredde / ny);
    hode.setAttribute('markerHeight', this.props.headSize * bredde / ny);
    linje.setAttribute('stroke-width', `${ny}px`);
    linje.setAttribute('marker-end', `url(#${hode.id})`);
    this.arrowGroup.insertBefore(kant, gruppe);
  }
}
const PIL = { trussel: { class: 'arrow-trussel' }, idé: { class: 'arrow-idé' } };
const RING = { trussel: { class: 'marker-trussel', slice: 'markerCircle' }, idé: { class: 'marker-idé', slice: 'markerCircle' } };

let brett = null;
export function hentBrett() {
  brett ??= new Chessboard($('brett'), {
    position: START,
    assetsUrl: 'vendor/cm-chessboard/assets/',
    style: { pieces: { file: 'pieces/standard.svg' }, animationDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 250 },
    extensions: [
      { class: Markers, props: { autoMarkers: MARKER_TYPE.square } },
      { class: PilerMedKant },
      { class: Accessibility, props: { language: 'en', brailleNotationInAlt: false, movePieceForm: false, boardAsTable: false, piecesAsList: false, keyboardMoveInput: true, visuallyHidden: true } },
    ],
  });
  return brett;
}

export function svg(href, klasse) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const bruk = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  bruk.setAttribute('href', href);
  el.setAttribute('class', klasse);
  el.setAttribute('aria-hidden', 'true');
  el.append(bruk);
  return el;
}

export function merkTrekk(t) {
  brett.removeMarkers();
  if (!t) return;
  brett.addMarker(MARKER_TYPE.square, t.fra);
  brett.addMarker(MARKER_TYPE.square, t.til);
}

// ---------- Trusler og ideer ----------

export function fjernTegninger() {
  for (const slag of ['trussel', 'idé']) { brett.removeArrows(PIL[slag]); brett.removeMarkers(RING[slag]); }
}

export function tegnHjelp(hjelp, liste) {
  liste.replaceChildren(...hjelp.deler.flatMap(({ navn, tekst }) => {
    const dt = document.createElement('dt');
    dt.textContent = navn;
    dt.className = navn === 'Trussel' ? 'trussel' : 'idé';
    const dd = document.createElement('dd');
    dd.textContent = tekst;
    return [dt, dd];
  }));
  for (const p of hjelp.piler) brett.addArrow(PIL[p.trussel ? 'trussel' : 'idé'], p.fra, p.til);
  for (const f of hjelp.felt) brett.addMarker(RING[f.trussel ? 'trussel' : 'idé'], f.felt);
}
