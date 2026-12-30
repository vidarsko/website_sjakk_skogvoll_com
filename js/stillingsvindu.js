// Et lite brett som kommer fram når du holder over et trekk i lista, eller trykker på det.
import { figurbrett } from './minibrett.js?v=20261230-111307';

const vindu = document.createElement('div');
vindu.className = 'stillingsvindu';
vindu.hidden = true;
document.body.append(vindu);
let eier = null;
let fast = false; // du har trykket, så det blir stående til du trykker igjen

export function lukkStilling() {
  eier?.setAttribute('aria-expanded', 'false');
  eier = null;
  fast = false;
  vindu.hidden = true;
}

function vis(knapp, node, side) {
  if (eier !== knapp) lukkStilling();
  eier = knapp;
  knapp.setAttribute('aria-expanded', 'true');
  vindu.replaceChildren(figurbrett(node.fen, side, '', [node.fra, node.til]));
  vindu.hidden = false;
  // Over raden når det er plass, ellers under trekkene, så navnet og de andre trekkene synes. Aldri utenfor kanten.
  const k = knapp.getBoundingClientRect();
  const { width: b, height: h } = vindu.getBoundingClientRect();
  vindu.style.left = `${Math.max(8, Math.min(k.left + k.width / 2 - b / 2, document.documentElement.clientWidth - b - 8))}px`;
  const over = knapp.closest('.rad').getBoundingClientRect().top - h;
  vindu.style.top = `${over > 8 ? over : knapp.closest('p').getBoundingClientRect().bottom + 8}px`;
}

export function trekknapp(node, side) {
  const k = document.createElement('button');
  k.type = 'button';
  k.className = 'trekk';
  k.textContent = node.san;
  k.setAttribute('aria-label', `${node.san}, vis stillingen`);
  k.setAttribute('aria-expanded', 'false');
  k.onpointerenter = (h) => { if (h.pointerType === 'mouse') vis(k, node, side); };
  k.onpointerleave = (h) => { if (h.pointerType === 'mouse' && !fast) lukkStilling(); };
  k.onfocus = () => { if (k.matches(':focus-visible')) vis(k, node, side); };
  k.onblur = () => { if (eier === k) lukkStilling(); };
  k.onclick = () => {
    if (eier === k && fast) return lukkStilling();
    vis(k, node, side);
    fast = true;
  };
  return k;
}

addEventListener('scroll', lukkStilling, { passive: true });
addEventListener('hashchange', lukkStilling);
addEventListener('keydown', (h) => { if (h.key === 'Escape') lukkStilling(); });
addEventListener('pointerdown', (h) => { if (eier && !h.target.closest?.('.trekk')) lukkStilling(); });
