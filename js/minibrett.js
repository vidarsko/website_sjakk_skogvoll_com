// Et lite, stille brett som viser en ekte stilling. Brukes i lister i stedet for ikoner.
const NS = 'http://www.w3.org/2000/svg';
export function minibrett(fen, side = 'w') {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 320 320');
  svg.setAttribute('class', 'minibrett');
  svg.setAttribute('aria-hidden', 'true');
  const lag = (navn, attr) => { const e = document.createElementNS(NS, navn); for (const k in attr) e.setAttribute(k, attr[k]); svg.append(e); };
  lag('rect', { width: 320, height: 320, class: 'lys' });
  for (let i = 0; i < 64; i += 1) if ((i + (i >> 3)) % 2) lag('rect', { x: (i % 8) * 40, y: (i >> 3) * 40, width: 40, height: 40, class: 'mørk' });
  fen.split(' ')[0].split('/').forEach((rad, r) => {
    let k = 0;
    for (const c of rad) {
      if (c > '0' && c < '9') { k += Number(c); continue; }
      const [x, y] = side === 'w' ? [k, r] : [7 - k, 7 - r];
      lag('use', { href: `vendor/cm-chessboard/assets/pieces/standard.svg#${c < 'a' ? 'w' : 'b'}${c.toLowerCase()}`, transform: `translate(${x * 40} ${y * 40})` });
      k += 1;
    }
  });
  return svg;
}

// Et større brett til artiklene, med koordinater, piler og ringer. Tegnene skrives som i PGN: «Ge2e4,Rd8h4»
// og «Gd5». Grønt er vår idé, og rødt og stiplet er trusselen. siste er rutene i trekket som nettopp er spilt.
export function figurbrett(fen, side, tegn = '', siste = []) {
  const svg = minibrett(fen, side);
  const S = 40;
  svg.setAttribute('class', 'figurbrett');
  svg.setAttribute('viewBox', '-20 -2 342 344');
  const lag = (navn, attr, tekst) => { const e = document.createElementNS(NS, navn); for (const k in attr) e.setAttribute(k, attr[k]); if (tekst) e.textContent = tekst; svg.append(e); };
  lag('rect', { width: 320, height: 320, class: 'ramme' });
  for (let i = 0; i < 8; i += 1) {
    lag('text', { x: -11, y: i * S + 25 }, String(side === 'w' ? 8 - i : i + 1));
    lag('text', { x: i * S + 20, y: 337 }, String.fromCharCode(97 + (side === 'w' ? i : 7 - i)));
  }
  const midt = (felt) => { const k = felt.charCodeAt(0) - 97, r = 8 - Number(felt[1]); return side === 'w' ? [k * S + 20, r * S + 20] : [(7 - k) * S + 20, (7 - r) * S + 20]; };
  for (const felt of siste) {
    const [x, y] = midt(felt), rute = document.createElementNS(NS, 'rect');
    for (const [navn, verdi] of Object.entries({ x: x - 20, y: y - 20, width: S, height: S, class: 'siste' })) rute.setAttribute(navn, verdi);
    svg.insertBefore(rute, svg.querySelector('use'));
  }
  for (const t of tegn.split(',').map((s) => s.trim()).filter(Boolean)) {
    const slag = t[0] === 'R' ? 'trussel' : 'idé';
    const [x1, y1] = midt(t.slice(1, 3));
    if (t.length === 3) { lag('circle', { cx: x1, cy: y1, r: 17, class: slag }); continue; }
    const [x2, y2] = midt(t.slice(3, 5));
    const l = Math.hypot(x2 - x1, y2 - y1), x = (x2 - x1) / l, y = (y2 - y1) / l;
    const bx = x2 - x * 14, by = y2 - y * 14;
    lag('path', { d: `M${x1 + x * 10} ${y1 + y * 10}L${bx} ${by}`, class: slag });
    lag('polygon', { points: `${x2 + x * 6},${y2 + y * 6} ${bx - y * 11},${by + x * 11} ${bx + y * 11},${by - x * 11}`, class: slag });
  }
  return svg;
}
