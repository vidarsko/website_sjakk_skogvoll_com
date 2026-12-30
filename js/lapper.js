// Lappene på brettet: korte tekster ved pilene, så ingen må lete etter forklaringen et annet sted.
// Utdypingen står i lista ved siden av. Et trykk lukker en lapp til en prikk, og et nytt trykk åpner den.
import { $, hentBrett } from './brett.js?v=20261230-075157';

const PIL = { trussel: { class: 'arrow-trussel' }, idé: { class: 'arrow-idé' }, prøvd: { class: 'arrow-prøvd' } };
const RING = { trussel: { class: 'marker-trussel', slice: 'markerCircle' }, idé: { class: 'marker-idé', slice: 'markerCircle' } };
const smal = matchMedia('(max-width: 760px)');
const ÅPNE_PÅ_MOBIL = 2;

let lapper = []; // { el, anker, åpen, x, y, b, h } i ruter fra øverste venstre hjørne
let fen = '';
let mål = []; // rutene pilene peker på, som helst skal synes

const lag = () => $('lapper');
const midt = (felt) => {
  const k = felt.charCodeAt(0) - 97, r = 8 - Number(felt[1]);
  return hentBrett().getOrientation() === 'w' ? { x: k + .5, y: r + .5 } : { x: 7.5 - k, y: 7.5 - r };
};

function brikker() {
  const ut = [];
  fen.split(' ')[0].split('/').forEach((rad, r) => {
    let k = 0;
    for (const c of rad) { if (c > '0' && c < '9') k += Number(c); else { ut.push(midt(String.fromCharCode(97 + k) + (8 - r))); k += 1; } }
  });
  return ut;
}

const overlapp = (a, b) => Math.max(0, Math.min(a.x + a.b / 2, b.x + b.b / 2) - Math.max(a.x - a.b / 2, b.x - b.b / 2))
  * Math.max(0, Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2));

// Nær pila, over tomme ruter, og aldri over en annen lapp.
function plasser(l, brikkene) {
  const rute = lag().clientWidth / 8;
  if (!rute) return;
  l.b = l.el.offsetWidth / rute;
  l.h = l.el.offsetHeight / rute;
  let best = Infinity;
  for (let y = l.h / 2 + .03; y <= 8 - l.h / 2; y += .125) {
    for (let x = l.b / 2 + .03; x <= 8 - l.b / 2; x += .125) {
      const her = { x, y, b: l.b, h: l.h };
      let pris = Math.hypot((x - l.anker.x) * .8, y - l.anker.y);
      if (pris >= best) continue;
      for (const p of brikkene) pris += 2.2 * overlapp(her, { ...p, b: .8, h: .8 });
      for (const m of mål) pris += 1.2 * overlapp(her, { ...m, b: .5, h: .5 });
      for (const a of lapper) if (a !== l && a.x !== undefined) pris += 60 * overlapp({ ...her, b: her.b + .1, h: her.h + .1 }, a);
      if (pris < best) { best = pris; l.x = x; l.y = y; }
    }
  }
  l.el.style.left = `${l.x * 12.5}%`;
  l.el.style.top = `${l.y * 12.5}%`;
}

function plasserAlle() {
  const b = brikker();
  for (const l of lapper) l.x = undefined;
  for (const l of lapper) plasser(l, b);
}
new ResizeObserver(() => { if (lapper.length) plasserAlle(); }).observe(lag());

function lapp(tekst, slag, anker, åpen, rad) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `merkelapp ${slag}`;
  const l = { el, anker, åpen };
  const tegn = () => {
    el.textContent = l.åpen ? tekst : '';
    el.classList.toggle('lukket', !l.åpen);
    el.setAttribute('aria-expanded', String(l.åpen));
    el.setAttribute('aria-label', tekst);
  };
  el.onclick = () => { l.åpen = !l.åpen; l.x = undefined; tegn(); plasser(l, brikker()); };
  if (rad) {
    const fram = (på) => () => { rad.classList.toggle('fram', på); el.classList.toggle('fram', på); };
    for (const e of [el, rad]) { e.onpointerenter = fram(true); e.onpointerleave = fram(false); }
    el.onfocus = fram(true);
    el.onblur = fram(false);
  }
  tegn();
  lag().append(el);
  lapper.push(l);
}

export function fjernLapper(liste) {
  const brett = hentBrett();
  for (const slag in PIL) brett.removeArrows(PIL[slag]);
  for (const slag in RING) brett.removeMarkers(RING[slag]);
  lapper = [];
  mål = [];
  lag().replaceChildren();
  lag().classList.remove('flytter');
  liste?.replaceChildren();
}

// Litt ut på pila, der den er lettest å kjenne igjen.
const påPila = (p) => { const a = midt(p.fra), b = midt(p.til); return { x: a.x + (b.x - a.x) * .6, y: a.y + (b.y - a.y) * .6 }; };

// Tegner pilene, lappene og utdypingen til en stilling. unntatt er en pil som alt står på brettet.
export function visIdeer(hjelp, nyFen, liste, unntatt) {
  fjernLapper(liste);
  fen = nyFen;
  const brett = hentBrett();
  hjelp.deler.forEach((d, i) => {
    const slag = d.trussel ? 'trussel' : 'idé';
    const rad = document.createElement('div');
    const dt = document.createElement('dt');
    dt.className = slag;
    dt.textContent = d.lapp ?? d.navn;
    const dd = document.createElement('dd');
    dd.textContent = d.tekst;
    rad.append(dt, dd);
    liste.append(rad);
    for (const p of d.piler) {
      if (!(unntatt && unntatt.fra === p.fra && unntatt.til === p.til)) brett.addArrow(PIL[p.trussel ? 'trussel' : 'idé'], p.fra, p.til);
      mål.push(midt(p.til));
    }
    for (const f of d.felt) { brett.addMarker(RING[f.trussel ? 'trussel' : 'idé'], f.felt); mål.push(midt(f.felt)); }
    const anker = d.piler[0] ? påPila(d.piler[0]) : d.felt[0] && midt(d.felt[0].felt);
    if (anker) lapp(d.lapp ?? d.navn, slag, anker, !smal.matches || i < ÅPNE_PÅ_MOBIL, rad);
  });
  plasserAlle();
}

// Et feiltrekk: trekket du prøvde, og svaret som viser hva som er galt med det.
export function visFeil(prøvd, svar, tekst, nyFen) {
  fjernLapper();
  fen = nyFen;
  const brett = hentBrett();
  brett.addArrow(PIL.prøvd, prøvd.fra, prøvd.til);
  if (!svar) return;
  brett.addArrow(PIL.trussel, svar.fra, svar.til);
  mål = [midt(svar.til)];
  lapp(tekst, 'trussel', påPila(svar), true);
  plasserAlle();
}
