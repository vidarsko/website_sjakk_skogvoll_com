// Læremodus for taktikk: en oversikt over stillinger å snakke om når vi møtes. Løsningen er skjult til noen ber
// om den, og brikkene kan flyttes fritt. Ingenting rettes, og framgangen røres ikke.
import { Chess } from '../vendor/chess.js';
import { INPUT_EVENT_TYPE, COLOR } from '../vendor/cm-chessboard/src/Chessboard.js';
import { ARROW_TYPE } from '../vendor/cm-chessboard/src/extensions/arrows/Arrows.js';
import { $, vent, norsk, hentBrett, prikker, piltaster, beholdFokus, merkTrekk } from './brett.js?v=20261229-162352';
import { dato, omOppgaven, lichessLenke } from './oppgaver.js?v=20261229-162352';

let brett = null;
let valg = null;
let stilling = null; // { oppgave, base, løsning }, der løsning er en liste av trekk. Eksemplet har ingen oppgave.
let sti = []; // trekkene som er spilt på brettet
let vist = false;
let snudd = Promise.resolve(); // brettet tåler bare én snuing om gangen

const side = (fen) => (fen.split(' ')[1] === 'w' ? 'Hvit' : 'Svart');
const fenNå = () => sti.at(-1)?.fen ?? stilling.base;

// Spiller trekket i stillingen og gir det tilbake med det brettet og teksten trenger. Kaster om det er ulovlig.
function trekkFra(fen, uci) {
  const spill = new Chess(fen);
  const t = spill.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] ?? 'q' });
  const [, tur, , , , nummer] = fen.split(' ');
  return { uci: t.from + t.to + (t.promotion ?? ''), san: norsk(t.san), fra: t.from, til: t.to, fen: spill.fen(), tur, nummer };
}

function rekke(fen, trekk) {
  const ut = [];
  for (const uci of trekk) ut.push(trekkFra(ut.at(-1)?.fen ?? fen, uci));
  return ut;
}

const medNummer = (t, i) => (t.tur === 'w' ? `${t.nummer}. ${t.san}` : i === 0 ? `${t.nummer}... ${t.san}` : t.san);

export function åpneLære(v, id) {
  brett = hentBrett();
  valg = v;
  $('taktikkide').textContent = v.ide ?? '';
  $('taktikkide').hidden = $('seetterdel').hidden = !v.ide;
  $('seetter').replaceChildren(...(v.se ?? []).map((s) => {
    const li = document.createElement('li');
    li.textContent = s;
    return li;
  }));
  // Oppgavene begynner med motstanderens trekk, så det er den andre siden som skal løse dem.
  const rader = v.oppgaver.map((o, i) => rad(o.id, o.spiller ? kortDato(o) : `Nr. ${i + 1}`, `${side(o.fen) === 'Hvit' ? 'Svart' : 'Hvit'} trekker`, o.kontroll ?? o.rating));
  if (v.eksempel) rader.unshift(rad('eksempel', 'Eksempel', '', ''));
  $('meny').replaceChildren(...rader);
  const oppgave = v.oppgaver.find((o) => o.id === id);
  åpne(oppgave ? id : v.eksempel ? 'eksempel' : v.oppgaver[0].id);
  $('meny').scrollTop = $('meny').querySelector('[aria-current]').offsetTop - $('meny').offsetTop;
}

export function lukkLære() { valg = null; brett?.disableMoveInput(); }

const kortDato = (o) => { const [år, måned, dag] = o.dato.split('-'); return `${dag}.${måned}.${år.slice(2)}`; };

function rad(id, ...tekster) {
  const li = document.createElement('li');
  const k = document.createElement('button');
  k.dataset.id = id;
  k.append(...['b', 'span', 'small'].map((slag, i) => {
    const el = document.createElement(slag);
    el.textContent = tekster[i];
    return el;
  }));
  k.onclick = () => { åpne(id); if ($('brett').getBoundingClientRect().top < 0) $('brett').scrollIntoView(); };
  li.append(k);
  return li;
}

async function åpne(id) {
  const oppgave = valg.oppgaver.find((o) => o.id === id);
  if (oppgave) {
    const [feilen, ...svar] = rekke(oppgave.fen, oppgave.trekk.split(' '));
    stilling = { oppgave, feilen, base: feilen.fen, løsning: svar };
  } else {
    stilling = { base: valg.eksempel.fen, løsning: [] };
  }
  sti = [];
  vist = false;
  brett.disableMoveInput();
  for (const k of $('meny').querySelectorAll('button')) {
    if (k.dataset.id === id) k.setAttribute('aria-current', 'true'); else k.removeAttribute('aria-current');
  }
  // Adressen peker på stillingen, så den kan deles. Tilbake-knappen skal ikke gå gjennom alle vi har sett på.
  history.replaceState(null, '', `#${valg.id}/laer${oppgave ? `/${id}` : ''}`);
  const denne = stilling;
  const gjelder = () => valg && stilling === denne;
  snudd = snudd.then(() => gjelder() && brett.setOrientation(side(denne.base) === 'Hvit' ? COLOR.white : COLOR.black));
  await snudd;
  if (gjelder()) gå([], false);
}

function gå(ny, animer = true) {
  sti = ny;
  brett.disableMoveInput();
  merkTrekk(sti.at(-1) ?? stilling.feilen);
  brett.setPosition(fenNå(), animer);
  tegn();
  if (new Chess(fenNå()).moves().length) brett.enableMoveInput(inndata, side(fenNå()) === 'Hvit' ? COLOR.white : COLOR.black);
}

// Neste trekk i løsningen, så lenge brettet følger den.
const nesteTrekk = () => (vist && sti.every((t, i) => t.uci === stilling.løsning[i]?.uci) ? stilling.løsning[sti.length] : undefined);

function tegn() {
  const { oppgave, feilen, løsning } = stilling;
  const neste = nesteTrekk();
  brett.removeArrows();
  if (neste) brett.addArrow(ARROW_TYPE.default, neste.fra, neste.til);
  if (!oppgave && !sti.length) for (const p of valg.eksempel.piler) brett.addArrow(ARROW_TYPE.default, p.slice(0, 2), p.slice(2, 4));

  beholdFokus($('sti'), () => $('sti').replaceChildren(...sti.map((t, i) => {
    const k = document.createElement('button');
    k.textContent = medNummer(t, i);
    k.onclick = () => gå(sti.slice(0, i + 1));
    if (i === sti.length - 1) k.setAttribute('aria-current', 'step');
    return k;
  })), $('ettilbake'));
  $('forfra').disabled = $('ettilbake').disabled = !sti.length;
  $('ettfram').disabled = !neste;
  $('løsning').disabled = !oppgave;
  $('løsning').setAttribute('aria-pressed', String(vist));

  if (!oppgave) {
    $('lærnavn').textContent = 'Eksempel';
    $('lærforklaring').textContent = valg.eksempel.tekst;
    $('lærsvar').replaceChildren();
    return;
  }
  $('lærnavn').textContent = vist ? løsning.map(medNummer).join(' ') : `${side(stilling.base)} trekker`;
  const fra = oppgave.spiller ? `Fra et parti ${oppgave.spiller} spilte ${dato(oppgave)} (${oppgave.kontroll}). ` : '';
  $('lærforklaring').textContent = vist ? omOppgaven(oppgave) : `${fra}Motstanderen spilte nettopp ${feilen.san}. Hva er best nå?`;
  $('lærsvar').replaceChildren(...(vist ? [lichessLenke(oppgave)] : []));
}

function inndata(h) {
  if (!valg) return false;
  const fen = fenNå();
  if (h.type === INPUT_EVENT_TYPE.moveInputStarted) return prikker(new Chess(fen), h.squareFrom);
  if (h.type === INPUT_EVENT_TYPE.movingOverSquare) return true;
  prikker();
  if (h.type !== INPUT_EVENT_TYPE.validateMoveInput) return true;
  // Følger trekket løsningen, forvandles bonden til det samme som der. Ellers til dronning.
  const neste = stilling.løsning[sti.length]?.uci;
  const ruter = h.squareFrom + h.squareTo;
  let t;
  try { t = trekkFra(fen, neste?.slice(0, 4) === ruter ? neste : ruter); } catch { return false; }
  const [denne, før] = [stilling, sti];
  vent(0).then(() => { if (valg && stilling === denne && sti === før) gå([...sti, t]); }); // la brettet bli ferdig først
  return true;
}

$('forfra').onclick = () => gå([]);
piltaster(() => valg, () => $('ettilbake').click(), () => $('ettfram').click());
$('ettilbake').onclick = () => gå(sti.slice(0, -1));
$('ettfram').onclick = () => gå([...sti, nesteTrekk()]);
$('løsning').onclick = () => { vist = !vist; tegn(); };
