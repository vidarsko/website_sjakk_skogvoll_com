// Metaforene i sluttspillguidene, tegnet på brettet. Et bilde skrives «navn:felter», som «gjerde:a5-h5» eller
// «mine:c5,e4». To felter med bindestrek er hjørnene i et område eller endene på en linje. Reglene står i AGENTS.md.
// Alt er tegnet her: mørk kontur, hvit kant utenfor og flate farger, som merkene på åpningene.
const S = 40;
const K = '#24101E', TEGL = '#C2603F', FUGE = '#F3DCC8', STEIN = '#B4AEBC', TRE = '#A9693C', LYSTRE = '#D79A5B', STÅL = '#D5DAE3', GULL = '#FFC93C', RØD = '#D8343F', HVIT = '#FFFFFF';

// Stilen må stå på elementet, for stilarket har egne regler for pilene.
const f = (fyll, strek = K, bredde = 1.5, mer = '') => `style="fill:${fyll};stroke:${strek};stroke-width:${bredde};stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:none;opacity:1;${mer}"`;
const rekt = (x, y, b, h, stil, rx = 0) => `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${rx}" ${stil}/>`;
const sirkel = (x, y, r, stil) => `<circle cx="${x}" cy="${y}" r="${r}" ${stil}/>`;
const sti = (d, stil) => `<path d="${d}" ${stil}/>`;
// Samme strek to ganger: først konturen, så fargen.
const tau = (d, farge, bredde) => sti(d, f('none', K, bredde + 3)) + sti(d, f('none', farge, bredde));
const gruppe = (x, y, vinkel, innhold) => `<g transform="translate(${x} ${y}) rotate(${vinkel})">${innhold}</g>`;
const mellom = (a, b) => ({ l: Math.hypot(b[0] - a[0], b[1] - a[1]), v: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI });
const boks = (a, b = a) => ({ x: Math.min(a[0], b[0]) - 20, y: Math.min(a[1], b[1]) - 20, b: Math.abs(a[0] - b[0]) + S, h: Math.abs(a[1] - b[1]) + S });
const serie = (n, lag) => Array.from({ length: n }, (_, i) => lag(i)).join('');

function hengelås(x, y) {
  return tau(`M${x - 5} ${y}v-5a5 5 0 0 1 10 0v5`, STÅL, 2.5) + rekt(x - 8, y - 1, 16, 13, f(GULL), 2) + sirkel(x, y + 4.5, 1.6, f(K)) + sti(`M${x} ${y + 5}v3`, f('none', K, 1.8));
}

const BILDER = {
  mine: ([x, y]) => {
    const pigger = serie(8, (i) => { const v = i * Math.PI / 4, c = Math.cos(v), s = Math.sin(v); return tau(`M${x + c * 10} ${y + s * 10}L${x + c * 15} ${y + s * 15}`, '#5B6170', 3); });
    return pigger + sirkel(x, y, 11.5, f('#434957')) + sti(`M${x - 7} ${y - 3}a8 8 0 0 1 5-5`, f('none', '#A7AEBD', 2)) + sirkel(x, y, 4, f(RØD)) + sirkel(x - 1.2, y - 1.2, 1, f(HVIT, 'none'));
  },
  // Et målebånd rundt feltene kongen må være innenfor.
  kvadrat: (a, b) => {
    const r = boks(a, b), [x, y, w, h] = [r.x + 4, r.y + 4, r.b - 8, r.h - 8], d = `M${x} ${y}h${w}v${h}h${-w}z`;
    return rekt(x, y, w, h, f(GULL, 'none', 0, 'opacity:.3;')) + sti(d, f('none', K, 8)) + sti(d, f('none', GULL, 5.5)) + sti(d, f('none', K, 5.5, 'stroke-linecap:butt;stroke-dasharray:1 7;'))
      + [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([p, q]) => sirkel(p, q, 5, f(RØD)) + sirkel(p - 1.3, q - 1.3, 1.2, f(HVIT, 'none'))).join('');
  },
  mur: (a, b) => {
    const r = boks(a, b);
    let ut = rekt(r.x + 1, r.y + 1, r.b - 2, r.h - 2, f(FUGE));
    for (let rad = 0; rad < r.h / 10; rad += 1) {
      for (let k = rad % 2 ? -10 : 0; k < r.b; k += 20) {
        const venstre = Math.max(k + 1, 2), høyre = Math.min(k + 19, r.b - 2);
        if (høyre - venstre > 2) ut += rekt(r.x + venstre, r.y + rad * 10 + 1.5, høyre - venstre, 7.5, f((rad * 3 + k / 10) % 4 ? TEGL : '#AB4E30', 'none', 0), 1);
      }
    }
    return ut + rekt(r.x + 1, r.y + 1, r.b - 2, r.h - 2, f('none'));
  },
  festning: (a, b) => {
    const r = boks(a, b), topp = r.y + 14;
    let d = `M${r.x + 1} ${r.y + 39}V${topp - 10}`;
    for (let k = 0; k < r.b; k += 20) d += `H${r.x + k + 11}v10H${Math.min(r.x + k + 20, r.x + r.b - 1)}${k + 20 < r.b ? 'v-10' : ''}`;
    let ut = sti(`${d}V${r.y + 39}z`, f(STEIN));
    for (let rad = 0; rad < 3; rad += 1) for (let k = rad % 2 ? 10 : 0; k < r.b; k += 20) ut += sti(`M${r.x + Math.max(k, 2)} ${topp + 1 + rad * 8}v7`, f('none', '#7D7689', 1.2));
    for (let rad = 0; rad < 3; rad += 1) ut += sti(`M${r.x + 2} ${topp + rad * 8}h${r.b - 4}`, f('none', '#7D7689', 1.2));
    return ut;
  },
  gjerde: (a, b) => {
    const r = boks(a, b);
    return [16, 28].map((y) => rekt(r.x + 1, r.y + y, r.b - 2, 4.5, f('#B98049', K, 1.2))).join('')
      + serie(Math.floor(r.b / 10), (i) => sti(`M${r.x + i * 10 + 2} ${r.y + 38}v-25l3-5 3 5v25z`, f(i % 2 ? '#E9C28D' : '#F2D3A6', K, 1.2)));
  },
  bom: (a, b) => {
    const r = boks(a, b), y = r.y + 21, x = r.x + 6, l = r.b - 12;
    return [r.x + 9, r.x + r.b - 9].map((p) => rekt(p - 4, r.y + 14, 8, 25, f('#5B6170'), 1)).join('')
      + rekt(x, y, l, 11, f(HVIT), 2) + serie(Math.floor(l / 24), (i) => sti(`M${x + 5 + i * 24} ${y + 10}l5-9h10l-5 9z`, f(RØD, 'none', 0))) + rekt(x, y, l, 11, f('none'), 2);
  },
  dør: (a, b) => {
    const r = boks(a, b), x = r.x + 5, w = 30, h = r.h - 5, y = r.y + 3, n = r.h > S ? 3 : 2, ph = (h - 6 - n * 4) / n;
    return rekt(x - 3, y - 2, w + 6, h + 3, f('#6E4022'), 1) + rekt(x, y + 1, w, h, f(TRE), 1)
      + serie(n, (i) => rekt(x + 5, y + 5 + i * (ph + 4), w - 10, ph, f(LYSTRE, '#6E4022', 1.2), 1))
      + sirkel(x + w - 5, y + h * .52, 2.8, f(GULL)) + hengelås(x + 8, y + h * .52);
  },
  bro: (a, b) => {
    const r = boks(a, b), dekk = r.y + 17, bunn = r.y + 39, n = Math.max(2, Math.round(r.b / 40)), bw = r.b / n;
    const buer = serie(n, (i) => `H${r.x + r.b - i * bw - 5}V${bunn - 5}a${bw / 2 - 5} 13 0 0 0 ${-(bw - 10)} 0V${bunn}`);
    return sti(`M${r.x} ${dekk}H${r.x + r.b}V${bunn}${buer}H${r.x}z`, f(STEIN))
      + rekt(r.x, dekk - 2, r.b, 6, f('#D3CEDA')) + serie(Math.floor(r.b / 13.3) + 1, (i) => sti(`M${r.x + 1 + i * 13.1} ${dekk - 2}v-10`, f('none', K, 2.4)))
      + tau(`M${r.x + 1} ${dekk - 12}h${r.b - 2}`, '#D3CEDA', 2.5);
  },
  bur: (a, b) => {
    const r = boks(a, b), [x, y, w, h] = [r.x + 4, r.y + 4, r.b - 8, r.h - 8], n = Math.round(w / 20);
    return serie(n - 1, (i) => tau(`M${x + (i + 1) * w / n} ${y}v${h}`, STÅL, 2)) + tau(`M${x} ${y}h${w}v${h}h${-w}z`, '#9AA2B1', 5)
      + [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([p, q]) => sirkel(p, q, 5, f(GULL))).join('') + hengelås(x + w, y + h / 2 - 5);
  },
  // Snora går fra det første feltet til det siste og har en løkke rundt de i mellom.
  snor: (a, b, ...løkker) => {
    const { l, v } = mellom(a, b), n = Math.round(l / 14);
    const d = `M10 0${serie(n - 1, (i) => `q${(l - 10) / (n - 1) / 2} ${i % 2 ? 5 : -5} ${(l - 10) / (n - 1)} 0`)}`;
    const hampe = (vei) => tau(vei, '#E2B25C', 4) + sti(vei, f('none', '#8A5A22', 4, 'stroke-linecap:butt;stroke-dasharray:1.3 4;'));
    return gruppe(a[0], a[1], v, hampe(d)) + [b, ...løkker].map(([x, y]) => hampe(`M${x + 14} ${y}a14 14 0 1 1 -.1 -1z`)).join('');
  },
  kjetting: (a, b) => {
    // Den ligger litt til siden, så brikkene synes.
    const { l, v } = mellom(a, b), n = Math.max(3, Math.round((l + 22) / 11));
    return gruppe(a[0], a[1], v, `<g transform="translate(0 -13)">${serie(n, (i) => {
      const x = -11 + i * (l + 22) / (n - 1);
      return i % 2 ? tau(`M${x - 6} 0h12`, STÅL, 3) : `<ellipse cx="${x}" cy="0" rx="8" ry="5" ${f('none', K, 6)}/><ellipse cx="${x}" cy="0" rx="8" ry="5" ${f('none', STÅL, 3)}/>`;
    })}</g>`);
  },
  // Grillspidd gjennom brikkene, med håndtaket ved brikka som gir sjakk.
  spidd: (a, b) => {
    const { l, v } = mellom(a, b);
    return gruppe(a[0], a[1], v, tau(`M10 0H${l + 12}`, STÅL, 2.5) + sti(`M${l + 10} -4l10 4-10 4z`, f(STÅL)) + sirkel(5, 0, 6, f('none', K, 6)) + sirkel(5, 0, 6, f('none', STÅL, 3)));
  },
  nagle: (a, b) => {
    const { l, v } = mellom(a, b);
    return gruppe(a[0], a[1], v, sti(`M0 -4.5H${l - 16}L${l} 0L${l - 16} 4.5H0z`, f(STÅL)) + sti(`M4 -1.5H${l - 18}`, f('none', HVIT, 1.5)) + rekt(-5, -12, 7, 24, f('#9AA2B1'), 2));
  },
  // Skaftet står på feltet brikka gafler fra, og hver tann går til en brikke.
  gaffel: (a, ...mål) => {
    const retning = mål.map((m) => mellom(a, m)), snitt = [0, 1].map((k) => -mål.reduce((s, m, i) => s + (m[k] - a[k]) / retning[i].l, 0));
    const ende = ([dx, dy]) => { const l = Math.hypot(dx, dy); return [a[0] + dx / l * 44, a[1] + dy / l * 44]; };
    // Går skaftet utenfor brettet, står det rett ut fra den første tanna i stedet.
    let slutt = ende(snitt);
    if (slutt.some((n) => n < 4 || n > 316)) slutt = ende([a[0] - mål[0][0], a[1] - mål[0][1]]);
    const skaft = mellom(a, slutt);
    const tenner = mål.map((m, i) => gruppe(a[0], a[1], retning[i].v, sti(`M0 -4.5H${retning[i].l - 24}L${retning[i].l - 6} 0L${retning[i].l - 24} 4.5H0z`, f(STÅL)))).join('');
    return gruppe(a[0], a[1], skaft.v, sti('M0 -5H20V5H0z', f(STÅL)) + sti(`M18 -6.5H${skaft.l - 4}a6.5 6.5 0 0 1 0 13H18z`, f(TRE)) + sti(`M24 -2H${skaft.l - 6}`, f('none', LYSTRE, 2))) + tenner + sirkel(a[0], a[1], 15, f(STÅL));
  },
  // En arm i rød kappe som skyver motstanderen unna.
  arm: (a, b) => {
    const { l, v } = mellom(a, b), h = l - 24, opp = Math.abs(v) > 90 ? -1 : 1;
    return gruppe(a[0], a[1], v, `<g transform="scale(1 ${opp})">` + rekt(8, -8, h - 18, 16, f(RØD), 5) + rekt(h - 15, -10, 7, 20, f(HVIT), 2)
      + sti(`M${h - 8} -6h5l2-9q1-3 4-2 2 1 1 4l3 1q4 1 4 5v9q0 7-7 7h-12z`, f('#F2C4A0')) + sti(`M${h + 4} -1h5M${h + 4} 4h5M${h + 3} 9h5`, f('none', K, 1.2))
      + [-11, 0, 11].map((y) => sti(`M${h + 14} ${y}h${y ? 6 : 9}`, f('none', GULL, 3))).join('') + '</g>');
  },
  // Fotspor langs veien brikka går.
  spor: (...p) => p.slice(1).map((b, i) => {
    const { l, v } = mellom(p[i], b), n = Math.max(2, Math.round((l - 14) / 15));
    return gruppe(p[i][0], p[i][1], v, serie(n, (k) => {
      const x = 14 + k * (l - 26) / Math.max(1, n - 1), y = k % 2 ? 5 : -5;
      return `<ellipse cx="${x + 2}" cy="${y}" rx="4.6" ry="3" ${f(GULL)}/><circle cx="${x - 5}" cy="${y}" r="2.2" ${f(GULL)}/>`;
    }));
  }).join(''),
  // Veien kongen går. Er den tilbake der den startet, er trekanten hel.
  trekant: (...p) => { const d = `M${p.map((q) => q.join(' ')).join('L')}`, hel = p.length > 3; return (hel ? sti(`${d}z`, f(GULL, 'none', 0, 'opacity:.35;')) : '') + tau(hel ? `${d}z` : d, GULL, 7) + p.map(([x, y]) => sirkel(x, y, 6, f(RØD))).join(''); },
  // En W malt på brettet, med hestesko der springeren lander.
  hestesko: (...p) => tau(`M${p.map((q) => q.join(' ')).join('L')}`, GULL, 7)
    + p.map(([x, y]) => { const d = `M${x - 5} ${y + 9}c-7-8-5-17 5-17s12 9 5 17`; return sirkel(x, y, 15, f(HVIT)) + tau(d, '#8D95A5', 4.5) + [[-6.5, 1], [-3.5, -5], [3.5, -5], [6.5, 1]].map(([dx, dy]) => sirkel(x + dx, y + dy, .9, f(K, 'none'))).join(''); }).join(''),
  krok: ([x, y]) => tau(`M${x + 9} -2V${y - 14}`, HVIT, 1) + `<ellipse cx="${x + 9}" cy="${Math.max(12, y - 42)}" rx="6" ry="8" ${f(HVIT)}/>` + sti(`M${x + 3} ${Math.max(12, y - 42)}a6 8 0 0 1 12 0z`, f(RØD))
    + tau(`M${x + 9} ${y - 14}v19a10 10 0 0 1-20 0v-3`, STÅL, 3) + sti(`M${x - 11} ${y - 6}l-5 9 9-1z`, f(STÅL)) + sirkel(x + 9, y - 15, 3, f('none', K, 2)),
  gris: ([x, y]) => [-8, 6].map((dx) => rekt(x + dx - 1, y + 8, 6, 8, f('#E88BA5'), 1)).join('') + tau(`M${x - 14} ${y}q-5-1-4-6`, '#F3A6BB', 2) + `<ellipse cx="${x}" cy="${y + 2}" rx="15" ry="11" ${f('#F3A6BB')}/>`
    + sti(`M${x + 4} ${y - 7}l2-8 7 6z`, f('#E88BA5')) + rekt(x + 12, y - 1, 6, 8, f('#E88BA5'), 2) + sirkel(x + 9, y - 1, 1.4, f(K, 'none')) + sti(`M${x - 7} ${y - 6}q5-2 9 0`, f('none', K, 2.4)) + sirkel(x - 2, y - 14, 5, f(GULL)),
  nett: (a, b) => {
    const r = boks(a, b), n = Math.round(r.b / 13.4), m = Math.round(r.h / 13.4);
    const d = serie(n + 1, (i) => `M${r.x + 1 + i * (r.b - 2) / n} ${r.y + 1}q${i % 2 ? 3 : -3} ${r.h / 2} 0 ${r.h - 2}`) + serie(m + 1, (i) => `M${r.x + 1} ${r.y + 1 + i * (r.h - 2) / m}q${r.b / 2} ${i % 2 ? 3 : -3} ${r.b - 2} 0`);
    return sti(d, f('none', K, 2.6)) + sti(d, f('none', '#FFE3B5', 1.3));
  },
};
// Det som skal ligge foran brikkene. Resten ligger under dem.
const FORAN = new Set(['bur', 'kjetting', 'spidd', 'arm', 'krok', 'nett']);

// midt gir midten av et felt på brettet, slik det er snudd.
export function tegnBilder(svg, bilder, midt) {
  for (const bilde of bilder.split(' ').filter(Boolean)) {
    const [navn, felter] = bilde.split(':');
    const deler = felter.split(',').map((d) => d.split('-').map(midt));
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', `metaforbilde ${navn}`);
    // Bilder av ett felt eller område tegnes for hvert av dem. De andre er én tegning gjennom alle feltene.
    const samlet = ['snor', 'gaffel', 'spor', 'trekant', 'hestesko'].includes(navn);
    g.innerHTML = samlet ? BILDER[navn](...deler.flat()) : deler.map((d) => BILDER[navn](...d)).join('');
    if (FORAN.has(navn)) svg.append(g); else svg.insertBefore(g, svg.querySelector('use'));
  }
}
