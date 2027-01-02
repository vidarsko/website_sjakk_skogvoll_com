// Utforsk: repertoaret som et tre å bla i, på brettet eller i menyen. Laget for å snakkes over når vi møtes.
import { Chess } from '../vendor/chess.js';
import { INPUT_EVENT_TYPE, COLOR } from '../vendor/cm-chessboard/src/Chessboard.js';
import { ARROW_TYPE } from '../vendor/cm-chessboard/src/extensions/arrows/Arrows.js';
import { $, vent, START, hentBrett, snu, prikker, piltaster, beholdFokus, merkTrekk } from './brett.js?v=20270102-095242';
import { visIdeer, fjernLapper } from './lapper.js?v=20270102-095242';
import { settKnapper, åpneLichess } from './knapperad.js?v=20270102-095242';
import { kjent, avgjort, merke, skjemamerke } from './valg.js?v=20270102-095242';

const MULIG = { class: 'arrow-mulig' };

let brett = null;
let rep = null;
let node = null;
let ytterst = null; // så langt linja går i partiskjemaet, også når du har bladd tilbake
let ideer = true;
let fasit = true;

const stien = (n) => { const ut = []; for (let x = n; x.forelder; x = x.forelder) ut.unshift(x); return ut; };
const nummer = (t) => `${t.forelder.fen.split(' ')[5]}${t.tur === 'w' ? '.' : '...'}`;
// Fram følger linja du kom fra. Ellers er det det vanligste trekket.
const neste = () => node.barn.find((t) => stien(ytterst).includes(t)) ?? node.barn[0];
// Vanlige feil av motstanderen står med ? foran.
const navnPå = (t) => {
  if (!t.feil) return [t.san];
  const tegn = document.createElement('i');
  tegn.className = 'feiltegn';
  tegn.textContent = '?';
  tegn.title = 'Vanlig feil';
  return [tegn, t.san];
};
const vårTur = () => node.fen.split(' ')[1] === rep.side;

// sted er trekkene fram til en stilling, som «e4,e5». For alle åpninger er det fargen vi har.
export async function åpneUtforsk(r, sted) {
  brett = hentBrett();
  if (r.id === 'alle') {
    if (sted !== 'hvit' && sted !== 'svart') return velgFarge();
    r = r[sted];
  }
  rep = r;
  ytterst = null;
  let n = rep.rot;
  if (r.id !== 'alle') for (const san of (sted ?? '').split(',')) n = n.barn.find((b) => b.san === san) ?? n;
  await snu(rep.side === 'w' ? COLOR.white : COLOR.black);
  if (rep === r) gå(n, false);
}

export function lukkUtforsk() { rep = null; }

// Alle åpninger har to trær, ett for hver farge.
async function velgFarge() {
  rep = null;
  tomt('Velg farge', '');
  $('meny').replaceChildren(...[['Hvit', 'hvit'], ['Svart', 'svart']].map(([navn, vei]) => {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = navn;
    li.append(knapp([b], () => { location.hash = `alle/utforsk/${vei}`; }));
    return li;
  }));
  const låst = 'velg farge først';
  settKnapper({ fasit: { på: false, låst }, ideer: { på: false, låst }, auto: { på: false, låst }, lær: { låst }, lichess: { låst } }, {});
  await snu(COLOR.white);
  if (!rep) { brett.removeMarkers(); brett.setPosition(START, false); }
}

function tomt(meny, tekst) {
  fjernLapper($('lærhjelp'));
  brett.removeArrows();
  brett.disableMoveInput();
  $('lærnavn').textContent = 'Startstillingen';
  $('lærprinsipp').textContent = '';
  $('lærforklaring').textContent = tekst;
  $('sti').replaceChildren();
  $('menytittel').textContent = meny;
  $('ettilbake').disabled = $('forfra').disabled = $('ettfram').disabled = true;
}

function knapp(tekst, klikk) {
  const k = document.createElement('button');
  k.append(...tekst);
  k.onclick = klikk;
  return k;
}

function gå(ny, animer = true) {
  node = ny;
  if (!ytterst || (ny.forelder && !stien(ytterst).includes(ny))) ytterst = ny;
  brett.disableMoveInput();
  merkTrekk(node.forelder && node);
  brett.setPosition(node.fen, animer);
  tegn();
  if (node.barn.length) brett.enableMoveInput(inndata, node.fen.split(' ')[1] === 'w' ? COLOR.white : COLOR.black);
}

function tegn() {
  const sti = stien(node);
  const linja = stien(ytterst);
  beholdFokus($('sti'), () => {
    const kolonner = [];
    for (const t of linja) {
      if (t.tur === 'w') {
        const li = document.createElement('li');
        const nr = document.createElement('span');
        nr.textContent = nummer(t);
        li.append(nr);
        kolonner.push(li);
      }
      const k = knapp([...navnPå(t), ...skjemamerke(rep.side, stien(t))], () => gå(t));
      if (t === node) k.setAttribute('aria-current', 'step');
      kolonner.at(-1).append(k);
    }
    $('sti').replaceChildren(...kolonner);
    ($('sti').querySelector('[aria-current]') ?? $('sti').firstElementChild)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, $('ettilbake'));
  // Etter et feiltrekk er det trekket forklaringen handler om. Ellers står navnet på åpningen.
  if (node.feil) $('lærnavn').replaceChildren(`${nummer(node)} `, ...navnPå(node));
  else $('lærnavn').textContent = sti.findLast((t) => t.navn)?.navn ?? (sti.length ? `${nummer(node)} ${node.san}` : 'Startstillingen');
  // Har du valgt en åpning, står merket i tittelen. Med alle åpningene kommer det når linja er gitt.
  const valg = rep.id === 'alle' && kjent(rep.side, sti);
  if (valg) $('lærnavn').prepend(merke(valg, 36));
  $('lærprinsipp').textContent = node.prinsipp ?? '';
  $('lærforklaring').textContent = node.kommentar || (sti.length ? '' : 'Trykk på et trekk i menyen, eller flytt brikkene på brettet.');
  tegnBrettet();
  // Uten fasiten kan dere gjette, så da står ikke trekket i menyen heller.
  const skjult = node.barn.length && vårTur() && !fasit;
  $('menytittel').textContent = !node.barn.length ? 'Lenger går vi ikke ennå' : skjult ? 'Hva spiller vi?' : vårTur() ? 'Vi spiller' : 'Motstanderen kan spille';
  $('ettilbake').disabled = $('forfra').disabled = !node.forelder;
  $('ettfram').disabled = !neste();
  beholdFokus($('meny'), () => $('meny').replaceChildren(...(skjult ? [] : [...node.barn].sort((a, b) => Boolean(a.feil) - Boolean(b.feil))).map((t) => {
    const li = document.createElement('li');
    const trekk = document.createElement('b');
    trekk.append(...navnPå(t));
    const nytt = avgjort(rep.side, [...sti, t]);
    li.append(knapp([...(nytt ? [merke(nytt, 24)] : []), trekk, ...(t.navn ? [t.navn] : nytt ? [nytt.navn] : [])], () => gå(t)));
    return li;
  })), $('ettilbake'));
}

function tegnBrettet() {
  brett.removeArrows();
  fjernLapper($('lærhjelp'));
  const { hjelp } = node;
  const våre = vårTur() ? node.barn : [];
  const viser = fasit ? våre : [];
  // Alt motstanderen kan svare, i grått og under de andre pilene.
  if (fasit && !vårTur()) for (const t of node.barn) brett.addArrow(MULIG, t.fra, t.til);
  if (hjelp && ideer) visIdeer(hjelp, node.fen, $('lærhjelp'), viser[0]);
  for (const t of viser) brett.addArrow(ARROW_TYPE.default, t.fra, t.til);
  settKnapper({
    fasit: { på: fasit, navn: vårTur() ? undefined : 'Motstanderens trekk' },
    ideer: { på: ideer },
    auto: { på: false, låst: 'bare når du øver' },
    lær: { låst: 'du er her nå' },
  }, {
    fasit: () => { fasit = !fasit; tegn(); },
    ideer: () => { ideer = !ideer; tegnBrettet(); },
    lichess: () => åpneLichess(stien(ytterst), stien(node).length, rep.side),
  });
}

function inndata(h) {
  if (!rep) return false;
  const spill = new Chess(node.fen);
  if (h.type === INPUT_EVENT_TYPE.moveInputStarted) return prikker(spill, h.squareFrom);
  if (h.type === INPUT_EVENT_TYPE.movingOverSquare) return true;
  prikker();
  if (h.type !== INPUT_EVENT_TYPE.validateMoveInput) return true;
  let trekk;
  try { trekk = spill.move({ from: h.squareFrom, to: h.squareTo, promotion: 'q' }); } catch { return false; }
  const barn = node.barn.find((b) => b.fra === trekk.from && b.til === trekk.to);
  if (!barn) { $('lærforklaring').textContent = `${trekk.san} er ikke i repertoaret.`; return false; }
  const fra = node;
  vent(0).then(() => { if (rep && node === fra) gå(barn); }); // la brettet bli ferdig med trekket først
  return true;
}

piltaster(() => rep, () => node.forelder && gå(node.forelder), () => neste() && gå(neste()));
$('ettfram').onclick = () => gå(neste());
$('ettilbake').onclick = () => gå(node.forelder);
$('forfra').onclick = () => gå(rep.rot);
