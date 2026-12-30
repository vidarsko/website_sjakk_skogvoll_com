// Figurene på forsida og på prinsippknappene: et brett sett skrått ovenfra, med enkle brikker i to farger.
// tegnBrett(fen, valg) gir en <svg>. valg.utsnitt er ruter som «c2-f5», og ellers vises hele brettet.
// valg.lys er ruter som lyser, valg.pil er piler som «c5d4», og valg.veltet er brikker som ligger.
// valg.dreining er hvor skrått brettet står, og valg.størrelse er hvor store brikkene er.
const NS = 'http://www.w3.org/2000/svg';

// Brikkene er tegnet i samme form som bonden i logoen. Ei rute er 100 bred, og foten står på y = 0.
const fot = (b, hals, topp) => `M${-b}-12v8a${b} 13 0 0 0 ${2 * b} 0v-8C${b - 12}-26 ${hals + 3}${-topp * .55} ${hals}${-topp}h${-2 * hals}C${-hals - 3}${-topp * .55} ${12 - b}-26 ${-b}-12z`;
const krage = (b, y) => `M${-b}${-y - 8}h${2 * b}a4 4 0 0 1 0 9h${-2 * b}a4 4 0 0 1 0-9z`;
const kule = (r, y) => `M${-r}${-y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const BRIKKER = {
  p: [fot(31, 11, 78), krage(19, 78), kule(23, 106)],
  r: [fot(35, 19, 92), 'M-30-134h14v12h9v-12h14v12h9v-12h14v32l-9 12h-42l-9-12z'],
  n: ['M-33-12v8a33 13 0 0 0 66 0v-8C40-62 40-112 6-132L2-150l-14 15C-32-126-42-104-52-84c-4 9 3 19 13 17 10-1 16-9 30-9C-10-54-33-42-33-12z'],
  b: [fot(33, 11, 98), krage(21, 98), 'M0-168C16-152 25-140 25-127c0 11-6 18-13 21h-24c-7-3-13-10-13-21 0-13 9-25 25-41z', kule(7, 170)],
  q: [fot(37, 13, 118), krage(23, 118), 'M-17-126-34-176l17 15L0-184l17 23 17-15-17 50z', kule(8, 189)],
  k: [fot(37, 14, 118), krage(24, 118), 'M-17-126-29-160C-22-172-12-175-6-175v-9h-11v-12H-6v-12H6v12h11v12H6v9c6 0 16 3 23 15l-12 34z'],
};
const HELNING = .86; // kameraet ser så mange radianer ned på brettet
const AVSTAND = 19;
const [SIN, COS] = [Math.sin(HELNING), Math.cos(HELNING)];
let nummer = 0;

export function tegnBrett(fen, { utsnitt = 'a1-h8', lys = '', pil = '', veltet = '', dreining = -.3, størrelse = 1.12 } = {}) {
  const [k0, r0, k1, r1] = [utsnitt.charCodeAt(0) - 97, +utsnitt[1] - 1, utsnitt.charCodeAt(3) - 96, +utsnitt[4]];
  const [mx, my] = [(k0 + k1) / 2, (r0 + r1) / 2];
  const avstand = AVSTAND * Math.max(k1 - k0, r1 - r0) / 8;
  const [s, c] = [Math.sin(dreining), Math.cos(dreining)];
  // Fra brettet til skjermen: drei, hell og forkort. Den tredje verdien er størrelsen på det som står der.
  const punkt = (x, y, h = 0) => {
    const dx = x - mx, dy = y - my, bredde = dx * c - dy * s, dybde = dx * s + dy * c;
    const z = 100 * avstand / (avstand + dybde * COS - h * SIN);
    return [bredde * z, -(dybde * SIN + h * COS) * z, z];
  };
  const flate = (...p) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const svg = document.createElementNS(NS, 'svg');
  const lag = (navn, attr, i = svg) => { const e = document.createElementNS(NS, navn); for (const n in attr) e.setAttribute(n, attr[n]); i.append(e); return e; };
  const id = `figur${nummer += 1}`;
  for (const farge of ['hvit', 'svart']) {
    const g = lag('linearGradient', { id: `${id}${farge}`, x1: 0, x2: 1, class: farge });
    for (const o of [.3, .95]) lag('stop', { offset: o }, g);
  }
  svg.setAttribute('class', 'figur');
  svg.setAttribute('aria-hidden', 'true');
  const TYKK = -.3 * (k1 - k0) / 8 - .08;
  const hjørner = [[k0, r0], [k1, r0], [k1, r1], [k0, r1]];
  const [a, b, d, e] = hjørner.map((p) => punkt(...p));
  const [a2, b2, d2, e2] = hjørner.map((p) => punkt(...p, TYKK));
  lag('polygon', { points: flate(a, b, b2, a2), class: 'kant' });
  lag('polygon', dreining < 0 ? { points: flate(a, e, e2, a2), class: 'kant side' } : { points: flate(b, d, d2, b2), class: 'kant side' });
  lag('polygon', { points: flate(a, b, d, e), class: 'lys' });
  const rute = (k, r, klasse) => lag('polygon', { points: flate(punkt(k, r), punkt(k + 1, r), punkt(k + 1, r + 1), punkt(k, r + 1)), class: klasse });
  const felt = (navn) => [navn.charCodeAt(0) - 97, +navn[1] - 1];
  for (let k = k0; k < k1; k += 1) for (let r = r0; r < r1; r += 1) if ((k + r) % 2 === 0) rute(k, r, 'mørk');
  for (const f of lys.split(' ').filter(Boolean)) rute(...felt(f), 'merket');

  const brikker = [];
  fen.split(' ')[0].split('/').forEach((rad, i) => {
    let k = 0;
    for (const t of rad) { if (t > '0' && t < '9') k += +t; else { if (k >= k0 && k < k1 && 7 - i >= r0 && 7 - i < r1) brikker.push({ t, k, r: 7 - i, p: punkt(k + .5, 7 - i + .5) }); k += 1; } }
  });
  // Like høyt over alle brett, så titlene under står på linje.
  const topp = Math.min(d[1], e[1]) - (k1 - k0) * 11 - (k1 - k0 < 8 ? 10 : 0);
  for (const { p: [x, y, z] } of brikker) lag('ellipse', { cx: x + .13 * z, cy: y + .02 * z, rx: .42 * z * størrelse, ry: .25 * z * størrelse, class: 'skygge' });
  for (const f of pil.split(' ').filter(Boolean)) {
    const [k, r] = felt(f), [k2, r2] = felt(f.slice(2)), l = Math.hypot(k2 - k, r2 - r), [x, y] = [(k2 - k) / l, (r2 - r) / l];
    const ved = (n, ut) => punkt(k + .5 + x * n - y * ut, r + .5 + y * n + x * ut);
    lag('polygon', { points: flate(ved(0, .1), ved(l - .8, .1), ved(l - .8, .28), ved(l - .42, 0), ved(l - .8, -.28), ved(l - .8, -.1), ved(0, -.1)), class: 'pil' });
  }
  brikker.sort((p, q) => p.p[1] - q.p[1]);
  for (const { t, k, r, p: [x, y, z] } of brikker) {
    const farge = t < 'a' ? 'hvit' : 'svart', type = t.toLowerCase(), m = z / 100 * størrelse;
    const ligger = veltet.includes(String.fromCharCode(97 + k) + (r + 1));
    const g = lag('g', { transform: `translate(${(x - (ligger ? 80 * m : 0)).toFixed(1)} ${(y + (ligger ? 14 * m : 6 * m)).toFixed(1)}) scale(${m.toFixed(3)} ${(m * .84).toFixed(3)})${ligger ? ' rotate(76)' : ''}`, class: farge });
    for (const form of BRIKKER[type]) lag('path', { d: form, fill: `url(#${id}${farge})` }, g);
  }
  const [venstre, høyre, bunn] = [Math.min(a[0], e[0]), Math.max(b[0], d[0]), Math.max(a2[1], b2[1])];
  const luft = (høyre - venstre) * .015;
  svg.setAttribute('viewBox', [venstre - luft, topp - luft, høyre - venstre + 2 * luft, bunn - topp + 2 * luft].map((n) => n.toFixed(1)).join(' '));
  return svg;
}

for (const el of document.querySelectorAll('[data-figur]')) {
  const { figur, utsnitt } = el.dataset;
  el.prepend(tegnBrett(figur, utsnitt ? { utsnitt, størrelse: .82 } : {}));
}
