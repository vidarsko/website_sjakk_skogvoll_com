// Felles for læremodus, Utforsk og treningsmodus: brettet og det spillere venter av det.
import { Chess } from '../vendor/chess.js';
import { Chessboard } from '../vendor/cm-chessboard/src/Chessboard.js';
import { Markers, MARKER_TYPE } from '../vendor/cm-chessboard/src/extensions/markers/Markers.js';
import { Arrows } from '../vendor/cm-chessboard/src/extensions/arrows/Arrows.js';
import { Accessibility } from '../vendor/cm-chessboard/src/extensions/accessibility/Accessibility.js';

export const $ = (id) => document.getElementById(id);
export const vent = (ms) => new Promise((r) => setTimeout(r, ms));
export const START = new Chess().fen();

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

// Brettet tåler bare én snuing om gangen.
let snudd = Promise.resolve();
export function snu(farge) {
  snudd = snudd.then(() => (brett.getOrientation() === farge ? undefined : brett.setOrientation(farge)));
  return snudd;
}

export function merkTrekk(t) {
  brett.removeMarkers();
  if (!t) return;
  brett.addMarker(MARKER_TYPE.square, t.fra);
  brett.addMarker(MARKER_TYPE.square, t.til);
}

// ---------- Det spillere venter av et brett på nett ----------

// Prikker der den valgte brikka kan gå, og ringer rundt det den kan slå.
export function prikker(spill, felt) {
  brett.removeLegalMovesMarkers();
  const trekk = spill ? spill.moves({ square: felt, verbose: true }) : [];
  $('lapper')?.classList.toggle('flytter', trekk.length > 0); // så lappene ikke er i veien for trekket
  if (!trekk.length) return false;
  brett.addLegalMovesMarkers(trekk);
  return true;
}

// Den som styrer brettet med tastatur, trenger pilene til å velge rute. Etter et klikk skal de bla.
let medPeker = true;
addEventListener('pointerdown', () => { medPeker = true; }, true);
addEventListener('keydown', (h) => { if (h.key === 'Tab') medPeker = false; }, true);

export function piltaster(aktiv, tilbake, fram) {
  addEventListener('keydown', (h) => {
    if (!aktiv() || h.altKey || h.ctrlKey || h.metaKey || (!medPeker && h.target.closest?.('#brett')) || h.target.type === 'range') return;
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
  const { max, value, dataset } = $('framdrift');
  const gull = (dataset.gull ?? '').split(' '); // numrene på dem som ble gjort uten feil
  $('trinn').replaceChildren(...Array.from({ length: max }, (_, i) => {
    const felt = document.createElement('i');
    felt.className = i < value ? (gull.includes(String(i)) ? 'gull' : 'gjort') : i === value ? 'nå' : '';
    return felt;
  }));
};
new MutationObserver(tegnTrinn).observe($('framdrift'), { attributes: true });
