import { Chess } from '../vendor/chess.js';
import { INPUT_EVENT_TYPE, COLOR } from '../vendor/cm-chessboard/src/Chessboard.js';
import { ARROW_TYPE } from '../vendor/cm-chessboard/src/extensions/arrows/Arrows.js';
import { lesPgn, linjer, nøkkel, feilnøkkel } from './pgn.js?v=20270102-113610';
import * as framgang from './framgang.js?v=20270102-113610';
import { $, vent, START, hentBrett, snu, heia, prikker, merkTrekk, piltaster } from './brett.js?v=20270102-113610';
import { visIdeer, visFeil, fjernLapper } from './lapper.js?v=20270102-113610';
import { settKnapper, åpneLichess } from './knapperad.js?v=20270102-113610';
import { minibrett } from './minibrett.js?v=20270102-113610';
import { PRINSIPPER, tegnPrinsipper, åpnePrinsipp, åpneArtikkel } from './prinsipper.js?v=20270102-113610';
import { hentÅpningsfeil, tegnÅpningsfeil, finnFeil, tegnParti, tegnFeilmeny, erRettet, lagreRettet } from './feil.js?v=20270102-113610';
import { åpneUtforsk, lukkUtforsk } from './utforsk.js?v=20270102-113610';
import { fliser, flislinjer, lagreFlis, tegnFliser } from './sti.js?v=20270102-113610';
import { mestretKnapp, nivåmerke, visGuideIListe } from './sluttspill.js?v=20270102-113610';
import { hentValg, lagValg, kjent, merke, skjemamerke, notasjon } from './valg.js?v=20270102-113610';

const PER_ØKT = 10;
const PAUSE = { underveis: 600, ferdig: 2000, motstander: 200 }; // så lenge svaret står når «Automatisk neste» er på
const AVSPILLING = { start: 300, mellom: 70 }; // pausene når trekkene fram til stillingen spilles av
const roligBrett = matchMedia('(prefers-reduced-motion: reduce)');

let repertoarer = [];
let alle = null; // alle åpningene samlet
let valgene = []; // det du velger mellom i lista, som italiensk og siciliansk
let brett = null;
let økt = null; // { rep, modus, adresse, flis, lærer, feil, kø, linje, i, bommet, hjulpet, gjort, talt, ferdige, antall, visFasit, visIdeer }
let pauset = null; // økta du forlot for å se på stillingen i Utforsk
let auto = true;
let autoFeil = false; // i partiene våre blir forklaringen stående til du går videre
let ideerLinje = true; // vises når hele linja er ferdig
let ideerEnkelt = false; // øver du på en enkelt stilling, må du be om dem
let resultat = null; // { id, tekst } om flisa du nettopp gjorde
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

// Alle åpningene som én. I Utforsk slås de sammen til ett tre for hver farge.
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
const kortene = (rep) => [...new Set(rep.linjer.flatMap((l) => egne(l.rep, l).map((t) => kortId(l.rep, t))))];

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

// Lenka til artikkelen om åpningen.
function tilÅpning(rep, innhold) {
  const a = document.createElement('a');
  a.href = `#${rep.id}`;
  a.append(innhold);
  return a;
}

// Alle åpninger samlet har ingen sti av fliser.
const modusene = (rep) => [...(rep.id === 'alle' ? [] : [['Lær', 'laer']]), ['Utforsk', 'utforsk'], ['Øv', 'ov']].map(([ord, vei]) => {
  const a = document.createElement('a');
  a.className = 'knapp';
  a.href = `#${rep.id}/${vei}`;
  a.textContent = ord;
  a.setAttribute('aria-label', `${ord}: ${rep.navn}`);
  return a;
});

function åpneÅpning(rep) {
  const farge = rep.side === 'b' ? 'som svart' : 'som hvit';
  const neste = valgene[(valgene.indexOf(rep) + 1) % valgene.length];
  const liten = document.createElement('small');
  liten.textContent = farge;
  vis('artikkel', `${rep.navn} ${farge}`);
  return åpneArtikkel({
    fil: `apninger/${rep.id}.html`,
    navn: rep.navn,
    tittel: [merke(rep, 56), `${rep.navn} `, liten],
    valg: modusene(rep),
    tilbake: { href: '#apning', navn: FASER.apning },
    neste: { navn: neste.navn, href: `#${neste.id}` },
  });
}

function rad(rep) {
  const li = document.createElement('li');
  li.className = 'rad';
  const tekst = document.createElement('div');
  const navn = document.createElement('h3');
  navn.append(rep.merke ? tilÅpning(rep, rep.navn) : rep.navn);
  tekst.append(navn);
  if (rep.feil) {
    const feil = document.createElement('p');
    feil.className = 'feil';
    feil.textContent = `${rep.fil} kan ikke leses. ${rep.feil}.`;
    tekst.append(feil);
    li.append(tekst);
    return li;
  }
  if (rep.merke) {
    const trekk = document.createElement('p');
    trekk.className = 'notasjon';
    trekk.append(...notasjon(rep));
    tekst.append(trekk);
  }
  tekst.append(bar(rep));
  const valg = document.createElement('span');
  valg.className = 'radvalg';
  valg.append(...modusene(rep));
  const bilde = rep.merke ? tilÅpning(rep, merke(rep, 64)) : minibrett(START, rep.side);
  if (rep.merke) { bilde.tabIndex = -1; bilde.ariaHidden = 'true'; } // navnet ved siden av er samme lenke
  li.append(bilde, tekst, valg);
  return li;
}

function tegnListe() {
  $('alleliste').replaceChildren(rad(alle));
  $('liste').replaceChildren(...[['Som hvit', 'w'], ['Som svart', 'b']].map(([tittel, side]) => [tittel, [...valgene, ...repertoarer.filter((r) => r.feil)].filter((r) => r.side === side)]).map(([tittel, reps]) => {
    const gruppe = document.createElement('section');
    const ul = document.createElement('ul');
    ul.className = 'liste';
    ul.append(...reps.map(rad));
    const h = document.createElement('h2');
    h.textContent = tittel;
    gruppe.append(h, ul);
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
  for (const linje of rep.linjer) {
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

// Feilene som er igjen. Er alle rettet, kan du gå gjennom dem på nytt.
const urettet = (linjer) => (linjer.every(erRettet) ? [...linjer] : linjer.filter((l) => !erRettet(l)));
const antallRettet = (rep) => rep.linjer.filter(erRettet).length;

// Først trekkene du er i ferd med å glemme, så nye fra de første trekkene og innover, og til slutt resten.
function velg(rep, modus) {
  if (rep.id === 'feil') return urettet(rep.linjer); // det nyeste først
  if (modus === 'start') {
    const linjer = rep.linjer.filter(klar);
    const fra = linjer.length ? linjer : rep.linjer;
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
  const feil = rep.id === 'feil';
  økt = { rep, modus, adresse, kø, ferdige: feil ? antallRettet(rep) : 0, antall: feil ? rep.linjer.length : kø.length };
  nyLinje();
}

// En flis i læremodus. Skal du lære linjene, står trekket og forklaringen der med en gang, og ingenting teller som
// husket. Testen er som treningsmodus, men går gjennom alle linjene så langt.
function startFlis(rep, flis, adresse) {
  tell('laer', rep);
  brett = hentBrett();
  const lærer = flis.slag === 'lær';
  const kø = flislinjer(lærer ? flis.linjer : stokk(flis.linjer));
  økt = { rep, modus: 'laer', adresse, flis, lærer, feil: 0, kø, ferdige: 0, antall: kø.length };
  nyLinje();
}

// Bom og hjelp følger ett trekk, også når du er innom Utforsk imens.
const nyttTrekk = () => { økt.bommet = økt.hjulpet = økt.gittOpp = false; };

function nyLinje() {
  const linje = økt.kø.shift();
  if (!linje) return ferdig();
  Object.assign(økt, { linje, i: linje.fra ?? 0, gjort: null, talt: false, rent: true });
  nyttTrekk();
  hentFeil(linje.rep);
  tegnStilling(true);
}

// Fra menyen: partiet du velger, og så de som er igjen etter det, og til slutt de før.
function velgParti(linje) {
  const { linjer } = økt.rep;
  const n = linjer.indexOf(linje);
  økt.kø = [linje, ...urettet([...linjer.slice(n + 1), ...linjer.slice(0, n)])];
  økt.klokke = (økt.klokke ?? 0) + 1; // stopper den automatiske
  nyLinje();
}

const tegnMeny = () => { if (økt.rep.id === 'feil') tegnFeilmeny(økt.rep, økt.linje, velgParti); };

// Setter opp brettet og partiskjemaet slik økta står nå. Brukes også når du kommer tilbake til en økt.
// Er stillingen ny, og starter den midt i en linje, spilles trekkene fram til den av først.
async function tegnStilling(ny = false) {
  const denne = økt;
  const { linje, i } = økt;
  const { side } = linje.rep;
  visFramdrift();
  tegnMeny();
  if (linje.parti) tegnParti(linje);
  økt.klar = false;
  økt.ser = null;
  økt.avspilling = null;
  økt.venter = false;
  økt.ønsket = null;
  $('trekkliste').replaceChildren();
  $('neste').hidden = true;
  ryddBrettet();
  brett.disableMoveInput();
  brett.removeMarkers();
  await snu(side === 'w' ? COLOR.white : COLOR.black);
  if (økt !== denne || økt.linje !== linje) return;
  if (ny && i && !roligBrett.matches) {
    if (!await spillAv()) return;
  } else {
    brett.setPosition(i ? linje[i - 1].fen : START, false);
    linje.slice(0, i).forEach(noter);
    if (i) merkTrekk(linje[i - 1]);
  }
  visLinje();
  if (økt.gjort) return etterTrekket(true);
  spør();
  videre();
  if (økt.gittOpp) giOpp();
}

// Viser hvordan stillingen har oppstått, trekk for trekk. økt.i står der økta er hele tida, så du kan gå til
// Utforsk eller Lichess imens. Et trykk på brettet eller pil høyre hopper til stillingen, og blar du tilbake,
// stopper den der. avspilling.n er hvor mange trekk som er vist.
// Svarer false når du har gått videre til noe annet før den er ferdig.
async function spillAv() {
  const denne = økt;
  const { linje, i } = økt;
  const avspilling = økt.avspilling = { hopp: false, n: 0 };
  const gyldig = () => økt === denne && økt.avspilling === avspilling;
  brett.setPosition(START, false);
  si('Slik oppsto stillingen.', '');
  visLinje(0);
  tegnKnapper();
  await vent(AVSPILLING.start);
  for (let n = 0; n < i; n += 1) {
    if (!gyldig()) return false;
    noter(linje[n]);
    merkTrekk(linje[n]);
    visLinje(n + 1);
    avspilling.n = n + 1;
    tegnBla();
    await brett.setPosition(linje[n].fen, !avspilling.hopp);
    if (!avspilling.hopp) await vent(AVSPILLING.mellom);
  }
  if (!gyldig()) return false;
  økt.avspilling = null;
  return true;
}
const hoppOver = () => { if (økt?.avspilling) økt.avspilling.hopp = true; };
$('brett').addEventListener('pointerdown', hoppOver);

// Blar du tilbake før det er din tur, gjøres resten av trekkene ferdig uten å vises, også motstanderens siste.
// Da er økta klar til svar, og brettet viser trekket du ba om.
function stopp(til) {
  const { linje, i, avspilling } = økt;
  økt.avspilling = null;
  økt.venter = false;
  if (avspilling) linje.slice(avspilling.n, i).forEach(noter);
  for (; !vårTur(); økt.i += 1) noter(linje[økt.i]);
  økt.klar = true;
  spør();
  bla(til);
}


function visFramdrift() {
  $('framdrift').max = økt.antall;
  $('framdrift').value = økt.ferdige;
  const gull = økt.gull ?? [];
  $('framdrift').dataset.gull = gull.join(' ');
  $('framdrift').setAttribute('aria-label', gull.length ? `Ferdig, ${gull.length} uten feil` : 'Ferdig');
}

const nøyaktig = (antall = økt.i) => økt.linje.slice(0, antall).findLast((t) => t.navn)?.navn ?? '';

// Merket for linja du er i, når du øver på alle åpningene. Har du valgt en, står merket i tittelen.
function visLinje(antall = økt.i) {
  $('linjenavn').hidden = økt.rep.id !== 'alle' && !økt.lærer;
  if (økt.lærer) {
    const b = document.createElement('b');
    b.textContent = `Linje ${Math.min(økt.ferdige + 1, økt.antall)} av ${økt.antall}`;
    return $('linjenavn').replaceChildren(b, nøyaktig(antall) === økt.rep.navn ? '' : nøyaktig(antall));
  }
  if (økt.rep.id !== 'alle') return;
  const valg = kjent(økt.linje.rep.side, økt.linje.slice(0, antall));
  const navn = nøyaktig(antall);
  const b = document.createElement('b');
  b.textContent = valg?.navn ?? navn;
  $('linjenavn').replaceChildren(...(valg ? [merke(valg, 36)] : []), b, valg && navn !== valg.navn ? navn : '');
}

function spør() {
  if (økt.linje.parti) return spørFeil();
  visLinje();
  if (økt.lærer) return si('Motstanderen trekker.', '');
  si('Hva er riktig trekk?', økt.rep.id === 'alle' || nøyaktig() === økt.rep.navn ? '' : nøyaktig());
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
    økt.venter = true; // motstanderen skal trekke, men du kan bla så lenge
    tegnBla();
    await vent(PAUSE.motstander);
    if (!gyldig()) return;
    økt.venter = false;
    await spill(linje[i]);
    if (økt !== denne || økt.linje !== linje) return;
    spør();
    return videre();
  }
  taImotTrekk();
  økt.klar = true;
  tegnBla();
  const { ønsket } = økt;
  økt.ønsket = null;
  if (økt.lærer) visLærtrekk();
  if (ønsket !== null) bla(ønsket);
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
    // Bare det du husker selv, teller. En bom stopper deg ikke: linja er gjort når du har funnet trekkene.
    if (økt.lærer) return riktig(t), true;
    if (økt.bommet || økt.hjulpet) { økt.feil += 1; økt.rent = false; }
    else framgang.svar(kortId(rep, t), true);
    riktig(t);
    return true;
  }
  if (rep.svar[nøkkel(t.forelder.fen)].has(trekk.san)) {
    si('Også riktig. Finn det andre trekket.', '');
    return false;
  }
  if (!økt.lærer && !økt.bommet) { økt.bommet = true; framgang.svar(kortId(rep, t), false); }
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
    if (linje.parti) { lagreRettet(linje); økt.ferdige = antallRettet(økt.rep); tegnMeny(); } else {
      // Det du lærer, er ikke en prøve, så gull får du bare når du har husket hele linja selv.
      if (økt.rent && !økt.lærer) (økt.gull ??= []).push(økt.ferdige);
      økt.ferdige += 1;
    }
    visFramdrift();
  }
  if (!tilbake) {
    økt.visFasit = false;
    økt.visIdeer = slutt && (helLinje() || !autoPå()) && ideerStår() && Boolean(gjort.hjelp);
  }
  tegnSvar();
  const siste = slutt && !økt.kø.length;
  if (siste) heia('ferdig');
  if (siste || !autoPå() || tilbake || (helLinje() && økt.visIdeer)) return visNeste(); // ideene står til du går videre
  const denne = økt;
  const nr = økt.klokke = (økt.klokke ?? 0) + 1;
  setTimeout(() => { if (økt === denne && økt.klokke === nr) fortsett(); }, slutt ? PAUSE.ferdig : PAUSE.underveis);
}

function visNeste() {
  økt.klokke = (økt.klokke ?? 0) + 1; // stopper den automatiske
  const siste = !økt.linje[økt.i] && !økt.kø.length;
  const knapp = $('neste');
  knapp.querySelector('span').textContent = siste ? 'Fullfør' : 'Neste';
  knapp.querySelector('use').setAttribute('href', `ikoner.svg?v=20270102-113610#${siste ? 'fullfor' : 'neste'}`);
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
  økt.ønsket = null;
  ryddBrettet();
  if (!økt.linje[økt.i]) return nyLinje();
  spør();
  videre();
}

function ferdig() {
  tell('fullfort', økt.rep);
  if (økt.flis) return flisFerdig();
  tilLista();
}

// ---------- Knappene over brettet ----------

const vårTur = () => økt.linje[økt.i]?.tur === økt.linje.rep.side;

const autoPå = () => (økt.rep.id === 'feil' ? autoFeil : auto);
// Trusler og ideer hører til slutten av linja, så de ikke er i veien mens du spiller den.
const helLinje = () => !økt.linje.id && !økt.linje.parti;
const linjaFerdig = () => Boolean(økt.gjort) && !økt.linje[økt.i];
const ideerStår = () => (helLinje() ? ideerLinje : ideerEnkelt);
const settIdeer = (på) => { if (helLinje()) ideerLinje = på; else ideerEnkelt = på; };

function tegnKnapper() {
  const { gjort } = økt;
  const blar = økt.ser !== null && økt.ser !== undefined;
  tegnBla();
  // Knappene gjelder stillingen du er i, så brettet går dit først om du har bladd tilbake.
  const herfra = (handling) => () => { tilNå(); handling(); };
  settKnapper({
    fasit: økt.lærer && !gjort ? { på: !blar && vårTur(), låst: 'trekket står på brettet' } : gjort ? { på: Boolean(økt.visFasit) } : { på: Boolean(økt.gittOpp), navn: 'Gi opp og vis trekket', låst: økt.avspilling ? 'vent på stillingen' : vårTur() ? '' : 'vent på motstanderen' },
    ideer: !linjaFerdig() ? { på: false, låst: 'når linja er ferdig' } : blar ? { på: ideerStår() } : { på: Boolean(økt.visIdeer), låst: gjort.hjelp ? '' : 'ikke skrevet ennå' },
    auto: { på: autoPå() },
  }, {
    fasit: herfra(() => (gjort ? bytt('visFasit') : giOpp())),
    ideer: () => {
      if (!blar) { bytt('visIdeer'); settIdeer(økt.visIdeer); return; }
      settIdeer(!ideerStår());
      økt.visIdeer = ideerStår() && Boolean(gjort.hjelp);
      tegnKnapper();
      visIdeerHer();
    },
    auto: () => { if (økt.rep.id === 'feil') autoFeil = !autoFeil; else auto = !auto; tegnKnapper(); if (økt.gjort) { if (autoPå() && !$('neste').hidden && (økt.linje[økt.i] || økt.kø.length)) fortsett(); else visNeste(); } },
    lær: () => {
      forlat();
      pauset = økt;
      const sti = økt.linje.slice(0, økt.i);
      // Den vanligste åpningen som har stillingen, når du ikke har valgt en selv.
      const har = (v) => { let n = v.rot; for (const t of sti) n = n?.barn.find((b) => b.san === t.san); return n; };
      const valg = økt.rep.merke ? økt.rep : valgene.find((v) => v.side === økt.linje.rep.side && har(v));
      location.hash = `${valg.id}/utforsk/${sti.map((t) => encodeURIComponent(t.san)).join(',')}`;
    },
    lichess: () => { const nr = økt.ser ?? økt.i; forlat(); åpneLichess(økt.linje.slice(0, økt.i), nr, økt.linje.rep.side); },
  });
}

// Når du lærer, vises trekket og grunnen til det, og så gjør du trekket selv.
function visLærtrekk() {
  const t = økt.linje[økt.i];
  ryddBrettet();
  si(`Spill ${t.san}.`, t.kommentar, '', t.prinsipp);
  brett.addArrow(ARROW_TYPE.default, t.fra, t.til);
  tegnKnapper();
}

// Gir du opp, viser pila trekket, og du spiller det selv. Det teller ikke som husket.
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
  if (!økt) return;
  if (økt.avspilling && til >= økt.avspilling.n) return hoppOver();
  if (økt.avspilling || økt.venter) return stopp(til);
  if (!økt.klar) { if (!økt.gjort) økt.ønsket = til; return; } // brikka er på vei, så vi blar når den er framme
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
  tegnKnapper();
  visIdeerHer();
}

// Trusler og ideer følger med når du blar i en ferdig linje, så lenge knappen står på.
function visIdeerHer() {
  const t = økt.linje[økt.ser - 1];
  if (!linjaFerdig() || !ideerStår() || !t?.hjelp) return ryddBrettet();
  visIdeer(t.hjelp, t.fen, $('hjelp'));
}

function tilNå() {
  if (!økt || økt.ser === null) return;
  const { linje, i } = økt;
  økt.ser = null;
  brett.setPosition(i ? linje[i - 1].fen : START, true);
  merkTrekk(linje[i - 1]);
  if (økt.gjort) return tegnSvar();
  ryddBrettet();
  if (økt.lærer) visLærtrekk(); else if (økt.gittOpp) giOpp(); else { tegnKnapper(); if (linje.parti && !økt.bommet) spørFeil(); }
  taImotTrekk();
}

// Hvor mange trekk brettet viser nå.
const viser = () => økt.avspilling?.n ?? økt.ser ?? økt.i;

function tegnBla() {
  const ser = viser();
  const kan = økt.klar || økt.avspilling || økt.venter;
  const celler = $('trekkliste').querySelectorAll('button');
  celler.forEach((k, n) => { if (n === ser - 1) k.setAttribute('aria-current', 'step'); else k.removeAttribute('aria-current'); });
  // Bare partiskjemaet ruller, ikke sida, så brettet står i ro på mobil.
  const kolonne = økt.ser !== null && celler[Math.max(ser - 1, 0)]?.parentElement;
  if (kolonne) {
    const liste = $('trekkliste'), a = kolonne.getBoundingClientRect(), b = liste.getBoundingClientRect();
    liste.scrollLeft += Math.min(0, a.left - b.left) + Math.max(0, a.right - b.right);
  }
  $('blaførst').disabled = $('blatilbake').disabled = !kan || !ser;
  $('blafram').disabled = !kan || ser === økt.i;
}

$('blaførst').onclick = () => bla(0);
$('blatilbake').onclick = () => bla(viser() - 1);
$('blafram').onclick = () => bla(viser() + 1);
piltaster(() => økt, () => bla(viser() - 1), () => bla(viser() + 1));

// På smale skjermer står knappene rett under brettet, på linje med spørsmålet, så du slipper å rulle ned til dem.
const smal = matchMedia('(max-width: 760px)');
const blaknapper = $('blaførst').parentElement;
const skjema = blaknapper.parentElement;
blaknapper.id = 'blaknapper';
const plasserBla = () => (smal.matches ? $('spillside').querySelector('.beskjed').before(blaknapper) : skjema.append(blaknapper));
smal.addEventListener('change', plasserBla);
plasserBla();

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
  if (økt.lærer) brett.addArrow(ARROW_TYPE.default, t.fra, t.til);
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
  k.append(t.san, ...skjemamerke(økt.linje.rep.side, økt.linje.slice(0, nr)));
  k.onclick = () => bla(nr);
  $('trekkliste').lastElementChild.append(k);
  $('trekkliste').scrollLeft = $('trekkliste').scrollWidth;
}

// ---------- Oppstart ----------

// Adressene: #apning, #midtspill og #sluttspill er fasene. #italiensk er artikkelen om åpningen, #italiensk/laer er stien i læremodus,
// og #italiensk/laer/3 er den tredje flisa. #italiensk/utforsk er Utforsk, og #italiensk/utforsk/e4,e5 åpner den i en bestemt stilling. #italiensk/ov/tilfeldig og #italiensk/ov/start
// er treningsmodus. #prinsipp/sentrum er en artikkel. #feil/vidar er åpningsfeilene
// i partiene til Vidar, og #feil/vidar/forrige er de fra før forrige samling. #alle er alle åpningene, og der har Utforsk hvit eller svart: #alle/utforsk/svart.
// Utforsk het læremodus før, så gamle adresser som #italiensk/laer/e4,e5 sendes dit.
const FASER = { apning: 'Åpningsspill', midtspill: 'Midtspill', sluttspill: 'Sluttspill' };

const STRATEGI = { bondekjeden: 'Bondekjeden' }; // #strategi/bondekjeden er læresida, og øvinga er strategi.html

const DYBDE = { forside: 0, fase: 1, stien: 1.5, øving: 2, artikkel: 2 };
let synlig = null; // { side, adresse } for det som vises nå

// Hvor langt inn i historikken vi er, så veien tilbake til lista ikke går innom økter og Utforsk igjen.
let dybde = 0;
let listedybde = null;
let stidybde = null; // { id, dybde } for stien du var på sist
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
  const tilbake = synlig ? DYBDE[side] < DYBDE[synlig.side] : type !== 'navigate' || /(taktikk|strategi)\.html/.test(document.referrer);
  tellDybde();
  synlig = { side, adresse };
  for (const id of ['forside', 'fase', 'stien', 'øving', 'artikkel']) $(id).hidden = id !== side;
  document.title = tittel ? `${tittel} – 3 svake bønder` : '3 svake bønder';
  if (tilbake) rullTil(rull()[adresse] ?? 0); else scrollTo(0, 0);
}

// Kom du fra lista, går vi tilbake til den. Da fører ikke nettleserens tilbakeknapp inn i økta igjen.
function tilLista() {
  if (listedybde !== null && listedybde < dybde) history.go(listedybde - dybde); else erstatt('#apning');
}

function tilSti(rep) {
  if (stidybde?.id === rep.id && stidybde.dybde < dybde) history.go(stidybde.dybde - dybde); else erstatt(`#${rep.id}/laer`);
}

function flisFerdig() {
  const { rep, flis, feil } = økt;
  lagreFlis(rep, flis, feil);
  const navn = flis.slag === 'lær' ? 'Linjene er gjennomgått.' : feil ? `Testen er gjort, med ${feil} feil. Uten feil blir den gull.` : 'Testen er gjort uten feil.';
  resultat = { id: rep.id, tekst: navn };
  tilSti(rep);
}

function åpneSti(rep) {
  vis('stien', `Lær ${rep.navn}`);
  stidybde = { id: rep.id, dybde };
  pauset = null;
  $('stitittel').replaceChildren(merke(rep, 44), rep.navn);
  $('stivalg').replaceChildren(...modusene(rep).slice(1));
  $('stitekst').textContent = resultat?.id === rep.id ? resultat.tekst : 'Hver flis åpner den neste. En test uten feil blir gull.';
  resultat = null;
  tegnFliser($('fliser'), rep);
}

function rute() {
  let adresse = '';
  try { adresse = decodeURIComponent(location.hash.slice(1)); } catch { /* ødelagt adresse */ }
  const [id, modus, slag] = adresse.split('/');
  økt = null;
  lukkUtforsk();
  if (brett) ryddBrettet();
  brett?.disableMoveInput();

  if (id === 'sluttspill' && modus) {
    const lenke = [...$('sluttspill-liste').querySelectorAll('a')].find((a) => a.hash === `#sluttspill/${modus}`);
    if (!lenke) return erstatt('#sluttspill');
    const gruppe = lenke.closest('details');
    visGuideIListe(lenke);
    const navn = lenke.getAttribute('aria-label') ?? lenke.textContent.trim();
    vis('artikkel', navn);
    return åpneArtikkel({
      fil: `sluttspill/${modus}.html`,
      navn,
      brikker: gruppe.querySelector('.sluttspill-brikker'),
      valg: [mestretKnapp(lenke), nivåmerke(lenke)],
      tilbake: { href: '#sluttspill', navn: FASER.sluttspill },
    });
  }
  if (id === 'strategi' && Object.hasOwn(STRATEGI, modus)) {
    const øv = document.createElement('a');
    øv.className = 'knapp';
    øv.href = `strategi.html#${modus}/velg`;
    øv.textContent = 'Øv';
    vis('artikkel', STRATEGI[modus]);
    return åpneArtikkel({ fil: `strategi/${modus}.html`, navn: STRATEGI[modus], valg: [øv], tilbake: { href: '#midtspill', navn: FASER.midtspill } });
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
        tegnListe();
      }
    }
    return;
  }
  if (id === 'prinsipp' && Object.hasOwn(PRINSIPPER, modus)) {
    vis('artikkel', PRINSIPPER[modus]);
    return åpnePrinsipp(modus);
  }
  const rep = id === 'feil' ? finnFeil(modus, slag, repertoarer) : id === 'alle' ? alle : valgene.find((r) => r.id === id);
  if (!rep && id === 'feil') return erstatt('#apning');
  if (!rep) return vis('forside');
  const feil = id === 'feil';
  if (!feil && !['laer', 'utforsk', 'ov'].includes(modus)) return rep.merke ? åpneÅpning(rep) : erstatt('#apning');
  let flis = null;
  if (modus === 'laer' && !feil) {
    if (id === 'alle' || (slag && !/^\d+$/.test(slag))) return erstatt(`#${id}/utforsk${slag ? `/${slag}` : ''}`);
    if (!slag) return åpneSti(rep);
    flis = fliser(rep)[slag - 1];
    if (!flis?.åpen) return erstatt(`#${id}/laer`);
  }
  const lære = modus === 'utforsk' && !feil;
  vis('øving', rep.navn);
  $('tittel').replaceChildren(...(rep.merke ? [merke(rep, 44)] : []), rep.navn);
  $('tilannen').textContent = lære ? pauset?.flis ? 'Lær' : 'Øv' : 'Utforsk';
  $('tilannen').href = `#${lære ? pauset?.adresse ?? `${rep.id}/ov` : `${rep.id}/utforsk`}`;
  $('tilannen').hidden = feil || Boolean(flis); // boka i knapperaden åpner stillingen i Utforsk
  $('opp').href = flis ? `#${rep.id}/laer` : '#apning';
  $('oppnavn').textContent = flis ? 'Alle flisene' : FASER.apning;
  $('parti').hidden = $('feilvalg').hidden = !feil;
  $('fargevalg').hidden = !lære || rep.id !== 'alle';
  for (const k of $('fargevalg').children) k.setAttribute('aria-pressed', String(k.dataset.farge === (slag === 'svart' ? 'svart' : 'hvit')));
  $('øvevalg').hidden = lære || feil || Boolean(flis);
  $('lærside').hidden = !lære;
  $('spillside').hidden = $('spillknapper').hidden = lære;
  $('lærknapper').hidden = !lære;
  const valgt = slag === 'start' ? 'start' : 'tilfeldig';
  for (const [navn, el] of [['start', $('frastart')], ['tilfeldig', $('tilfeldig')]]) {
    el.href = `#${rep.id}/ov/${navn}`;
    if (navn === valgt) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  }
  if (lære) { brett = hentBrett(); return åpneUtforsk(rep, slag); }
  if (pauset?.adresse === adresse) {
    økt = pauset;
    pauset = null;
    return tegnStilling();
  }
  if (flis) return startFlis(rep, flis, adresse);
  start(rep, feil ? 'feil' : valgt, adresse);
}

$('neste').onclick = fortsett;
const vanligKlikk = (h) => !(h.metaKey || h.ctrlKey || h.shiftKey || h.altKey);
for (const id of ['opp', 'oppartikkel', 'oppsti']) {
  $(id).onclick = (h) => {
    if (vanligKlikk(h) && h.currentTarget.hash === '#apning') { h.preventDefault(); tilLista(); }
    else if (vanligKlikk(h) && økt?.flis) { h.preventDefault(); tilSti(økt.rep); }
  };
}
// Å bytte treningsform er et valg på sida, ikke et nytt sted å gå tilbake til.
for (const k of $('fargevalg').children) k.onclick = () => { if (k.getAttribute('aria-pressed') !== 'true') erstatt(`#alle/utforsk/${k.dataset.farge}`); };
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
  [repertoarer] = await Promise.all([Promise.all(oversikt.map(hent)), hentÅpningsfeil(), hentValg()]);
  alle = samle();
  valgene = lagValg(alle.linjer, { w: alle.hvit.rot, b: alle.svart.rot });
  fetch('repertoar/feiltrekk/tekster.json', { cache: 'no-cache' }).then((s) => s.json()).then((f) => { feiltekster = f; }).catch(() => { /* standardtekstene holder */ });
} catch {
  $('liste').textContent = 'Repertoarene kunne ikke lastes. Sjekk at repertoar/index.json og repertoar/valg.json er gyldige.';
}
addEventListener('hashchange', rute);
rute();
