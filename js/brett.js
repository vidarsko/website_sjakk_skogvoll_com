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

const PIL = { trussel: { class: 'arrow-trussel' }, idé: { class: 'arrow-idé' } };
const RING = { trussel: { class: 'marker-trussel', slice: 'markerCircle' }, idé: { class: 'marker-idé', slice: 'markerCircle' } };

let brett = null;
export function hentBrett() {
  brett ??= new Chessboard($('brett'), {
    position: START,
    assetsUrl: 'vendor/cm-chessboard/assets/',
    style: { borderType: 'frame', pieces: { file: 'pieces/standard.svg' }, animationDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 250 },
    extensions: [
      { class: Markers, props: { autoMarkers: MARKER_TYPE.square } },
      { class: Arrows },
      { class: Accessibility, props: { language: 'en', brailleNotationInAlt: false, movePieceForm: false, boardAsTable: false, piecesAsList: false, keyboardMoveInput: true, visuallyHidden: true } },
    ],
  });
  return brett;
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

// ---------- Det spillere venter av et brett på nett ----------

// Prikker der den valgte brikka kan gå, og ringer rundt det den kan slå.
export function prikker(spill, felt) {
  brett.removeLegalMovesMarkers();
  if (!spill) return false;
  const trekk = spill.moves({ square: felt, verbose: true });
  brett.addLegalMovesMarkers(trekk);
  return trekk.length > 0;
}

// Den som styrer brettet med tastatur, trenger pilene til å velge rute. Etter et klikk skal de bla.
let medPeker = true;
addEventListener('pointerdown', () => { medPeker = true; }, true);
addEventListener('keydown', (h) => { if (h.key === 'Tab') medPeker = false; }, true);

export function piltaster(aktiv, tilbake, fram) {
  addEventListener('keydown', (h) => {
    if (!aktiv() || h.altKey || h.ctrlKey || h.metaKey || (!medPeker && h.target.closest?.('#brett'))) return;
    if (h.key === 'ArrowLeft') tilbake(); else if (h.key === 'ArrowRight') fram(); else return;
    h.preventDefault();
    h.stopPropagation();
  }, true);
}

// Lista tegnes på nytt for hvert trekk. Fokus blir med til den nye, så den kan styres med tastatur.
export function beholdFokus(liste, tegn, reserve) {
  const hadde = liste.contains(document.activeElement);
  tegn();
  if (hadde) (liste.querySelector('[aria-current]') ?? liste.querySelector('button') ?? reserve).focus({ preventScroll: true });
}

// De tre bøndene følger med på økta. Bare pynt: meldingen sier alltid det samme med ord.
export function heia(slag) {
  const el = $('heia');
  el.dataset.slag = '';
  void el.getBoundingClientRect(); // så bevegelsen starter på nytt
  el.dataset.slag = slag;
}

// Ett felt for hver linje eller oppgave i økta. Tallene hentes fra <progress>, som skjermlesere bruker.
const tegnTrinn = () => {
  const { max, value } = $('framdrift');
  $('trinn').replaceChildren(...Array.from({ length: max }, (_, i) => {
    const felt = document.createElement('i');
    felt.className = i < value ? 'gjort' : i === value ? 'nå' : '';
    return felt;
  }));
};
new MutationObserver(tegnTrinn).observe($('framdrift'), { attributes: true });
