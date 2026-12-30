// Valgene i lista over åpninger: ett navn og ett merke for hver. repertoar/valg.json sier hvilke trekk som
// fører til hvert valg. Den lengste begynnelsen som passer, vinner, og en tom begynnelse tar resten. Linjene
// ligger fortsatt i PGN-filene, så framgangen er den samme uansett hvor du øver på et trekk.
import { trekknapp } from './stillingsvindu.js?v=20261230-114531';

let valgene = [];
const eneste = new Map(); // trekkene så langt → valget, eller null når flere valg er mulige

export async function hentValg() {
  valgene = (await (await fetch('repertoar/valg.json', { cache: 'no-cache' })).json())
    .map((v) => ({ ...v, side: v.farge === 'svart' ? 'b' : 'w' }));
}

const passer = (trekk, begynnelse) => !begynnelse || trekk === begynnelse || trekk.startsWith(`${begynnelse} `);

function finn(side, trekk) {
  let best = null;
  for (const v of valgene) {
    if (v.side !== side) continue;
    for (const b of v.trekk) if (passer(trekk, b) && (!best || b.length > best.lengde)) best = { v, lengde: b.length };
  }
  return best?.v;
}

const trekkene = (linje) => linje.map((t) => t.san).join(' ');

// Valget en hel linje hører til.
const valgFor = (linje) => finn(linje.rep.side, trekkene(linje));

// Valget når trekkene så langt bare kan høre til ett av dem. Ellers null, så merket aldri røper noe.
export const kjent = (side, trekk) => eneste.get(`${side} ${trekk.map((t) => t.san).join(' ')}`) ?? null;

// Valget når det siste trekket er det som avgjør det, som d4 i skotsk. Ellers null.
export const avgjort = (side, trekk) => (kjent(side, trekk.slice(0, -1)) ? null : kjent(side, trekk));

// Treet med bare de linjene som hører til valget.
function beskjær(node, valg, trekk = [], forelder = undefined) {
  const ny = { ...node, forelder, barn: [] };
  for (const b of node.barn) {
    const barn = beskjær(b, valg, [...trekk, b.san], ny);
    if (barn) ny.barn.push(barn);
  }
  return ny.barn.length || (!node.barn.length && finn(valg.side, trekk.join(' ')) === valg) ? ny : null;
}

// trær er alt vi har for hver farge. Et valg uten linjer vises ikke.
export function lagValg(linjer, trær) {
  eneste.clear();
  const merk = (side, node, trekk) => {
    const under = new Set(node.barn.length ? node.barn.map((b) => merk(side, b, [...trekk, b.san])) : [finn(side, trekk.join(' '))]);
    const valg = under.size === 1 ? [...under][0] : null;
    eneste.set(`${side} ${trekk.join(' ')}`, valg);
    return valg;
  };
  for (const side of ['w', 'b']) merk(side, trær[side], []);
  return valgene.map((v) => ({ ...v, rot: beskjær(trær[v.side], v), linjer: linjer.filter((l) => valgFor(l) === v) })).filter((v) => v.rot && v.linjer.length);
}

// Hold over merket for å se hvorfor det er akkurat den tegningen.
export function merke(valg, størrelse) {
  const bilde = document.createElement('img');
  // De små merkene følger med trekkene. Der er navnet nok for en skjermleser.
  Object.assign(bilde, { src: `merker/${valg.merke}.svg`, alt: størrelse < 56 ? '' : valg.hvorfor, width: størrelse, height: størrelse });
  const ramme = document.createElement('span');
  ramme.className = 'merke';
  ramme.dataset.tips = valg.hvorfor;
  ramme.append(bilde);
  return ramme;
}

// Merket i partiskjemaet, ved trekket som avgjorde åpningen. Skjemaet ruller bortover og ville klippet
// den vanlige boblen, så her viser nettleseren teksten selv.
export function skjemamerke(side, trekk) {
  const valg = avgjort(side, trekk);
  if (!valg) return [];
  const m = merke(valg, 20);
  delete m.dataset.tips;
  m.title = `${valg.navn}. ${valg.hvorfor}`;
  m.firstChild.alt = valg.navn;
  return [m];
}

// Trekkene som kjennetegner valget, som knapper som viser stillingen. I «vis» står hvert trekk i krøllparentes
// med alle trekkene fram til det, som «1. {e4} {e4 d6} eller {e4 g6}».
export function notasjon(valg) {
  const sti = valg.trekk[0].split(' ');
  const tekst = valg.vis ?? sti.map((_, i) => `${i % 2 ? '' : `${i / 2 + 1}. `}{${sti.slice(0, i + 1).join(' ')}}`).join(' ');
  // Tallet, trekket og tegnet etter holder sammen når linja brytes.
  return tekst.split(/ (?![^{]*\})(?<!\d\. )/).flatMap((bit) => {
    const span = document.createElement('span');
    for (const del of bit.split(/(\{[^}]*\})/)) {
      if (!del.startsWith('{')) { span.append(del); continue; }
      let node = valg.rot;
      for (const san of del.slice(1, -1).split(' ')) node = node?.barn.find((b) => b.san === san);
      span.append(node ? trekknapp(node, valg.side) : del.slice(1, -1).split(' ').at(-1));
    }
    return [span, ' '];
  });
}
