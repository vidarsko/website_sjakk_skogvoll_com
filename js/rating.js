// Ratinggrafen på forsida. Tallene hentes hver natt av verktoy/hent_ratinger.py.
const DAG = 86400000;
const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const RÅ = 'https://raw.githubusercontent.com/vidarsko/website_sjakk_skogvoll_com/main/data/ratinger.json';

const valg = { kontroll: 'blitz', dager: 365, visning: 'graf' };
let spillere = [];
let sikte = null; // tidspunktet siktet står på, når grafen styres med tastatur

const json = async (url) => {
  const svar = await fetch(url, { cache: 'no-cache' });
  if (!svar.ok) throw new Error(url);
  return svar.json();
};

// Nattjobben kan ikke starte en ny utlegging av sida, så på nett leses tallene rett fra repoet.
const hentTall = () => (location.hostname === 'sjakk.skogvoll.com'
  ? json(RÅ).catch(() => json('data/ratinger.json'))
  : json('data/ratinger.json'));

const el = (navn, attr = {}, tekst) => {
  const e = document.createElementNS(NS, navn);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  if (tekst !== undefined) e.textContent = tekst;
  return e;
};
const html = (navn, tekst, klasse) => {
  const e = document.createElement(navn);
  if (tekst !== undefined) e.textContent = tekst;
  if (klasse) e.className = klasse;
  return e;
};
const prikk = (s) => { const i = html('i'); i.style.background = s.farge; return i; };
const datotekst = (t, form) => new Date(t).toLocaleDateString('nb-NO', { timeZone: 'UTC', ...form });

const idag = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };

// Ratingen som gjaldt på et tidspunkt: den etter siste spilledag til og med da.
function gjaldt(punkter, t) {
  let a = 0;
  let b = punkter.length;
  while (a < b) { const m = (a + b) >> 1; if (punkter[m][0] <= t) a = m + 1; else b = m; }
  return a ? punkter[a - 1][1] : null;
}

function utvalg() {
  const til = idag();
  const alle = spillere.map((s) => ({ ...s, punkter: s.serier[valg.kontroll] ?? [] })).filter((s) => s.punkter.length);
  const fra = valg.dager ? til - valg.dager * DAG : Math.min(...alle.map((s) => s.punkter[0][0]));
  for (const s of alle) {
    const før = gjaldt(s.punkter, fra);
    const inni = s.punkter.filter(([t]) => t > fra && t <= til);
    s.vist = før === null ? inni : [[fra, før], ...inni];
    s.nå = s.punkter.at(-1)[1];
    if (s.vist.length) s.vist = [...s.vist, [til, s.nå]];
  }
  return { fra, til, alle };
}

function tegnSpillere({ alle }) {
  $('spillere').replaceChildren(...alle.map((s) => {
    const li = html('li');
    const endring = s.vist.length ? s.nå - s.vist[0][1] : 0;
    const fortegn = endring > 0 ? '+' : endring < 0 ? '−' : '±';
    const siste = datotekst(s.punkter.at(-1)[0], { day: 'numeric', month: 'short', year: 'numeric' });
    li.append(prikk(s), html('b', `${s.navn} ${s.nå}`), html('small', `${fortegn}${Math.abs(endring)} i perioden, spilte sist ${siste}`));
    return li;
  }));
}

function tegnTabell({ fra, til, alle }) {
  const tabell = html('table');
  const hode = html('tr');
  hode.append(html('th', 'Måned'), ...alle.map((s) => html('th', s.navn)));
  tabell.append(hode);
  const slutt = new Date(til);
  for (let i = 0; ; i++) {
    const start = Date.UTC(slutt.getUTCFullYear(), slutt.getUTCMonth() - i, 1);
    const ende = Date.UTC(slutt.getUTCFullYear(), slutt.getUTCMonth() - i + 1, 0);
    if (ende < fra) break;
    const rad = html('tr');
    const måned = html('th', datotekst(start, { month: 'long', year: 'numeric' }));
    måned.scope = 'row';
    rad.append(måned, ...alle.map((s) => html('td', gjaldt(s.punkter, Math.min(ende, til)) ?? '–')));
    tabell.append(rad);
  }
  $('ratingtabell').replaceChildren(tabell);
}

// Streker på aksene: runde tall for rating, hele måneder eller år for tid.
function tidsstreker(fra, til, plass) {
  const mnd = [1, 2, 3, 6, 12, 24, 48, 96].find((m) => (til - fra) / (m * 30.4 * DAG) <= plass) ?? 96;
  const ut = [];
  const d = new Date(fra);
  let i = Math.ceil((d.getUTCFullYear() * 12 + d.getUTCMonth() + (d.getUTCDate() > 1 ? 1 : 0)) / mnd) * mnd;
  for (;; i += mnd) {
    const t = Date.UTC(Math.floor(i / 12), i % 12);
    if (t > til) break;
    ut.push([t, datotekst(t, mnd >= 12 ? { year: 'numeric' } : i % 12 === 0 ? { year: 'numeric' } : { month: 'short' })]);
  }
  return ut;
}

function tegnGraf(data) {
  const { fra, til } = data;
  const vist = data.alle.filter((s) => s.vist.length);
  const boks = $('graf');
  const B = boks.clientWidth;
  const H = boks.clientHeight;
  if (!B) return;
  const hoder = vist.some((s) => s.figur);
  const kant = { v: 44, h: hoder ? 96 : 64, o: 14, u: 30 };
  const svg = el('svg', { viewBox: `0 0 ${B} ${H}`, tabindex: 0, role: 'img' });
  svg.setAttribute('aria-label', `Rating i ${valg.kontroll}. ${vist.map((s) => `${s.navn} ${s.nå}`).join(', ')}. Bruk piltastene for å lese av, eller velg Tabell.`);
  boks.replaceChildren(svg);
  if (!vist.length) { svg.append(el('text', { x: B / 2, y: H / 2, class: 'tomt' }, 'Ingen partier')); return; }

  const verdier = vist.flatMap((s) => s.vist.map((p) => p[1]));
  const lav = Math.min(...verdier);
  const høy = Math.max(...verdier);
  const steg = [10, 25, 50, 100, 200, 500].find((s) => (høy - lav) / s <= 6) ?? 500;
  const bunn = Math.floor(lav / steg) * steg;
  const topp = Math.max(Math.ceil(høy / steg) * steg, bunn + steg);
  const x = (t) => kant.v + ((t - fra) / (til - fra)) * (B - kant.v - kant.h);
  const y = (r) => kant.o + ((topp - r) / (topp - bunn)) * (H - kant.o - kant.u);

  for (let r = bunn; r <= topp; r += steg) {
    svg.append(el('line', { x1: kant.v, x2: B - kant.h, y1: y(r), y2: y(r), class: 'rutenett' }));
    svg.append(el('text', { x: kant.v - 8, y: y(r) + 5, 'text-anchor': 'end' }, r));
  }
  for (const [t, tekst] of tidsstreker(fra, til, B < 600 ? 4.5 : 8)) {
    if (x(t) < kant.v + 14 || x(t) > B - kant.h - 8) continue;
    svg.append(el('text', { x: x(t), y: H - 8, 'text-anchor': 'middle' }, tekst));
  }

  for (const s of vist) {
    // Ratingen står stille mellom spilledager. Etter lange pauser tegnes det flatt, ikke som en skrå strek.
    let d = '';
    s.vist.forEach(([t, r], i) => {
      const forrige = s.vist[i - 1];
      if (forrige && t - forrige[0] > 14 * DAG) d += `L${x(t - DAG).toFixed(1)} ${y(forrige[1]).toFixed(1)}`;
      d += `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(r).toFixed(1)}`;
    });
    svg.append(el('path', { d, class: 'kurve', stroke: s.farge }));
  }

  // Navnene ved enden av linjene, skjøvet fra hverandre når de ligger tett.
  const navn = vist.map((s) => ({ s, y: y(s.nå) })).sort((a, b) => a.y - b.y);
  navn.forEach((n, i) => { n.ty = i ? Math.max(n.y, navn[i - 1].ty + (hoder ? 32 : 18)) : n.y; });
  const over = navn.at(-1).ty - (H - kant.u);
  if (over > 0) for (const n of navn) n.ty -= over;
  for (const n of navn) {
    svg.append(el('circle', { cx: x(til), cy: n.y, r: 5, class: 'punkt', fill: n.s.farge }));
    if (n.s.figur) svg.append(el('image', { href: `avatarer/${n.s.figur}-hode.png`, x: x(til) + 9, y: n.ty - 17, width: 32, height: 34 }));
    svg.append(el('text', { x: x(til) + (n.s.figur ? 45 : 10), y: n.ty + 5, class: 'navn' }, n.s.navn));
  }

  // Siktet: følger mus, finger og piltaster, og leser av alle spillerne på én gang.
  const strek = el('line', { y1: kant.o, y2: H - kant.u, class: 'sikte' });
  const prikker = vist.map((s) => el('circle', { r: 5, class: 'punkt', fill: s.farge }));
  const gruppe = el('g', { visibility: 'hidden' });
  gruppe.append(strek, ...prikker);
  svg.append(gruppe);
  const lapp = html('div', undefined, 'lapp');
  lapp.hidden = true;
  boks.append(lapp);

  const vis = (t) => {
    sikte = Math.min(til, Math.max(fra, Math.round(t / DAG) * DAG));
    const px = x(sikte);
    strek.setAttribute('x1', px);
    strek.setAttribute('x2', px);
    gruppe.setAttribute('visibility', 'visible');
    lapp.replaceChildren(html('div', datotekst(sikte, { day: 'numeric', month: 'long', year: 'numeric' })), ...vist.map((s, i) => {
      const r = gjaldt(s.punkter, sikte);
      prikker[i].setAttribute('visibility', r === null ? 'hidden' : 'inherit');
      if (r !== null) { prikker[i].setAttribute('cx', px); prikker[i].setAttribute('cy', y(r)); }
      const rad = html('div');
      rad.append(prikk(s), s.navn, html('b', r ?? '–'));
      return rad;
    }));
    lapp.hidden = false;
    const bredde = lapp.offsetWidth;
    const venstre = px + 14 + bredde > B ? px - 14 - bredde : px + 14;
    lapp.style.transform = `translate(${Math.max(0, venstre)}px, ${kant.o}px)`;
  };
  const skjul = () => { sikte = null; gruppe.setAttribute('visibility', 'hidden'); lapp.hidden = true; };
  const fraPeker = (e) => vis(fra + ((e.clientX - svg.getBoundingClientRect().left - kant.v) / (B - kant.v - kant.h)) * (til - fra));

  svg.addEventListener('pointermove', fraPeker);
  svg.addEventListener('pointerdown', fraPeker);
  svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') skjul(); });
  svg.addEventListener('blur', skjul);
  svg.addEventListener('keydown', (e) => {
    const hopp = Math.max(1, Math.round((til - fra) / DAG / 60)) * DAG;
    if (e.key === 'Escape') skjul();
    else if (e.key === 'ArrowLeft') vis((sikte ?? til) - hopp);
    else if (e.key === 'ArrowRight') vis((sikte ?? til) + hopp);
    else return;
    e.preventDefault();
  });
}

function tegn() {
  for (const k of document.querySelectorAll('#rating [data-kontroll]')) k.setAttribute('aria-pressed', k.dataset.kontroll === valg.kontroll);
  for (const k of document.querySelectorAll('#rating [data-dager]')) k.setAttribute('aria-pressed', Number(k.dataset.dager) === valg.dager);
  for (const k of document.querySelectorAll('#rating [data-visning]')) k.setAttribute('aria-pressed', k.dataset.visning === valg.visning);
  $('graf').hidden = valg.visning !== 'graf';
  $('ratingtabell').hidden = valg.visning !== 'tabell';
  const data = utvalg();
  tegnSpillere(data);
  tegnTabell(data);
  tegnGraf(data);
}

for (const k of document.querySelectorAll('#rating [data-kontroll]')) k.onclick = () => { valg.kontroll = k.dataset.kontroll; tegn(); };
for (const k of document.querySelectorAll('#rating [data-dager]')) k.onclick = () => { valg.dager = Number(k.dataset.dager); tegn(); };
for (const k of document.querySelectorAll('#rating [data-visning]')) k.onclick = () => { valg.visning = k.dataset.visning; tegn(); $('ratingtabell').scrollTop = 0; };

try {
  const [liste, tall] = await Promise.all([json('spillere.json'), hentTall()]);
  spillere = liste.map((s, i) => ({
    navn: s.navn,
    figur: s.figur,
    farge: `var(--spiller-${i + 1})`,
    serier: Object.fromEntries(Object.entries(tall[s.bruker] ?? {}).map(([k, v]) => [k, v.map(([d, r]) => [Date.parse(d), r])])),
  })).filter((s) => Object.keys(s.serier).length);
  if (spillere.length) {
    $('rating').hidden = false;
    // Tegner også når bredden endrer seg, og når forsida vises igjen etter øving.
    let bredde = 0;
    new ResizeObserver(([e]) => { const b = Math.round(e.contentRect.width); if (b && b !== bredde) { bredde = b; tegn(); } }).observe($('graf'));
    tegn();
  }
} catch (e) { console.warn('Ratingene kunne ikke lastes', e); }
