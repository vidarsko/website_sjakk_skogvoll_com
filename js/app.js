import { Chess } from '../vendor/chess.js';
import { INPUT_EVENT_TYPE, COLOR } from '../vendor/cm-chessboard/src/Chessboard.js';
import { ARROW_TYPE } from '../vendor/cm-chessboard/src/extensions/arrows/Arrows.js';
import { lesPgn, linjer, nøkkel } from './pgn.js?v=20261229-162352';
import * as framgang from './framgang.js?v=20261229-162352';
import { $, vent, START, norsk, hentBrett, heia, prikker, merkTrekk, fjernTegninger, tegnHjelp } from './brett.js?v=20261229-162352';
import { minibrett } from './minibrett.js?v=20261229-162352';
import { åpneLære, lukkLære } from './laer.js?v=20261229-162352';

const PER_ØKT = 10;

let repertoarer = [];
let brett = null;
let økt = null; // { rep, modus, kø, linje, i, lær, feil, ferdige, antall }

// ---------- Forsida ----------

async function hent(oppføring) {
  const rep = { ...oppføring, side: oppføring.farge === 'svart' ? 'b' : 'w', id: oppføring.fil.replace(/\.pgn$/, '') };
  try {
    const svar = await fetch(`repertoar/${encodeURIComponent(rep.fil)}`, { cache: 'no-cache' });
    if (!svar.ok) throw new Error('Fant ikke fila');
    // En linje slutter med ditt eget trekk. Et siste trekk fra motstanderen har ikke noe svar å øve på.
    rep.rot = lesPgn(await svar.text());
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
  } catch (e) { rep.feil = e.message; }
  return rep;
}

// Bare hvilken åpning som øves på, og at økta ble fullført. Aldri trekk eller framgang.
const tell = (hva, rep) => window.tellHendelse?.(`${hva}/${rep.id}`);

const kortId = (rep, t) => `${rep.fil}|${nøkkel(t.forelder.fen)}`;
const egne = (rep, linje) => linje.filter((t) => t.tur === rep.side);
const klar = (rep, linje) => egne(rep, linje).some((t) => framgang.skalØves(kortId(rep, t)));

// Stillingen der motstanderen først har flere svar: åpningen slik den kjennes igjen.
function kjennetegn(rep) {
  let n = rep.rot;
  for (let i = 0; i < (rep.kjennetegn ?? 6) && n.barn[0]; i += 1) n = n.barn[0];
  return n.fen;
}

// Åpningen med ord spillere kjenner: trekkene fram til stillingen på brettet, eller førstetrekkene når det er flere.
function notasjon(rep) {
  if (rep.rot.barn.length > 1) return `1. ${rep.rot.barn.map((t) => norsk(t.san)).join(', ')}`;
  const ut = [];
  for (let n = rep.rot.barn[0]; n && ut.length < (rep.kjennetegn ?? 6); n = n.barn[0]) ut.push((n.tur === 'w' ? `${ut.length / 2 + 1}.\u00a0` : '') + norsk(n.san));
  // Litt større luft mellom trekkparene enn inni dem.
  return ut.map((t, i) => (i ? (i % 2 ? '\u00a0' : '\u2002') : '') + t).join('');
}

function tegnListe() {
  $('liste').replaceChildren(...[['w', 'Som hvit'], ['b', 'Som svart']].map(([side, tittel]) => {
    const gruppe = document.createElement('section');
    const h = document.createElement('h2');
    h.textContent = tittel;
    const ul = document.createElement('ul');
    ul.className = 'liste';
    ul.append(...repertoarer.filter((r) => r.side === side).map((rep) => {
      const li = document.createElement('li');
      li.className = 'rad';
      const tekst = document.createElement('div');
      const navn = document.createElement('h3');
      navn.textContent = rep.navn;
      const status = document.createElement('p');
      const trekk = document.createElement('p');
      trekk.className = 'notasjon';
      if (!rep.feil) trekk.textContent = notasjon(rep);
      tekst.append(navn, trekk, status);
      if (rep.feil) {
        status.className = 'feil';
        status.textContent = `${rep.fil} kan ikke leses. ${rep.feil}.`;
        li.append(tekst);
        return li;
      }
      const klare = rep.linjer.filter((l) => klar(rep, l)).length;
      status.textContent = klare ? `${klare} av ${rep.linjer.length} linjer å øve på` : 'Ferdig for i dag';
      const valg = document.createElement('span');
      valg.className = 'radvalg';
      for (const [ord, vei] of [['Lær', 'laer'], ['Øv', 'ov/start']]) {
        const a = document.createElement('a');
        a.className = 'knapp';
        a.href = `#${rep.id}/${vei}`;
        a.textContent = ord;
        a.setAttribute('aria-label', `${ord}: ${rep.navn}`);
        valg.append(a);
      }
      li.append(minibrett(kjennetegn(rep), rep.side), tekst, valg);
      return li;
    }));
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
// Økta begynner med motstanderens siste trekk.
function stillinger(rep) {
  const ut = new Map();
  for (const linje of rep.linjer) {
    linje.forEach((t, i) => {
      if (t.tur !== rep.side || i === 0 || ut.has(kortId(rep, t))) return;
      const bit = linje.slice(0, i + 1);
      bit.fra = i - 1;
      ut.set(kortId(rep, t), bit);
    });
  }
  return [...ut.values()];
}

function start(rep, modus) {
  brett = hentBrett();
  for (const l of rep.linjer) { delete l.vist; delete l.bom; }
  let kø;
  if (modus === 'tilfeldig') {
    const alle = stokk(stillinger(rep));
    const øves = (l) => framgang.skalØves(kortId(rep, l.at(-1)));
    kø = [...alle.filter(øves), ...alle.filter((l) => !øves(l))];
  } else {
    const klare = rep.linjer.filter((l) => klar(rep, l));
    kø = klare.length ? klare : [...rep.linjer];
  }
  kø = kø.slice(0, PER_ØKT);
  økt = { rep, modus, kø, ferdige: 0, antall: kø.length };
  tell('ov', rep);
  brett.setOrientation(rep.side === 'w' ? COLOR.white : COLOR.black);
  nyLinje();
}

function nyLinje() {
  const linje = økt.kø.shift();
  if (!linje) return ferdig();
  økt.linje = linje;
  // En linje med nye stillinger vises først med piler, og kommer så igjen uten.
  økt.lær = økt.modus === 'start' && egne(økt.rep, linje).some((t) => !framgang.sett(kortId(økt.rep, t))) && !linje.vist;
  if (økt.lær) { linje.vist = true; økt.kø.unshift(linje); }
  økt.i = linje.fra ?? 0;
  økt.feil = 0;
  $('teller').textContent = `${økt.modus === 'start' ? 'Linje' : 'Stilling'} ${økt.ferdige + 1} av ${økt.antall}`;
  $('framdrift').max = økt.antall;
  $('framdrift').value = økt.ferdige;
  $('neste').hidden = true;
  $('trekkliste').replaceChildren();
  brett.removeArrows();
  brett.removeMarkers();
  brett.setPosition(linje[økt.i]?.forelder.fen ?? START, økt.modus === 'start');
  linje.slice(0, økt.i).forEach(noter);
  si(økt.lær ? 'Ny linje. Følg pilene.' : økt.modus === 'start' ? 'Spill linja fra hukommelsen.' : 'Hva spiller vi her?', '');
  videre();
}

async function videre() {
  klargjørHjelp();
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
  if (h.type === INPUT_EVENT_TYPE.moveInputStarted) return prikker(spillet, h.squareFrom);
  if (h.type === INPUT_EVENT_TYPE.movingOverSquare) return true;
  prikker();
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
  lukkHjelp();
  $('vis').disabled = true;
  brett.removeArrows();
  // En linje med feil i kommer igjen til slutt i samme økt.
  if (feil && !økt.lær) linje.bom = true;
  await spill(t);
  if (økt !== denne || økt.linje !== linje) return;
  si(økt.lær ? norsk(t.san) : `${norsk(t.san)} er riktig.`, t.kommentar, økt.lær ? '' : 'riktig');
  heia('riktig');
  videre();
}

async function spill(t) {
  økt.i += 1;
  noter(t);
  merkTrekk(t);
  await brett.setPosition(t.fen, true);
}

function linjeFerdig() {
  brett.disableMoveInput();
  const { linje } = økt;
  const knapp = $('neste');
  const sett = (tekst, ikon) => {
    knapp.querySelector('span').textContent = tekst;
    knapp.querySelector('use').setAttribute('href', `ikoner.svg?v=20261229-162352#${ikon}`);
  };
  if (økt.lær) {
    $('melding').textContent = 'Nå uten piler.';
    sett('Spill den selv', 'ov');
  } else {
    if (linje.bom) { linje.bom = false; økt.kø.push(linje); økt.antall += 1; }
    økt.ferdige += 1;
    $('veier').style.visibility = 'hidden'; // å bytte nå ville kastet økta
    if (!økt.kø.length) heia('ferdig');
    $('framdrift').max = økt.antall;
    $('framdrift').value = økt.ferdige;
    if (økt.kø.length) sett('Neste linje', 'neste');
    else sett('Fullfør', 'fullfor');
  }
  knapp.hidden = false;
  knapp.focus({ preventScroll: true });
}

function ferdig() {
  tell('fullfort', økt.rep);
  tilLista();
}

// ---------- Trusler og ideer ----------

// Hjelpen hører til stillingen på brettet, altså det siste trekket som er spilt.
const hjelpNå = () => {
  const t = økt.linje[økt.i];
  return t && t.tur !== økt.rep.side ? null : økt.linje[økt.i - 1]?.hjelp;
};

function klargjørHjelp() {
  lukkHjelp();
  $('vis').disabled = !hjelpNå();
}

function lukkHjelp() {
  $('vis').setAttribute('aria-pressed', 'false');
  $('hjelp').hidden = true;
  $('melding').hidden = $('forklaring').hidden = false;
  fjernTegninger();
}

function åpneHjelp() {
  const hjelp = hjelpNå();
  if (!hjelp) return;
  tegnHjelp(hjelp, $('hjelp'));
  $('vis').setAttribute('aria-pressed', 'true');
  $('melding').hidden = $('forklaring').hidden = true;
  $('hjelp').hidden = false;
}

function visPil(t) {
  brett.removeArrows(ARROW_TYPE.default);
  brett.addArrow(ARROW_TYPE.default, t.fra, t.til);
}

// Melding null lar den forrige stå, så svaret på ditt trekk ikke forsvinner når motstanderen trekker.
function si(melding, forklaring, slag = '') {
  lukkHjelp();
  if (melding !== null) { $('melding').textContent = melding; $('melding').className = slag; heia(slag); }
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

// ---------- Oppstart ----------

// Adressene: #apning, #midtspill og #sluttspill er fasene. #italiensk/laer er læremodus,
// og #italiensk/ov/start og #italiensk/ov/tilfeldig treningsmodus.
const FASER = { apning: 'Åpningsspill', midtspill: 'Midtspill', sluttspill: 'Sluttspill' };

const DYBDE = { forside: 0, fase: 1, øving: 2 };
let synlig = null; // { side, adresse } for det som vises nå
let forrige = null;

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
  if (synlig?.side !== side) forrige = synlig;
  synlig = { side, adresse };
  for (const id of ['forside', 'fase', 'øving']) $(id).hidden = id !== side;
  document.title = tittel ? `${tittel} – 3 svake bønder` : '3 svake bønder';
  if (tilbake) rullTil(rull()[adresse] ?? 0); else scrollTo(0, 0);
}

// Kom du fra lista, går vi tilbake til den. Da fører ikke nettleserens tilbakeknapp inn i økta igjen.
function tilLista() {
  if (forrige?.adresse === 'apning') history.back(); else location.replace('#apning');
}

function rute() {
  let adresse = '';
  try { adresse = decodeURIComponent(location.hash.slice(1)); } catch { /* ødelagt adresse */ }
  const [id, modus, slag] = adresse.split('/');
  økt = null;
  lukkLære();
  brett?.disableMoveInput();

  if (id in FASER) {
    vis('fase', FASER[id]);
    $('fasetittel').textContent = FASER[id];
    for (const f of document.querySelectorAll('[data-fase]')) f.hidden = f.dataset.fase !== id;
    if (id === 'apning') tegnListe();
    return;
  }
  const rep = repertoarer.find((r) => r.id === id && !r.feil);
  if (!rep) return vis('forside');
  // Eldre lenker peker på en side der man valgte modus. Nå ligger valget i lista.
  if (modus !== 'laer' && modus !== 'ov') return location.replace('#apning');
  const lære = modus === 'laer';
  vis('øving', rep.navn);
  $('tittel').textContent = rep.navn;
  $('tilannen').textContent = lære ? 'Øv' : 'Lær';
  $('tilannen').href = `#${rep.id}/${lære ? 'ov' : 'laer'}`;
  $('øvevalg').hidden = lære;
  $('veier').style.visibility = '';
  $('lærside').hidden = !lære;
  $('spillside').hidden = $('spillknapper').hidden = lære;
  $('lærknapper').hidden = !lære;
  const valgt = slag === 'tilfeldig' ? 'tilfeldig' : 'start';
  for (const [navn, el] of [['start', $('frastart')], ['tilfeldig', $('tilfeldig')]]) {
    el.href = `#${rep.id}/ov/${navn}`;
    if (navn === valgt) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  }
  if (lære) { brett = hentBrett(); return åpneLære(rep); }
  start(rep, valgt);
}

$('neste').onclick = nyLinje;
const vanligKlikk = (h) => !(h.metaKey || h.ctrlKey || h.shiftKey || h.altKey);
$('opp').onclick = (h) => { if (vanligKlikk(h)) { h.preventDefault(); tilLista(); } };
// Å bytte treningsform er et valg på sida, ikke et nytt sted å gå tilbake til.
for (const id of ['frastart', 'tilfeldig']) {
  $(id).onclick = (h) => { if (vanligKlikk(h)) { h.preventDefault(); location.replace($(id).href); } };
}
$('vis').onclick = () => ($('hjelp').hidden ? åpneHjelp() : lukkHjelp());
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
