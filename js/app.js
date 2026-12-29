import { Chess } from '../vendor/chess.js';
import { Chessboard, INPUT_EVENT_TYPE, COLOR } from '../vendor/cm-chessboard/src/Chessboard.js';
import { Markers, MARKER_TYPE } from '../vendor/cm-chessboard/src/extensions/markers/Markers.js';
import { Arrows, ARROW_TYPE } from '../vendor/cm-chessboard/src/extensions/arrows/Arrows.js';
import { Accessibility } from '../vendor/cm-chessboard/src/extensions/accessibility/Accessibility.js';
import { lesPgn, linjer, nøkkel } from './pgn.js';
import * as framgang from './framgang.js';

const $ = (id) => document.getElementById(id);
const vent = (ms) => new Promise((r) => setTimeout(r, ms));
const START = new Chess().fen();

let repertoarer = [];
let brett = null;
let økt = null; // { rep, kø, linje, i, lær, feil, ferdige, antall }

// ---------- Forsida ----------

async function hent(oppføring) {
  const rep = { ...oppføring, side: oppføring.farge === 'svart' ? 'b' : 'w' };
  try {
    const svar = await fetch(`repertoar/${encodeURIComponent(rep.fil)}`, { cache: 'no-cache' });
    if (!svar.ok) throw new Error('Fant ikke fila');
    // En linje slutter med ditt eget trekk. Et siste trekk fra motstanderen har ikke noe svar å øve på.
    const alle = linjer(lesPgn(await svar.text()))
      .map((l) => (l.at(-1).tur === rep.side ? l : l.slice(0, -1)))
      .filter((l) => l.length);
    const sett = new Set();
    rep.linjer = alle.filter((l) => {
      const k = l.map((t) => t.san).join(' ');
      return !sett.has(k) && sett.add(k);
    });
    // Trekkene som er riktige i hver stilling, på tvers av linjer.
    rep.svar = {};
    for (const l of rep.linjer) for (const t of l) if (t.tur === rep.side) (rep.svar[nøkkel(t.forelder.fen)] ??= new Set()).add(t.san);
  } catch (e) { rep.feil = e.message; }
  return rep;
}

// Bare hvilken åpning som øves på, og at økta ble fullført. Aldri trekk eller framgang.
const tell = (hva, rep) => window.tellHendelse?.(`${hva}/${rep.fil.replace(/\.pgn$/, '')}`);

const kortId = (rep, t) => `${rep.fil}|${nøkkel(t.forelder.fen)}`;
const egne = (rep, linje) => linje.filter((t) => t.tur === rep.side);
const klar = (rep, linje) => egne(rep, linje).some((t) => framgang.skalØves(kortId(rep, t)));

function svg(href, klasse) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const bruk = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  bruk.setAttribute('href', href);
  el.setAttribute('class', klasse);
  el.setAttribute('aria-hidden', 'true');
  el.append(bruk);
  return el;
}

function tegnForside() {
  $('liste').replaceChildren(...repertoarer.map((rep) => {
    const li = document.createElement('li');
    li.className = 'rad';
    const brikke = svg('#bonde', `brikke ${rep.side}`);
    brikke.setAttribute('viewBox', '-36 -134 72 140');
    const tekst = document.createElement('div');
    const navn = document.createElement('h3');
    navn.textContent = rep.navn;
    const status = document.createElement('p');
    li.append(brikke, tekst);
    tekst.append(navn, status);
    if (rep.feil) {
      status.className = 'feil';
      status.textContent = `${rep.fil} kan ikke leses. ${rep.feil}.`;
      return li;
    }
    const antall = rep.linjer.length;
    const klare = rep.linjer.filter((l) => klar(rep, l)).length;
    status.textContent = klare ? `${klare} av ${antall} ${antall === 1 ? 'linje' : 'linjer'} å øve på` : 'Ferdig for i dag';
    const knapp = document.createElement('button');
    knapp.className = klare ? 'knapp primær bareikon' : 'knapp bareikon';
    knapp.append(svg('ikoner.svg#ov', 'ikon'));
    knapp.title = `${klare ? 'Øv' : 'Øv likevel'} på ${rep.navn} som ${rep.farge}`;
    knapp.setAttribute('aria-label', knapp.title);
    knapp.onclick = () => { location.hash = encodeURIComponent(rep.fil); };
    li.append(knapp);
    return li;
  }));
}

// ---------- Øving ----------

function lagBrett() {
  brett = new Chessboard($('brett'), {
    position: START,
    assetsUrl: 'vendor/cm-chessboard/assets/',
    style: { pieces: { file: 'pieces/standard.svg' }, animationDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 250 },
    extensions: [
      { class: Markers, props: { autoMarkers: MARKER_TYPE.square } },
      { class: Arrows },
      { class: Accessibility, props: { language: 'en', brailleNotationInAlt: false, movePieceForm: false, boardAsTable: false, piecesAsList: false, keyboardMoveInput: true, visuallyHidden: true } },
    ],
  });
}

function start(rep) {
  for (const l of rep.linjer) { delete l.vist; delete l.bom; }
  const klare = rep.linjer.filter((l) => klar(rep, l));
  const kø = klare.length ? klare : [...rep.linjer];
  økt = { rep, kø, ferdige: 0, antall: kø.length };
  tell('ov', rep);
  $('forside').hidden = true;
  $('øving').hidden = false;
  $('tittel').textContent = rep.navn;
  if (!brett) lagBrett();
  brett.setOrientation(rep.side === 'w' ? COLOR.white : COLOR.black);
  nyLinje();
}

function nyLinje() {
  const linje = økt.kø.shift();
  if (!linje) return ferdig();
  økt.linje = linje;
  // En linje med nye stillinger vises først med piler, og kommer så igjen uten.
  økt.lær = egne(økt.rep, linje).some((t) => !framgang.sett(kortId(økt.rep, t))) && !linje.vist;
  if (økt.lær) { linje.vist = true; økt.kø.unshift(linje); }
  økt.i = 0;
  økt.feil = 0;
  $('teller').textContent = `Linje ${økt.ferdige + 1} av ${økt.antall}`;
  $('framdrift').max = økt.antall;
  $('framdrift').value = økt.ferdige;
  $('neste').hidden = true;
  $('trekkliste').replaceChildren();
  brett.removeArrows();
  brett.removeMarkers();
  brett.setPosition(START, true);
  si(økt.lær ? 'Ny linje. Følg pilene.' : 'Spill linja fra hukommelsen.', '');
  videre();
}

async function videre() {
  const denne = økt;
  const linje = økt.linje;
  const gyldig = () => økt === denne && økt.linje === linje;
  const t = linje[økt.i];
  if (!t) return linjeFerdig();
  if (t.tur !== økt.rep.side) {
    const i = økt.i;
    await vent(500);
    if (!gyldig() || økt.i !== i) return;
    brett.removeArrows();
    await spill(t);
    if (!gyldig()) return;
    if (t.kommentar) si(null, t.kommentar);
    return videre();
  }
  økt.feil = 0;
  if (økt.lær) visPil(t);
  brett.disableMoveInput();
  brett.enableMoveInput(inndata, økt.rep.side === 'w' ? COLOR.white : COLOR.black);
}

function inndata(h) {
  const t = økt.linje[økt.i];
  const spillet = new Chess(t.forelder.fen);
  if (h.type === INPUT_EVENT_TYPE.moveInputStarted) return spillet.moves({ square: h.squareFrom }).length > 0;
  if (h.type !== INPUT_EVENT_TYPE.validateMoveInput) return true;

  // Forvandling: bruk brikka repertoaret forvandler til, ellers dronning.
  const promotion = /=([QRBN])/.exec(t.san)?.[1].toLowerCase() ?? 'q';
  let trekk;
  try { trekk = spillet.move({ from: h.squareFrom, to: h.squareTo, promotion }); } catch { return false; }

  if (trekk.san === t.san) {
    if (!økt.lær) framgang.svar(kortId(økt.rep, t), økt.feil === 0);
    riktig(t);
    return true;
  }
  if (økt.rep.svar[nøkkel(t.forelder.fen)].has(trekk.san)) {
    si('Også i repertoaret. Finn det andre trekket.', '');
    return false;
  }
  økt.feil += 1;
  if (økt.lær) si(`${norsk(trekk.san)} er ikke trekket. Følg pila.`, '', 'feil');
  else if (økt.feil === 1) si(`${norsk(trekk.san)} er ikke i repertoaret. Prøv igjen.`, '', 'feil');
  else { si(`Riktig trekk er ${norsk(t.san)}. Spill det.`, t.kommentar, 'feil'); visPil(t); }
  return false;
}

async function riktig(t) {
  const denne = økt;
  const linje = økt.linje;
  const feil = økt.feil;
  await vent(0); // la brettet bli ferdig med trekket først
  if (økt !== denne || økt.linje !== linje) return;
  brett.disableMoveInput();
  brett.removeArrows();
  // En linje med feil i kommer igjen til slutt i samme økt.
  if (feil && !økt.lær) linje.bom = true;
  await spill(t);
  if (økt !== denne || økt.linje !== linje) return;
  si(økt.lær ? norsk(t.san) : `${norsk(t.san)} er riktig.`, t.kommentar, økt.lær ? '' : 'riktig');
  videre();
}

async function spill(t) {
  økt.i += 1;
  noter(t);
  brett.removeMarkers();
  brett.addMarker(MARKER_TYPE.square, t.fra);
  brett.addMarker(MARKER_TYPE.square, t.til);
  await brett.setPosition(t.fen, true);
}

function linjeFerdig() {
  brett.disableMoveInput();
  const { linje } = økt;
  const knapp = $('neste');
  const sett = (tekst, ikon) => {
    knapp.title = tekst;
    knapp.setAttribute('aria-label', tekst);
    knapp.querySelector('use').setAttribute('href', `ikoner.svg#${ikon}`);
  };
  if (økt.lær) {
    $('melding').textContent = 'Nå uten piler.';
    sett('Spill den selv', 'ov');
  } else {
    if (linje.bom) { linje.bom = false; økt.kø.push(linje); økt.antall += 1; }
    økt.ferdige += 1;
    $('framdrift').max = økt.antall;
    $('framdrift').value = økt.ferdige;
    if (økt.kø.length) sett('Neste linje', 'neste');
    else sett('Fullfør', 'fullfor');
  }
  knapp.hidden = false;
  knapp.focus();
}

function ferdig() {
  tell('fullfort', økt.rep);
  location.hash = '';
}

function visPil(t) {
  brett.removeArrows();
  brett.addArrow(ARROW_TYPE.default, t.fra, t.til);
}

// Melding null lar den forrige stå, så svaret på ditt trekk ikke forsvinner når motstanderen trekker.
function si(melding, forklaring, slag = '') {
  if (melding !== null) { $('melding').textContent = melding; $('melding').className = slag; }
  $('forklaring').textContent = forklaring ?? '';
}

function noter(t) {
  const celle = (tekst) => { const s = document.createElement('span'); s.textContent = tekst; return s; };
  if (t.tur === 'w') {
    const li = document.createElement('li');
    li.append(celle(`${t.forelder.fen.split(' ')[5]}.`));
    $('trekkliste').append(li);
  }
  $('trekkliste').lastElementChild.append(celle(norsk(t.san)));
  $('trekkliste').scrollTop = $('trekkliste').scrollHeight;
}

// Norske brikkebokstaver: konge, dronning, tårn, løper, springer.
const norsk = (san) => san.replace(/[KQRBN]/g, (b) => ({ K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' })[b]);

// ---------- Oppstart ----------

function rute() {
  let fil = '';
  try { fil = decodeURIComponent(location.hash.slice(1)); } catch { /* ødelagt adresse */ }
  const rep = repertoarer.find((r) => r.fil === fil && !r.feil);
  if (rep) return start(rep);
  økt = null;
  brett?.disableMoveInput();
  $('øving').hidden = true;
  $('forside').hidden = false;
  tegnForside();
}

$('neste').onclick = nyLinje;
$('tema').onclick = () => {
  const mørk = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = mørk ? 'dark' : 'light';
  try { localStorage.setItem('theme', mørk ? 'dark' : 'light'); } catch { /* sperret lager */ }
};

try {
  const oversikt = await (await fetch('repertoar/index.json', { cache: 'no-cache' })).json();
  repertoarer = await Promise.all(oversikt.map(hent));
  addEventListener('hashchange', rute);
  rute();
} catch {
  $('liste').textContent = 'Repertoarene kunne ikke lastes. Sjekk at repertoar/index.json er gyldig.';
}
