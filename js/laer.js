// Læremodus: repertoaret som et tre å bla i, på brettet eller i menyen. Laget for å snakkes over når vi møtes.
import { Chess } from '../vendor/chess.js';
import { INPUT_EVENT_TYPE, COLOR } from '../vendor/cm-chessboard/src/Chessboard.js';
import { $, vent, norsk, hentBrett, prikker, piltaster, beholdFokus, merkTrekk, fjernTegninger, tegnHjelp } from './brett.js?v=20261229-162352';

let brett = null;
let rep = null;
let node = null;
let visHjelp = true;

const antallLinjer = (n) => (n.barn.length ? n.barn.reduce((sum, b) => sum + antallLinjer(b), 0) : 1);
const stien = (n) => { const ut = []; for (let x = n; x.forelder; x = x.forelder) ut.unshift(x); return ut; };
const nummer = (t) => `${t.forelder.fen.split(' ')[5]}${t.tur === 'w' ? '.' : '...'}`;
const vårTur = () => node.fen.split(' ')[1] === rep.side;

export function åpneLære(r) {
  brett = hentBrett();
  rep = r;
  brett.setOrientation(rep.side === 'w' ? COLOR.white : COLOR.black);
  gå(rep.rot, false);
}

export function lukkLære() { rep = null; }

function knapp(tekst, klikk) {
  const k = document.createElement('button');
  k.append(...tekst);
  k.onclick = klikk;
  return k;
}

function gå(ny, animer = true) {
  node = ny;
  brett.disableMoveInput();
  brett.removeArrows();
  merkTrekk(node.forelder && node);
  brett.setPosition(node.fen, animer);
  tegn();
  if (node.barn.length) brett.enableMoveInput(inndata, node.fen.split(' ')[1] === 'w' ? COLOR.white : COLOR.black);
}

function tegn() {
  const sti = stien(node);
  beholdFokus($('sti'), () => $('sti').replaceChildren(...sti.map((t) => {
    const k = knapp([t.tur === 'w' ? `${nummer(t)} ${norsk(t.san)}` : norsk(t.san)], () => gå(t));
    if (t === node) k.setAttribute('aria-current', 'step');
    return k;
  })), $('ettilbake'));
  $('lærnavn').textContent = sti.findLast((t) => t.navn)?.navn ?? (sti.length ? `${nummer(node)} ${norsk(node.san)}` : 'Startstillingen');
  $('lærforklaring').textContent = node.kommentar || (sti.length ? '' : 'Trykk på et trekk i menyen, eller flytt brikkene på brettet.');
  tegnHjelpen();

  $('menytittel').textContent = !node.barn.length ? 'Linja slutter her' : vårTur() ? 'Vi spiller' : 'Motstanderen kan spille';
  $('ettilbake').disabled = $('forfra').disabled = !node.forelder;
  beholdFokus($('meny'), () => $('meny').replaceChildren(...node.barn.map((t) => {
    const li = document.createElement('li');
    const trekk = document.createElement('b');
    trekk.textContent = `${nummer(t)} ${norsk(t.san)}`;
    const navn = document.createElement('span');
    navn.textContent = t.navn ?? '';
    const n = antallLinjer(t);
    const antall = document.createElement('small');
    antall.textContent = n > 1 ? `${n} linjer` : '';
    li.append(knapp([trekk, navn, antall], () => gå(t)));
    return li;
  })), $('ettilbake'));
}

function tegnHjelpen() {
  fjernTegninger();
  const { hjelp } = node;
  $('lærvis').disabled = !hjelp;
  $('lærvis').setAttribute('aria-pressed', String(Boolean(hjelp) && visHjelp));
  $('lærhjelp').replaceChildren();
  if (hjelp && visHjelp) tegnHjelp(hjelp, $('lærhjelp'));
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
  if (!barn) { $('lærforklaring').textContent = `${norsk(trekk.san)} er ikke i repertoaret.`; return false; }
  const fra = node;
  vent(0).then(() => { if (rep && node === fra) gå(barn); }); // la brettet bli ferdig med trekket først
  return true;
}

piltaster(() => rep, () => node.forelder && gå(node.forelder), () => node.barn[0] && gå(node.barn[0]));
$('ettilbake').onclick = () => gå(node.forelder);
$('forfra').onclick = () => gå(rep.rot);
$('lærvis').onclick = () => { visHjelp = !visHjelp; tegnHjelpen(); };
