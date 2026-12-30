// Taktikktreneren på taktikk.html. Temaet står etter # i adressen.
import { Chess } from '../vendor/chess.js';
import { INPUT_EVENT_TYPE, COLOR } from '../vendor/cm-chessboard/src/Chessboard.js';
import { ARROW_TYPE } from '../vendor/cm-chessboard/src/extensions/arrows/Arrows.js';
import * as framgang from './framgang.js?v=20261230-123141';
import { hentValg, velgOppgaver, kortId, dato, omOppgaven, lichessLenke } from './oppgaver.js?v=20261230-123141';
import { $, vent, hentBrett, heia, prikker, merkTrekk } from './brett.js?v=20261230-123141';
import { åpneLære, lukkLære } from './taktikklaer.js?v=20261230-123141';

const farge = (side) => (side === 'w' ? COLOR.white : COLOR.black);

let brett = null;
let økt = null; // { valg, kø, ferdige, antall, oppgave, trekk, i, spill, side, feil, bom }

// ---------- Det som vises ----------

function tømBrett() {
  brett.disableMoveInput();
  brett.removeArrows();
  brett.removeMarkers();
  $('trekkliste').replaceChildren();
}

function visFramdrift(tekst) {
  $('teller').textContent = tekst;
  $('framdrift').max = økt.antall;
  $('framdrift').value = økt.ferdige;
}

function visNeste(tekst, ikon) {
  const knapp = $('neste');
  knapp.querySelector('span').textContent = tekst;
  knapp.querySelector('use').setAttribute('href', `ikoner.svg?v=20261230-123141#${ikon}`);
  knapp.hidden = false;
  knapp.focus({ preventScroll: true });
}

function si(melding, forklaring, slag = '') {
  $('melding').textContent = melding;
  $('melding').className = slag;
  heia(slag);
  $('forklaring').textContent = forklaring;
}

function noter(san, tur, nummer) {
  const celle = (tekst) => { const s = document.createElement('span'); s.textContent = tekst; return s; };
  const liste = $('trekkliste');
  if (tur === 'w' || !liste.lastElementChild) {
    const li = document.createElement('li');
    li.append(celle(`${nummer}.`));
    if (tur === 'b') li.append(celle('…'));
    liste.append(li);
  }
  liste.lastElementChild.append(celle(san));
  liste.scrollLeft = liste.scrollWidth;
}

// ---------- Økta ----------

function start(v) {
  brett = hentBrett();
  const kø = velgOppgaver(v);
  økt = { valg: v, kø, ferdige: 0, antall: kø.length };
  window.tellHendelse?.(`ov/taktikk-${v.id}`);
  nyOppgave();
}

function nyOppgave() {
  const o = økt.kø.shift();
  if (!o) {
    window.tellHendelse?.(`fullfort/taktikk-${økt.valg.id}`);
    location.replace('./#midtspill');
    return;
  }
  const spill = new Chess(o.fen);
  const side = spill.turn() === 'w' ? 'b' : 'w'; // motstanderen trekker først
  Object.assign(økt, { oppgave: o, trekk: o.trekk.split(' '), i: 0, spill, side, feil: 0, bom: false });
  $('neste').hidden = true;
  visFramdrift(`Oppgave ${økt.ferdige + 1} av ${økt.antall}`);
  tømBrett();
  brett.setOrientation(farge(side));
  brett.setPosition(o.fen, false);
  si(`Du er ${side === 'w' ? 'hvit' : 'svart'}.`, o.spiller ? `Fra et parti ${o.spiller} spilte ${dato(o)} (${o.kontroll}). Finn det beste trekket.` : økt.valg.oppdrag);
  motstander();
}

const erGjeldende = (denne, o) => økt === denne && økt.oppgave === o;

async function motstander() {
  const denne = økt;
  const o = økt.oppgave;
  await vent(600);
  if (!erGjeldende(denne, o)) return;
  await spill(økt.trekk[økt.i]);
  if (!erGjeldende(denne, o)) return;
  økt.feil = 0;
  brett.disableMoveInput();
  brett.enableMoveInput(inndata, farge(økt.side));
}

async function spill(uci) {
  const nummer = økt.spill.moveNumber();
  const t = økt.spill.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  økt.i += 1;
  noter(t.san, t.color, nummer);
  merkTrekk({ fra: t.from, til: t.to });
  await brett.setPosition(økt.spill.fen(), true);
}

function inndata(h) {
  if (h.type === INPUT_EVENT_TYPE.moveInputStarted) return prikker(økt.spill, h.squareFrom);
  if (h.type === INPUT_EVENT_TYPE.movingOverSquare) return true;
  prikker();
  if (h.type !== INPUT_EVENT_TYPE.validateMoveInput) return true;
  const fasit = økt.trekk[økt.i];
  const prøve = new Chess(økt.spill.fen());
  let t;
  try { t = prøve.move({ from: h.squareFrom, to: h.squareTo, promotion: fasit[4] ?? 'q' }); } catch { return false; }
  if (t.from + t.to === fasit.slice(0, 4)) { riktig(fasit, t.san); return true; }

  // Første bom avgjør framgangen. Oppgaven kommer igjen til slutt i økta, og så med lengre og lengre pause.
  if (!økt.bom) { økt.bom = true; framgang.svar(kortId(økt.oppgave), false); }
  økt.feil += 1;
  if (økt.feil === 1) si(`${t.san} er ikke best. Prøv igjen.`, økt.oppgave.temanavn ? `Hint: ${økt.oppgave.temanavn.toLowerCase()}.` : '', 'feil');
  else {
    const svar = new Chess(økt.spill.fen()).move({ from: fasit.slice(0, 2), to: fasit.slice(2, 4), promotion: fasit[4] });
    si(`Riktig trekk er ${svar.san}. Spill det.`, '', 'feil');
    brett.removeArrows();
    brett.addArrow(ARROW_TYPE.default, svar.from, svar.to);
  }
  return false;
}

async function riktig(uci, san) {
  const denne = økt;
  const o = økt.oppgave;
  await vent(0); // la brettet bli ferdig med trekket først
  if (!erGjeldende(denne, o)) return;
  brett.disableMoveInput();
  brett.removeArrows();
  await spill(uci);
  if (!erGjeldende(denne, o)) return;
  if (økt.i < økt.trekk.length) {
    si(`${san} er riktig. Fortsett.`, '', 'riktig');
    return motstander();
  }
  oppgaveFerdig(san);
}

function oppgaveFerdig(san) {
  const o = økt.oppgave;
  if (økt.bom) { økt.kø.push(o); økt.antall += 1; } else framgang.løst(kortId(o));
  økt.ferdige += 1;
  $('veier').style.visibility = 'hidden'; // å bytte nå ville kastet økta
  visFramdrift($('teller').textContent);
  si(økt.bom ? `${san} er riktig. Oppgaven kommer igjen.` : `${san} er riktig.`, `${omOppgaven(o)} `, økt.bom ? '' : 'riktig');
  $('forklaring').append(lichessLenke(o));
  if (økt.kø.length) visNeste('Neste oppgave', 'neste');
  else { visNeste('Fullfør', 'fullfor'); heia('ferdig'); }
}

// ---------- Oppstart ----------

$('neste').onclick = nyOppgave;
$('tema').onclick = () => {
  const ny = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = ny;
  try { localStorage.setItem('theme', ny); } catch { /* sperret lager */ }
};

// Adressene: #gaffel/laer er læremodus og #gaffel/ov treningsmodus.
// #gaffel/laer/<id> åpner læremodus på en bestemt stilling.
function rute(valg) {
  const [id, modus, stilling] = location.hash.slice(1).split('/');
  økt = null;
  lukkLære();
  brett?.disableMoveInput();
  const v = valg.find((x) => x.id === id);
  // Eldre lenker peker på en side der man valgte modus. Nå ligger valget i lista.
  if (!v || (modus !== 'laer' && modus !== 'ov')) return location.replace('./#midtspill');
  document.title = `${v.navn} – 3 svake bønder`;
  const lære = modus === 'laer';
  $('øving').hidden = false;
  scrollTo(0, 0);
  $('tittel').textContent = v.navn;
  $('tilannen').textContent = lære ? 'Øv' : 'Lær';
  $('veier').style.visibility = '';
  $('tilannen').href = `#${id}/${lære ? 'ov' : 'laer'}`;
  $('spillknapper').hidden = lære;
  $('lærknapper').hidden = !lære;
  $('lærside').hidden = $('omtemaet').hidden = $('taktikkide').hidden = !lære;
  $('spillside').hidden = lære;
  if (lære) { brett = hentBrett(); åpneLære(v, stilling); } else start(v);
}

try {
  const valg = await hentValg();
  addEventListener('hashchange', () => rute(valg));
  rute(valg);
} catch {
  $('øving').hidden = false;
  $('tittel').textContent = 'Taktikkoppgavene kunne ikke lastes';
  $('veier').hidden = document.querySelector('.spill').hidden = true;
}
