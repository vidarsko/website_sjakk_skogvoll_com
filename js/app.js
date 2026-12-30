import { Chess } from '../vendor/chess.js';
import { INPUT_EVENT_TYPE, COLOR } from '../vendor/cm-chessboard/src/Chessboard.js';
import { ARROW_TYPE } from '../vendor/cm-chessboard/src/extensions/arrows/Arrows.js';
import { lesPgn, linjer, nøkkel, feilnøkkel } from './pgn.js?v=20261230-075157';
import * as framgang from './framgang.js?v=20261230-075157';
import { $, vent, START, hentBrett, snu, heia, prikker, merkTrekk, piltaster } from './brett.js?v=20261230-075157';
import { visIdeer, visFeil, fjernLapper } from './lapper.js?v=20261230-075157';
import { settKnapper, åpneLichess } from './knapperad.js?v=20261230-075157';
import { minibrett } from './minibrett.js?v=20261230-075157';
import { PRINSIPPER, tegnPrinsipper, åpnePrinsipp, åpneArtikkel } from './prinsipper.js?v=20261230-075157';
import { hentÅpningsfeil, tegnÅpningsfeil, finnFeil, tegnParti, tegnFeilmeny } from './feil.js?v=20261230-075157';
import { åpneLære, lukkLære } from './laer.js?v=20261230-075157';

const PER_ØKT = 10;
const PAUSE = { underveis: 1300, ferdig: 2000 }; // så lenge svaret står når «Automatisk neste» er på

let repertoarer = [];
let alle = null; // alle åpningene samlet
let brett = null;
let økt = null; // { rep, modus, adresse, kø, linje, i, bommet, hjulpet, gjort, talt, ferdige, antall, visFasit, visIdeer }
let pauset = null; // økta du forlot for å se på stillingen i læremodus
let auto = true;
let autoFeil = false; // i partiene våre blir forklaringen stående til du går videre
let ideerPå = false;
let feiltekster = {};

// ---------- Forsida ----------

async function hent(oppføring) {
  const rep = { ...oppføring, side: oppføring.farge === 'svart' ? 'b' : 'w', id: oppføring.fil.replace(/\.pgn$/, '') };
  try {
    const svar = await fetch(`repertoar/${encodeURIComponent(rep.fil)}`, { cache: 'no-cache' });
    if (!svar.ok) throw new Error('Fant ikke fila');
    // En linje slutter med ditt eget trekk. Et siste trekk fra motstanderen har ikke noe svar å øve på.
    rep.pgn = await svar.text();
    rep.rot = lesPgn(rep.pgn);
    const alle = linjer(rep.rot)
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
    for (const l of rep.linjer) l.rep = rep;
  } catch (e) { rep.feil = e.message; }
  return rep;
}

// Alle åpningene som én. I læremodus slås de sammen til ett tre for hver farge.
function samle() {
  const hele = repertoarer.filter((r) => !r.feil);
  const tre = (side, navn) => ({ id: 'alle', navn, side, rot: lesPgn(hele.filter((r) => r.side === side).map((r) => r.pgn).join('\n\n')) });
  return { id: 'alle', navn: 'Alle åpninger', side: 'w', linjer: hele.flatMap((r) => r.linjer), hvit: tre('w', 'Som hvit'), svart: tre('b', 'Som svart') };
}

// Bare hvilken åpning som øves på, og at økta ble fullført. Aldri trekk eller framgang.
const tell = (hva, rep) => window.tellHendelse?.(`${hva}/${rep.id}`);

const kortId = (rep, t) => `${rep.fil}|${nøkkel(t.forelder.fen)}`;
const egne = (rep, linje) => linje.filter((t) => t.tur === rep.side);
const klar = (linje) => egne(linje.rep, linje).some((t) => framgang.skalØves(kortId(linje.rep, t)));
const kortene = (rep) => [...new Set(innen(rep).flatMap((l) => egne(l.rep, l).map((t) => kortId(l.rep, t))))];

// ---------- Dybden ----------

// Hvor mange av våre egne trekk inn i hver linje vi øver. Barene og treningsmodus følger den, læremodus viser
// alltid alt. Står den helt til høyre, lagres ingenting, så nye og lengre linjer kommer med av seg selv.
const DYBDELAGER = 'sjakk-dybde';
let grense = Infinity;
try { grense = Number(localStorage.getItem(DYBDELAGER)) || Infinity; } catch { /* sperret lager */ }

// Linjene kuttet etter det siste trekket vårt som er innenfor dybden. Linjer som da blir like, blir én.
function innen(rep) {
  if (grense === Infinity) return rep.linjer;
  if (rep.kuttet?.grense !== grense) {
    const ut = new Map();
    for (const l of rep.linjer) {
      const siste = egne(l.rep, l)[grense - 1];
      const bit = siste ? l.slice(0, l.indexOf(siste) + 1) : [...l];
      bit.rep = l.rep;
      const id = `${l.rep.id} ${bit.map((t) => t.san).join(' ')}`;
      if (!ut.has(id)) ut.set(id, bit);
    }
    rep.kuttet = { grense, linjer: [...ut.values()] };
  }
  return rep.kuttet.linjer;
}

// Glidebryteren står både over lista og i treningsmodus. Tallet over håndtaket er dybden, og tallet til høyre
// er hvor mange trekk det er å lære i åpningen du ser på.
function tegnDybde(velger, rep) {
  const spake = velger.querySelector('input');
  const dypest = Math.max(...alle.linjer.map((l) => egne(l.rep, l).length));
  spake.max = dypest;
  spake.value = Math.min(grense, dypest);
  const nå = Number(spake.value);
  const antall = kortene(rep).length;
  velger.querySelector('b').textContent = nå;
  velger.querySelector('output').textContent = `${antall} trekk`;
  velger.style.setProperty('--del', (nå - 1) / Math.max(dypest - 1, 1));
  spake.setAttribute('aria-valuetext', `${nå} av ${dypest} trekk inn i hver linje, ${antall} trekk å lære`);
  velger.hidden = false;
}

function settDybde(spake) {
  grense = spake.value === spake.max ? Infinity : Number(spake.value);
  try { if (grense === Infinity) localStorage.removeItem(DYBDELAGER); else localStorage.setItem(DYBDELAGER, grense); } catch { /* sperret lager */ }
}

$('dybde').oninput = (h) => { settDybde(h.target); tegnDybde($('dybdevalg'), alle); tegnListe(); };
// I treningsmodus begynner en ny økt når du slipper håndtaket. Det du har svart, er allerede lagret.
$('øvedybdespake').oninput = (h) => { settDybde(h.target); tegnDybde($('øvedybde'), økt.rep); };
$('øvedybdespake').onchange = () => { if (økt) nyØkt(økt.rep, økt.modus, økt.adresse); };
// Etter et drag med mus eller finger skal piltastene bla i trekkene igjen.
$('øvedybdespake').onpointerup = (h) => { const spake = h.target; setTimeout(() => spake.blur()); };

// Stillingen der motstanderen først har flere svar: åpningen slik den kjennes igjen.
function kjennetegn(rep) {
  let n = rep.rot;
  for (let i = 0; i < (rep.kjennetegn ?? 6) && n.barn[0]; i += 1) n = n.barn[0];
  return n.fen;
}

// Åpningen med ord spillere kjenner: trekkene fram til stillingen på brettet, eller førstetrekkene når det er flere.
function notasjon(rep) {
  if (rep.rot.barn.length > 1) return `1. ${rep.rot.barn.map((t) => t.san).join(', ')}`;
  const ut = [];
  for (let n = rep.rot.barn[0]; n && ut.length < (rep.kjennetegn ?? 6); n = n.barn[0]) ut.push((n.tur === 'w' ? `${ut.length / 2 + 1}.\u00a0` : '') + n.san);
  // Litt større luft mellom trekkparene enn inni dem.
  return ut.map((t, i) => (i ? (i % 2 ? '\u00a0' : '\u2002') : '') + t).join('');
}

// Hvor mye av åpningen du har lært og mestret. Tallene vises når du peker på eller trykker på baren.
function bar(rep) {
  const kort = kortene(rep);
  const lært = kort.filter(framgang.lært).length;
  const mestret = kort.filter(framgang.mestret).length;
  const el = document.createElement('div');
  el.className = 'bar';
  el.tabIndex = 0;
  el.setAttribute('role', 'img');
  el.dataset.tips = `Lært ${lært}, mestret ${mestret} av ${kort.length} trekk`;
  el.setAttribute('aria-label', el.dataset.tips);
  for (const [slag, antall] of [['lært', lært], ['mestret', mestret]]) {
    const del = document.createElement('i');
    del.className = slag;
    del.style.width = `${(100 * antall) / kort.length}%`;
    el.append(del);
  }
  return el;
}

function rad(rep) {
  const li = document.createElement('li');
  li.className = 'rad';
  const tekst = document.createElement('div');
  const navn = document.createElement('h3');
  navn.textContent = rep.navn;
  tekst.append(navn);
  if (rep.feil) {
    const feil = document.createElement('p');
    feil.className = 'feil';
    feil.textContent = `${rep.fil} kan ikke leses. ${rep.feil}.`;
    tekst.append(feil);
    li.append(tekst);
    return li;
  }
  if (rep.rot) {
    const trekk = document.createElement('p');
    trekk.className = 'notasjon';
    trekk.textContent = notasjon(rep);
    tekst.append(trekk);
  }
  tekst.append(bar(rep));
  const valg = document.createElement('span');
  valg.className = 'radvalg';
  for (const [ord, vei] of [['Lær', 'laer'], ['Øv', 'ov']]) {
    const a = document.createElement('a');
    a.className = 'knapp';
    a.href = `#${rep.id}/${vei}`;
    a.textContent = ord;
    a.setAttribute('aria-label', `${ord}: ${rep.navn}`);
    valg.append(a);
  }
  li.append(minibrett(rep.rot ? kjennetegn(rep) : START, rep.side), tekst, valg);
  return li;
}

function tegnListe() {
  $('liste').replaceChildren(...[[null, [alle]], ['Som hvit', repertoarer.filter((r) => r.side === 'w')], ['Som svart', repertoarer.filter((r) => r.side === 'b')]].map(([tittel, reps]) => {
    const gruppe = document.createElement('section');
    const ul = document.createElement('ul');
    ul.className = 'liste';
    ul.append(...reps.map(rad));
    if (tittel) {
      const h = document.createElement('h2');
      h.textContent = tittel;
      gruppe.append(h);
    }
    gruppe.append(ul);
    return gruppe;
  }));
}

// ---------- Treningsmodus ----------

function stokk(liste) {
  const ut = [...liste];
  for (let i = ut.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [ut[i], ut[j]] = [ut[j], ut[i]]; }
  return ut;
}

// Hver stilling der vi skal trekke, som en linje fra start til og med svaret vårt.
// Den begynner med motstanderens siste trekk.
function stillinger(rep) {
  const ut = new Map();
  for (const linje of innen(rep)) {
    linje.forEach((t, i) => {
      const id = kortId(linje.rep, t);
      if (t.tur !== linje.rep.side || ut.has(id)) return;
      const bit = linje.slice(0, i + 1);
      bit.rep = linje.rep;
      bit.fra = Math.max(i - 1, 0);
      bit.id = id;
      ut.set(id, bit);
    });
  }
  return [...ut.values()];
}

// Først trekkene du er i ferd med å glemme, så nye fra de første trekkene og innover, og til slutt resten.
function velg(rep, modus) {
  if (rep.id === 'feil') return [...rep.linjer]; // alle partiene, det nyeste først, uansett dybde
  if (modus === 'start') {
    const linjer = innen(rep).filter(klar);
    const fra = linjer.length ? linjer : innen(rep);
    return (rep.rot ? [...fra] : stokk(fra)).slice(0, PER_ØKT);
  }
  const s = stokk(stillinger(rep));
  const glemt = s.filter((l) => framgang.sett(l.id) && framgang.skalØves(l.id)).sort((a, b) => framgang.neste(a.id) - framgang.neste(b.id));
  const nye = s.filter((l) => !framgang.sett(l.id)).sort((a, b) => a.length - b.length);
  const resten = s.filter((l) => !framgang.skalØves(l.id));
  return stokk([...glemt, ...nye, ...resten].slice(0, PER_ØKT));
}

function start(rep, modus, adresse) {
  tell('ov', rep);
  nyØkt(rep, modus, adresse);
}

function nyØkt(rep, modus, adresse) {
  brett = hentBrett();
  const kø = velg(rep, modus);
  økt = { rep, modus, adresse, kø, ferdige: 0, antall: kø.length, rettet: new Set() };
  nyLinje();
}

// Bom og hjelp følger ett trekk, også når du er innom læremodus imens.
const nyttTrekk = () => { økt.bommet = økt.hjulpet = økt.gittOpp = false; };

function nyLinje() {
  const linje = økt.kø.shift();
  if (!linje) return ferdig();
  Object.assign(økt, { linje, i: linje.fra ?? 0, gjort: null, talt: false, bomILinja: false });
  nyttTrekk();
  hentFeil(linje.rep);
  tegnStilling();
}

// Fra menyen: partiet du velger, og så de som er igjen etter det, og til slutt de før.
function velgParti(linje) {
  const { linjer } = økt.rep;
  const n = linjer.indexOf(linje);
  økt.kø = [linje, ...[...linjer.slice(n + 1), ...linjer.slice(0, n)].filter((l) => !økt.rettet.has(l))];
  økt.klokke = (økt.klokke ?? 0) + 1; // stopper den automatiske
  nyLinje();
}

const tegnMeny = () => { if (økt.rep.id === 'feil') tegnFeilmeny(økt.rep, økt.linje, økt.rettet, velgParti); };

// Setter opp brettet og partiskjemaet slik økta står nå. Brukes også når du kommer tilbake til en økt.
async function tegnStilling() {
  const denne = økt;
  const { linje, i } = økt;
  const { side } = linje.rep;
  visFramdrift();
  tegnMeny();
  if (linje.parti) tegnParti(linje);
  økt.klar = false;
  økt.ser = null;
  $('trekkliste').replaceChildren();
  $('neste').hidden = true;
  ryddBrettet();
  brett.disableMoveInput();
  brett.removeMarkers();
  await snu(side === 'w' ? COLOR.white : COLOR.black);
  if (økt !== denne || økt.linje !== linje) return;
  brett.setPosition(i ? linje[i - 1].fen : START, false);
  linje.slice(0, i).forEach(noter);
  if (i) merkTrekk(linje[i - 1]);
  if (økt.gjort) return etterTrekket(true);
  spør();
  videre();
  if (økt.gittOpp) giOpp();
}

function visFramdrift() {
  $('framdrift').max = økt.antall;
  $('framdrift').value = økt.ferdige;
}

function spør() {
  if (økt.linje.parti) return spørFeil();
  si('Hva er riktig trekk?', økt.linje.slice(0, økt.i).findLast((t) => t.navn)?.navn ?? '');
}

// I et av partiene våre står det hva vi spilte, og hvorfor det ikke er trekket vårt. Så får du prøve igjen.
async function spørFeil() {
  const denne = økt;
  const { linje, i } = økt;
  si('Hva er riktig trekk?', '');
  if (!vårTur()) return;
  const { prinsipp, tekst, svar, lapp } = await grunn(linje.rep, linje[i], linje.parti.spilt);
  if (økt !== denne || økt.linje !== linje || økt.i !== i || økt.ser !== null || økt.bommet || økt.gjort || økt.gittOpp) return;
  si('Hva er riktig trekk?', tekst, '', prinsipp);
  const { from, to } = new Chess(linje[i].forelder.fen).move(linje.parti.spilt);
  visFeil({ fra: from, til: to }, svar && { fra: svar.slice(0, 2), til: svar.slice(2, 4) }, lapp, linje[i].forelder.fen);
}

function ryddBrettet() {
  brett.removeArrows();
  fjernLapper($('hjelp'));
}

async function videre() {
  tegnKnapper();
  const denne = økt;
  const { linje, i } = økt;
  const gyldig = () => økt === denne && økt.linje === linje && økt.i === i;
  if (linje[i].tur !== linje.rep.side) {
    økt.klar = false;
    tegnBla();
    await vent(400);
    if (!gyldig()) return;
    await spill(linje[i]);
    if (økt !== denne || økt.linje !== linje) return;
    spør();
    return videre();
  }
  taImotTrekk();
  økt.klar = true;
  tegnBla();
}

function taImotTrekk() {
  brett.disableMoveInput();
  brett.enableMoveInput(inndata, økt.linje.rep.side === 'w' ? COLOR.white : COLOR.black);
}

function inndata(h) {
  if (!økt || økt.gjort || økt.ser !== null) return false;
  const t = økt.linje[økt.i];
  const { rep } = økt.linje;
  const spillet = new Chess(t.forelder.fen);
  if (h.type === INPUT_EVENT_TYPE.moveInputStarted) return prikker(spillet, h.squareFrom);
  if (h.type === INPUT_EVENT_TYPE.movingOverSquare) return true;
  prikker();
  if (h.type !== INPUT_EVENT_TYPE.validateMoveInput) return true;

  // Forvandling: bruk brikka repertoaret forvandler til, ellers dronning.
  const promotion = /=([QRBN])/.exec(t.san)?.[1].toLowerCase() ?? 'q';
  let trekk;
  try { trekk = spillet.move({ from: h.squareFrom, to: h.squareTo, promotion }); } catch { return false; }

  if (trekk.san === t.san) {
    // Bare det du husker selv, teller. Ellers kommer trekket igjen senere i økta.
    if (økt.bommet || økt.hjulpet) økt.bomILinja = true;
    else framgang.svar(kortId(rep, t), true);
    riktig(t);
    return true;
  }
  if (rep.svar[nøkkel(t.forelder.fen)].has(trekk.san)) {
    si('Også riktig. Finn det andre trekket.', '');
    return false;
  }
  if (!økt.bommet) { økt.bommet = true; framgang.svar(kortId(rep, t), false); }
  bom(trekk, t, rep);
  return false;
}

async function riktig(t) {
  const denne = økt;
  const { linje } = økt;
  økt.gjort = t;
  økt.klar = false;
  await vent(0); // la brettet bli ferdig med trekket først
  if (økt !== denne || økt.linje !== linje) return;
  brett.disableMoveInput();
  ryddBrettet();
  await spill(t);
  if (økt === denne && økt.linje === linje) etterTrekket();
}

async function spill(t) {
  økt.i += 1;
  noter(t);
  merkTrekk(t);
  await brett.setPosition(t.fen, true);
}

// Trekket er gjort. Nå kan du se på fasiten og ideene, eller gå videre.
function etterTrekket(tilbake = false) {
  const { gjort, linje } = økt;
  const slutt = !linje[økt.i];
  økt.klar = true;
  si(`${gjort.san} er riktig.`, gjort.kommentar, 'riktig', gjort.prinsipp);
  if (slutt && !økt.talt) {
    økt.talt = true;
    if (linje.parti) { økt.rettet.add(linje); økt.ferdige = økt.rettet.size; tegnMeny(); } else {
      if (økt.bomILinja) { økt.kø.push(linje); økt.antall += 1; }
      økt.ferdige += 1;
    }
    visFramdrift();
  }
  if (!tilbake) {
    økt.visFasit = false;
    økt.visIdeer = !autoPå() && ideerPå && Boolean(gjort.hjelp);
  }
  tegnSvar();
  const siste = slutt && !økt.kø.length;
  if (siste) heia('ferdig');
  if (siste || !autoPå() || tilbake) return visNeste();
  const denne = økt;
  const nr = økt.klokke = (økt.klokke ?? 0) + 1;
  setTimeout(() => { if (økt === denne && økt.klokke === nr) fortsett(); }, slutt ? PAUSE.ferdig : PAUSE.underveis);
}

function visNeste() {
  økt.klokke = (økt.klokke ?? 0) + 1; // stopper den automatiske
  const siste = !økt.linje[økt.i] && !økt.kø.length;
  const knapp = $('neste');
  knapp.querySelector('span').textContent = siste ? 'Fullfør' : 'Neste';
  knapp.querySelector('use').setAttribute('href', `ikoner.svg?v=20261230-075157#${siste ? 'fullfor' : 'neste'}`);
  if (!knapp.hidden) return;
  knapp.hidden = false;
  knapp.focus({ preventScroll: true });
}

function fortsett() {
  tilNå();
  økt.klokke += 1;
  økt.gjort = null;
  nyttTrekk();
  $('neste').hidden = true;
  ryddBrettet();
  if (!økt.linje[økt.i]) return nyLinje();
  spør();
  videre();
}

function ferdig() {
  tell('fullfort', økt.rep);
  tilLista();
}

// ---------- Knappene over brettet ----------

const vårTur = () => økt.linje[økt.i]?.tur === økt.linje.rep.side;

const autoPå = () => (økt.rep.id === 'feil' ? autoFeil : auto);

function tegnKnapper() {
  const { gjort } = økt;
  const låst = gjort ? '' : 'gjør trekket først';
  tegnBla();
  // Knappene gjelder stillingen du er i, så brettet går dit først om du har bladd tilbake.
  const herfra = (handling) => () => { tilNå(); handling(); };
  settKnapper({
    fasit: gjort ? { på: Boolean(økt.visFasit) } : { på: Boolean(økt.gittOpp), navn: 'Gi opp og vis trekket', låst: vårTur() ? '' : 'vent på motstanderen' },
    ideer: { på: Boolean(økt.visIdeer), låst: låst || (gjort.hjelp ? '' : 'ikke skrevet ennå') },
    auto: { på: autoPå() },
  }, {
    fasit: herfra(() => (gjort ? bytt('visFasit') : giOpp())),
    ideer: herfra(() => { bytt('visIdeer'); ideerPå = økt.visIdeer; }),
    auto: () => { if (økt.rep.id === 'feil') autoFeil = !autoFeil; else auto = !auto; tegnKnapper(); if (økt.gjort) { if (autoPå() && !$('neste').hidden && (økt.linje[økt.i] || økt.kø.length)) fortsett(); else visNeste(); } },
    lær: () => {
      forlat();
      pauset = økt;
      location.hash = `${økt.linje.rep.id}/laer/${økt.linje.slice(0, økt.i).map((t) => encodeURIComponent(t.san)).join(',')}`;
    },
    lichess: () => { const nr = økt.ser ?? økt.i; forlat(); åpneLichess(økt.linje.slice(0, økt.i), nr, økt.linje.rep.side); },
  });
}

// Gir du opp, viser pila trekket, og du spiller det selv. Det teller ikke som husket, og kommer igjen i økta.
function giOpp() {
  const t = økt.linje[økt.i];
  økt.hjulpet = økt.gittOpp = true;
  ryddBrettet();
  si(`Riktig trekk er ${t.san}.`, t.kommentar, '', t.prinsipp, 'Spill det på brettet.');
  brett.addArrow(ARROW_TYPE.default, t.fra, t.til);
  tegnKnapper();
}

// ---------- Bla i trekkene så langt ----------

// økt.ser er hvor mange trekk som vises når du har bladd tilbake, og null når brettet står der du er. Å bla
// er ikke hjelp, for det viser bare trekk som er spilt. økt.klar er sann når ingen brikker er på vei.
function bla(til) {
  if (!økt?.klar) return;
  const { linje, i } = økt;
  til = Math.max(0, Math.min(til, i));
  if (til === (økt.ser ?? i)) return;
  if (til === i) return tilNå();
  if (økt.gjort) visNeste(); // stopper den automatiske
  økt.ser = til;
  ryddBrettet();
  prikker();
  brett.disableMoveInput();
  brett.setPosition(til ? linje[til - 1].fen : START, true);
  merkTrekk(linje[til - 1]);
  tegnBla();
}

function tilNå() {
  if (!økt || økt.ser === null) return;
  const { linje, i } = økt;
  økt.ser = null;
  brett.setPosition(i ? linje[i - 1].fen : START, true);
  merkTrekk(linje[i - 1]);
  if (økt.gjort) return tegnSvar();
  if (økt.gittOpp) giOpp(); else { tegnBla(); if (linje.parti && !økt.bommet) spørFeil(); }
  taImotTrekk();
}

function tegnBla() {
  const ser = økt.ser ?? økt.i;
  const celler = $('trekkliste').querySelectorAll('button');
  celler.forEach((k, n) => { if (n === ser - 1) k.setAttribute('aria-current', 'step'); else k.removeAttribute('aria-current'); });
  if (økt.ser !== null) celler[Math.max(ser - 1, 0)]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  $('blaførst').disabled = $('blatilbake').disabled = !økt.klar || !ser;
  $('blafram').disabled = !økt.klar || ser === økt.i;
}

$('blaførst').onclick = () => bla(0);
$('blatilbake').onclick = () => bla((økt.ser ?? økt.i) - 1);
$('blafram').onclick = () => bla((økt.ser ?? økt.i) + 1);
piltaster(() => økt, () => bla((økt.ser ?? økt.i) - 1), () => bla((økt.ser ?? økt.i) + 1));

// Ser du på stillingen et annet sted før du har svart, teller ikke svaret som husket.
function forlat() {
  if (økt.gjort) visNeste(); else økt.hjulpet = true;
}

function bytt(hva) {
  økt[hva] = !økt[hva];
  tegnSvar();
  visNeste();
}

function tegnSvar() {
  const { gjort } = økt;
  ryddBrettet();
  if (økt.visIdeer) visIdeer(gjort.hjelp, gjort.fen, $('hjelp'));
  if (økt.visFasit) brett.addArrow(ARROW_TYPE.default, gjort.fra, gjort.til);
  tegnKnapper();
}

// ---------- Feiltrekk ----------

// Hvert feiltrekk får et prinsipp, en grunn og et hint om planen vår. De vanligste er skrevet for hånd i
// tekster.json. Resten er laget på forhånd av verktoy/lag_feiltrekk.py. Mangler fila, går øvinga som før.
const PRINSIPP = { S: PRINSIPPER.sentrum, U: PRINSIPPER.utfordre, B: PRINSIPPER.brikkene, K: PRINSIPPER.kongen, G: PRINSIPPER.gratis };
const DOM = { d: 'Klart svakere enn vårt trekk.', l: 'Litt svakere enn vårt trekk.', s: 'Trekket går an, men følger ikke planen vår.' };
function hentFeil(rep) {
  rep.feiltrekk ??= fetch(`repertoar/feiltrekk/${encodeURIComponent(rep.id)}.json`, { cache: 'no-cache' }).then((s) => (s.ok ? s.json() : {})).catch(() => ({}));
}

async function grunn(rep, t, san) {
  hentFeil(rep);
  const alleFeil = await rep.feiltrekk;
  const sted = feilnøkkel(t.forelder.fen);
  const laget = alleFeil.stillinger?.[sted]?.[san] ?? [];
  const { hint, trekk: egne = {} } = feiltekster[rep.id]?.[sted] ?? {};
  const [prinsipp, tekst, svar, lapp] = egne[san] ?? [laget[1], alleFeil.tekster?.[laget[2] ?? 0], laget[3], laget[4]];
  return { prinsipp: PRINSIPP[prinsipp], tekst: tekst || DOM[laget[0]] || '', svar, lapp, hint };
}

async function bom(trekk, t, rep) {
  const denne = økt;
  const { i } = økt;
  const { prinsipp, tekst, svar, lapp, hint } = await grunn(rep, t, trekk.san);
  if (økt !== denne || økt.i !== i || økt.gjort) return;
  si(`${trekk.san} er ikke vårt trekk.`, tekst, 'feil', prinsipp, hint);
  brett.removeArrows();
  visFeil({ fra: trekk.from, til: trekk.to }, svar && { fra: svar.slice(0, 2), til: svar.slice(2, 4) }, lapp, t.forelder.fen);
}

function si(melding, forklaring, slag = '', prinsipp = '', hint = '') {
  $('melding').textContent = melding;
  $('melding').className = slag;
  heia(slag);
  $('prinsipp').textContent = prinsipp;
  $('forklaring').textContent = forklaring ?? '';
  $('hint').textContent = hint;
  $('melding').parentElement.scrollTop = 0;
}

function noter(t) {
  const celle = (tekst) => { const s = document.createElement('span'); s.textContent = tekst; return s; };
  if (t.tur === 'w') {
    const li = document.createElement('li');
    li.append(celle(`${t.forelder.fen.split(' ')[5]}.`));
    $('trekkliste').append(li);
  }
  const k = document.createElement('button');
  const nr = $('trekkliste').querySelectorAll('button').length + 1;
  k.textContent = t.san;
  k.onclick = () => bla(nr);
  $('trekkliste').lastElementChild.append(k);
  $('trekkliste').scrollLeft = $('trekkliste').scrollWidth;
}

// ---------- Oppstart ----------

// Adressene: #apning, #midtspill og #sluttspill er fasene. #italiensk/laer er læremodus, og
// #italiensk/laer/e4,e5 åpner den i en bestemt stilling. #italiensk/ov/tilfeldig og #italiensk/ov/start
// er treningsmodus. #prinsipp/sentrum er en artikkel. #feil/vidar er åpningsfeilene
// i partiene til Vidar, og #feil/vidar/forrige er de fra før forrige samling. #alle er alle åpningene, og der velger læremodus farge: #alle/laer/hvit.
const FASER = { apning: 'Åpningsspill', midtspill: 'Midtspill', sluttspill: 'Sluttspill' };

const DYBDE = { forside: 0, fase: 1, øving: 2, artikkel: 2 };
let synlig = null; // { side, adresse } for det som vises nå

// Hvor langt inn i historikken vi er, så veien tilbake til lista ikke går innom økter og læremodus igjen.
let dybde = 0;
let listedybde = null;
let erstatter = false;
function erstatt(adresse) { erstatter = true; location.replace(adresse); }
function tellDybde() {
  if (history.state?.dybde === undefined) history.replaceState({ dybde: synlig && !erstatter ? dybde + 1 : dybde }, '');
  erstatter = false;
  dybde = history.state.dybde;
}

// Nedover begynner du øverst. På vei tilbake kommer du til der du var.
history.scrollRestoration = 'manual';
const RULL = 'sjakk-rull';
const rull = () => { try { return JSON.parse(sessionStorage.getItem(RULL)) ?? {}; } catch { return {}; } };
function huskRull() {
  if (synlig) try { sessionStorage.setItem(RULL, JSON.stringify({ ...rull(), [synlig.adresse]: scrollY })); } catch { /* sperret lager */ }
}
addEventListener('click', huskRull, true);
addEventListener('pagehide', huskRull);

// Lista kan komme litt etter resten av sida, så vi prøver til den er høy nok, eller til du ruller selv.
function rullTil(y) {
  const slutt = performance.now() + 2000;
  let avbrutt = false;
  for (const h of ['wheel', 'touchstart', 'keydown']) addEventListener(h, () => { avbrutt = true; }, { once: true, passive: true });
  const prøv = () => {
    if (avbrutt) return;
    scrollTo(0, y);
    if (Math.abs(scrollY - y) > 2 && performance.now() < slutt) requestAnimationFrame(prøv);
  };
  prøv();
}

function vis(side, tittel) {
  const adresse = location.hash.slice(1);
  const type = performance.getEntriesByType('navigation')[0]?.type;
  const tilbake = synlig ? DYBDE[side] < DYBDE[synlig.side] : type !== 'navigate' || document.referrer.includes('taktikk.html');
  tellDybde();
  synlig = { side, adresse };
  for (const id of ['forside', 'fase', 'øving', 'artikkel']) $(id).hidden = id !== side;
  document.title = tittel ? `${tittel} – 3 svake bønder` : '3 svake bønder';
  if (tilbake) rullTil(rull()[adresse] ?? 0); else scrollTo(0, 0);
}

// Kom du fra lista, går vi tilbake til den. Da fører ikke nettleserens tilbakeknapp inn i økta igjen.
function tilLista() {
  if (listedybde !== null && listedybde < dybde) history.go(listedybde - dybde); else erstatt('#apning');
}

function rute() {
  let adresse = '';
  try { adresse = decodeURIComponent(location.hash.slice(1)); } catch { /* ødelagt adresse */ }
  const [id, modus, slag] = adresse.split('/');
  økt = null;
  lukkLære();
  if (brett) ryddBrettet();
  brett?.disableMoveInput();

  if (id === 'sluttspill' && modus) {
    const lenke = [...$('sluttspill-liste').querySelectorAll('a')].find((a) => a.hash === `#sluttspill/${modus}`);
    if (!lenke) return erstatt('#sluttspill');
    const navn = lenke.textContent.trim();
    vis('artikkel', navn);
    return åpneArtikkel({
      fil: `sluttspill/${modus}.html`,
      navn,
      tilbake: { href: '#sluttspill', navn: FASER.sluttspill },
    });
  }
  if (Object.hasOwn(FASER, id)) {
    vis('fase', FASER[id]);
    $('fasetittel').textContent = FASER[id];
    for (const f of document.querySelectorAll('[data-fase]')) f.hidden = f.dataset.fase !== id;
    pauset = null;
    if (id === 'apning') {
      listedybde = dybde;
      if (alle) {
        tegnÅpningsfeil(repertoarer);
        tegnDybde($('dybdevalg'), alle);
        tegnListe();
      }
    }
    return;
  }
  if (id === 'prinsipp' && Object.hasOwn(PRINSIPPER, modus)) {
    vis('artikkel', PRINSIPPER[modus]);
    return åpnePrinsipp(modus);
  }
  const rep = id === 'feil' ? finnFeil(modus, slag, repertoarer) : id === 'alle' ? alle : repertoarer.find((r) => r.id === id && !r.feil);
  if (!rep && id === 'feil') return erstatt('#apning');
  if (!rep) return vis('forside');
  // Eldre lenker peker på en side der man valgte modus. Nå ligger valget i lista.
  const feil = id === 'feil';
  if (!feil && modus !== 'laer' && modus !== 'ov') return erstatt('#apning');
  const lære = modus === 'laer';
  vis('øving', rep.navn);
  $('tittel').textContent = rep.navn;
  $('tilannen').textContent = lære ? 'Øv' : 'Lær';
  $('tilannen').href = `#${lære ? pauset?.adresse ?? `${rep.id}/ov` : `${rep.id}/laer`}`;
  $('tilannen').hidden = feil; // boka i knapperaden åpner stillingen i læremodus
  $('parti').hidden = $('feilvalg').hidden = !feil;
  $('øvevalg').hidden = $('øvedybde').hidden = lære || feil;
  if (!lære && !feil) tegnDybde($('øvedybde'), rep);
  $('lærside').hidden = !lære;
  $('spillside').hidden = $('spillknapper').hidden = lære;
  $('lærknapper').hidden = !lære;
  const valgt = slag === 'start' ? 'start' : 'tilfeldig';
  for (const [navn, el] of [['start', $('frastart')], ['tilfeldig', $('tilfeldig')]]) {
    el.href = `#${rep.id}/ov/${navn}`;
    if (navn === valgt) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  }
  if (lære) { brett = hentBrett(); return åpneLære(rep, slag); }
  if (pauset?.adresse === adresse) {
    økt = pauset;
    pauset = null;
    return tegnStilling();
  }
  start(rep, feil ? 'feil' : valgt, adresse);
}

$('neste').onclick = fortsett;
const vanligKlikk = (h) => !(h.metaKey || h.ctrlKey || h.shiftKey || h.altKey);
for (const id of ['opp', 'oppartikkel']) {
  $(id).onclick = (h) => {
    if (vanligKlikk(h) && h.currentTarget.hash === '#apning') { h.preventDefault(); tilLista(); }
  };
}
// Å bytte treningsform er et valg på sida, ikke et nytt sted å gå tilbake til.
for (const a of [$('frastart'), $('tilfeldig'), ...$('feilperiode').children]) {
  a.onclick = (h) => { if (vanligKlikk(h)) { h.preventDefault(); erstatt(a.href); } };
}
$('tema').onclick = () => {
  const mørk = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = mørk ? 'dark' : 'light';
  try { localStorage.setItem('theme', mørk ? 'dark' : 'light'); } catch { /* sperret lager */ }
};

tegnPrinsipper();
try {
  const oversikt = await (await fetch('repertoar/index.json', { cache: 'no-cache' })).json();
  [repertoarer] = await Promise.all([Promise.all(oversikt.map(hent)), hentÅpningsfeil()]);
  alle = samle();
  fetch('repertoar/feiltrekk/tekster.json', { cache: 'no-cache' }).then((s) => s.json()).then((f) => { feiltekster = f; }).catch(() => { /* standardtekstene holder */ });
} catch {
  $('liste').textContent = 'Repertoarene kunne ikke lastes. Sjekk at repertoar/index.json er gyldig.';
}
addEventListener('hashchange', rute);
rute();
