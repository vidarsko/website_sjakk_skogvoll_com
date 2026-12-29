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

// Brettene som står rett i HTML-en, på forsida.
for (const el of document.querySelectorAll('[data-fen]')) el.prepend(minibrett(el.dataset.fen, el.dataset.side));
