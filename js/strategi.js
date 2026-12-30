// Øving på planer, på strategi.html. #bondekjeden/velg gir planer å velge mellom, og #bondekjeden/skjult viser
// bare stillingen til du ber om planen. Stillingene ligger i strategi/<tema>.json. Læresida er en artikkel på forsida.
import { Chess } from '../vendor/chess.js';
import { COLOR } from '../vendor/cm-chessboard/src/Chessboard.js';
import { MARKER_TYPE } from '../vendor/cm-chessboard/src/extensions/markers/Markers.js';
import * as framgang from './framgang.js?v=20261230-122715';
import { $, vent, hentBrett, snu, heia, merkTrekk, piltaster } from './brett.js?v=20261230-122715';

const PIL = { G: { class: 'arrow-idé' }, R: { class: 'arrow-trussel' } };
const RING = { G: { ...MARKER_TYPE.circle, class: 'marker-idé' }, R: { ...MARKER_TYPE.circle, class: 'marker-trussel' } };

const brett = hentBrett();
let økt = null; // { tema, skjult, kø, ferdige, antall, stilling, base, planer, bom, løst }
let linje = []; // stillingene i planen som vises: først utgangspunktet, så én for hvert trekk
let sted = 0;
let plan = null;
let avspilling = 0;

const kortId = (s) => `strategi|${økt.tema.id}|${s.id}`;

function stokk(liste) {
  for (let i = liste.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

// ---------- Brettet ----------

function gå(i, animer = true) {
  sted = i;
  brett.removeArrows();
  merkTrekk(linje[i]);
  brett.setPosition(linje[i].fen, animer);
  // Pilene hører til slutten av linja, der teksten forklarer stillingen.
  if (plan && i === linje.length - 1) {
    for (const t of plan.tegn.split(',').filter(Boolean)) {
      if (t.length === 3) brett.addMarker(RING[t[0]], t.slice(1)); else brett.addArrow(PIL[t[0]], t.slice(1, 3), t.slice(3));
    }
  }
  $('forfra').disabled = $('ettilbake').disabled = i === 0;
  $('ettfram').disabled = i === linje.length - 1;
  [...$('sti').children].forEach((k, n) => { if (n + 1 === i) k.setAttribute('aria-current', 'step'); else k.removeAttribute('aria-current'); });
}

const bla = (i) => { avspilling += 1; if (linje[i]) gå(i); };

async function visPlan(p) {
  plan = p;
  const spill = new Chess(økt.base.fen);
  linje = [økt.base, ...p.trekk.split(' ').map((san) => {
    const [nummer, tur] = [spill.moveNumber(), spill.turn()];
    const t = spill.move(san);
    return { san, nummer, tur, fra: t.from, til: t.to, fen: spill.fen() };
  })];
  $('sti').replaceChildren(...linje.slice(1).map((t, i) => {
    const k = document.createElement('button');
    k.type = 'button';
    k.textContent = t.tur === 'w' ? `${t.nummer}. ${t.san}` : i ? t.san : `${t.nummer}... ${t.san}`;
    k.onclick = () => bla(i + 1);
    return k;
  }));
  $('forklaring').textContent = p.tekst;
  document.querySelector('.beskjed').scrollTop = 0;
  for (const k of $('planer').querySelectorAll('button')) {
    if (k.plan === p) k.setAttribute('aria-current', 'true'); else k.removeAttribute('aria-current');
  }
  const denne = ++avspilling;
  gå(0, false);
  for (let i = 1; i < linje.length; i += 1) {
    await vent(i === 1 ? 250 : 800);
    if (denne !== avspilling) return;
    gå(i);
  }
}

// ---------- Øvinga ----------

function si(melding, slag = '') {
  $('melding').textContent = melding;
  $('melding').className = slag;
  heia(slag);
}

function visFramdrift() {
  $('teller').textContent = `Stilling ${Math.min(økt.ferdige + 1, økt.antall)} av ${økt.antall}`;
  $('framdrift').max = økt.antall;
  $('framdrift').value = økt.ferdige;
}

function visNeste(tekst, ikon, gjør) {
  const knapp = $('neste');
  knapp.querySelector('span').textContent = tekst;
  const use = knapp.querySelector('use');
  use.setAttribute('href', use.getAttribute('href').replace(/#.*/, `#${ikon}`));
  knapp.onclick = gjør;
  knapp.hidden = false;
}

function tegnPlaner() {
  $('planer').replaceChildren(...økt.planer.map((p) => {
    const li = document.createElement('li');
    const k = document.createElement('button');
    k.type = 'button';
    k.plan = p;
    k.append(Object.assign(document.createElement('b'), { textContent: p.navn }), document.createElement('small'));
    k.onclick = () => velg(p);
    li.append(k);
    return li;
  }));
}

function merkPlan(p) {
  const k = [...$('planer').querySelectorAll('button')].find((x) => x.plan === p);
  k.className = p.riktig ? 'riktig' : 'feil';
  k.querySelector('small').textContent = p.riktig ? 'Riktig' : 'Ikke her';
}

function nyStilling() {
  const s = økt.kø.shift();
  if (!s) {
    window.tellHendelse?.(`fullfort/strategi-${økt.tema.id}`);
    location.replace('./#midtspill');
    return;
  }
  const spill = new Chess();
  let siste;
  for (const san of s.trekk.split(' ')) siste = spill.move(san);
  Object.assign(økt, { stilling: s, base: { fen: spill.fen(), fra: siste.from, til: siste.to }, planer: stokk([...s.planer]), bom: false, løst: false });
  avspilling += 1;
  plan = null;
  linje = [økt.base];
  snu(s.side === 'w' ? COLOR.white : COLOR.black);
  gå(0, false);
  $('sti').replaceChildren();
  $('forklaring').textContent = '';
  si('');
  $('spørsmål').textContent = `Du er ${s.side === 'w' ? 'hvit' : 'svart'}. Hva er planen?`;
  $('neste').hidden = $('vurder').hidden = true;
  $('planer').hidden = økt.skjult;
  tegnPlaner();
  visFramdrift();
  if (økt.skjult) {
    $('forklaring').textContent = 'Si planen høyt, og hvorfor den passer her. Se på den etterpå.';
    visNeste('Vis planen', 'vis', avslør);
  }
}

function velg(p) {
  merkPlan(p);
  if (!økt.løst) {
    if (p.riktig) return ferdig(!økt.bom);
    if (!økt.bom) { økt.bom = true; framgang.svar(kortId(økt.stilling), false); }
    si('Ikke her. Prøv igjen.', 'feil');
  } else si(p.riktig ? 'Dette er planen.' : 'Hvorfor ikke denne?');
  visPlan(p);
}

function ferdig(rett) {
  økt.løst = true;
  økt.ferdige += 1;
  if (rett) framgang.svar(kortId(økt.stilling), true); else { økt.kø.push(økt.stilling); økt.antall += 1; }
  const riktig = økt.planer.find((p) => p.riktig);
  visFramdrift();
  $('teller').textContent = `Stilling ${økt.ferdige} av ${økt.antall}`;
  $('vurder').hidden = true;
  const siste = !økt.kø.length;
  visNeste(siste ? 'Fullfør' : 'Neste', siste ? 'fullfor' : 'neste', nyStilling);
  if (økt.skjult) return nyStilling(); // planen er alt lest
  si(rett ? 'Riktig. Se hvorfor ikke de andre.' : 'Riktig. Stillingen kommer igjen.', rett ? 'riktig' : '');
  visPlan(riktig);
}

// I skjult modus vurderer du deg selv. Etterpå kan de andre planene leses, så du ser hva som skiller dem.
function avslør() {
  const riktig = økt.planer.find((p) => p.riktig);
  økt.løst = true;
  $('neste').hidden = true;
  $('vurder').hidden = $('planer').hidden = false;
  merkPlan(riktig);
  si('Dette er planen. Hadde du den?');
  visPlan(riktig);
}

$('hadde').onclick = () => ferdig(true);
$('bommet').onclick = () => { framgang.svar(kortId(økt.stilling), false); ferdig(false); };
$('forfra').onclick = () => bla(0);
$('ettilbake').onclick = () => bla(sted - 1);
$('ettfram').onclick = () => bla(sted + 1);
piltaster(() => økt, () => bla(sted - 1), () => bla(sted + 1));
$('tema').onclick = () => {
  const ny = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = ny;
  try { localStorage.setItem('theme', ny); } catch { /* sperret lager */ }
};

// ---------- Oppstart ----------

async function rute() {
  const adresse = location.hash;
  const [id, form] = adresse.slice(1).split('/');
  if (!/^[a-z]+$/.test(id) || (form !== 'velg' && form !== 'skjult')) return location.replace('./#midtspill');
  let tema;
  try {
    const svar = await fetch(`strategi/${id}.json`, { cache: 'no-cache' });
    if (!svar.ok) throw new Error(id);
    tema = await svar.json();
  } catch {
    $('øving').hidden = false;
    $('tittel').textContent = 'Stillingene kunne ikke lastes';
    document.querySelector('.spill').hidden = true;
    return;
  }
  if (location.hash !== adresse) return;
  økt = { tema, skjult: form === 'skjult', kø: stokk([...tema.stillinger]), ferdige: 0, antall: tema.stillinger.length };
  document.title = `${tema.navn} – 3 svake bønder`;
  $('øving').hidden = false;
  $('tittel').textContent = tema.navn;
  $('tilannen').href = `./#strategi/${id}`;
  for (const navn of ['velg', 'skjult']) {
    $(navn).href = `#${id}/${navn}`;
    if (navn === form) $(navn).setAttribute('aria-current', 'page'); else $(navn).removeAttribute('aria-current');
    $(navn).onclick = (h) => { if (!(h.metaKey || h.ctrlKey || h.shiftKey || h.altKey)) { h.preventDefault(); location.replace($(navn).href); } };
  }
  window.tellHendelse?.(`ov/strategi-${id}`);
  scrollTo(0, 0);
  nyStilling();
}
addEventListener('hashchange', rute);
rute();
