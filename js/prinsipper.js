// Prinsippene våre: knappene øverst under Åpningsspill, og en artikkel til hvert.
// Artiklene ligger i prinsipper/. En <figure> har trekkene fram til stillingen i data-trekk, eller en stilling
// i data-fen. data-tegn er piler og ringer, og data-side="b" snur brettet. En plan har veien fram til stillingen i
// data-fra og planen i data-trekk. Den viser målet først, og trekkene under går fra stillingen og dit.
import { Chess } from '../vendor/chess.js';
import { $ } from './brett.js?v=20261230-120445';
import { tegnBrett } from './figurer.js?v=20261230-120445';
import { figurbrett } from './minibrett.js?v=20261230-120445';

export const PRINSIPPER = { sentrum: 'Hold sentrum', brikkene: 'Få ut brikkene', kongen: 'Kongen i sikkerhet', gratis: 'Ikke gi bort noe', utfordre: 'Utfordre sentrum' };

// Figurene på knappene. Reglene for dem står i js/figurer.js.
const FIGURER = {
  sentrum: ['8/8/8/8/3PP3/8/8/8', { utsnitt: 'c3-f6', lys: 'd4 e4 d5 e5' }],
  brikkene: ['8/8/8/8/5B2/2N5/8/8', { utsnitt: 'b1-f5', pil: 'b1c3 c1f4' }],
  kongen: ['8/8/8/8/8/8/5PPP/5RK1', { utsnitt: 'e1-h4', dreining: -.3, størrelse: 1.15 }],
  gratis: ['8/8/8/3p4/4Q3/8/8/8', { utsnitt: 'c3-f6', pil: 'd5e4', veltet: 'e4' }],
  utfordre: ['8/8/8/2p5/3PP3/8/8/8', { utsnitt: 'c3-f6', pil: 'c5d4' }],
};

export function tegnPrinsipper() {
  $('prinsipper').replaceChildren(...Object.entries(PRINSIPPER).map(([id, navn]) => {
    const a = document.createElement('a');
    a.href = `#prinsipp/${id}`;
    a.append(tegnBrett(FIGURER[id][0], { dreining: .3, størrelse: 1.4, ...FIGURER[id][1] }), navn);
    return a;
  }));
}

// Trekkene under et eksempel er knapper. Hold over, eller bruk tab, for å se stillingen etter trekket. Et trykk
// låser den, så det virker på mobil også, og et trykk til går tilbake til eksemplet. Pilene hører til slutten.
function tegnFigur(figur) {
  const { fen, fra, trekk, tegn, starttegn, side = 'w' } = figur.dataset;
  const spill = new Chess(fen || undefined, { skipValidation: true });
  for (const san of fra?.split(' ') ?? []) spill.move(san);
  const fraStilling = Boolean(fen || fra);
  const første = { fen: spill.fen(), siste: [] };
  const linje = trekk ? trekk.split(' ').map((san) => { const t = spill.move(san); return { san, fen: spill.fen(), siste: [t.from, t.to] }; }) : [];
  if (fraStilling || !trekk) linje.unshift(første);
  const slutt = linje.length - 1;
  const p = document.createElement('p');
  p.className = 'notasjon';
  const start = fen ? 0 : slutt;
  // Står figuren i en del med tekst, peker ordene i hele delen på brettet. Derfor skal en del ha bare én figur.
  const metaforer = [...(figur.closest('.artikkel section') ?? figur).querySelectorAll('[data-metafor]')];
  let låst = start;
  let låstMetafor = null;
  let spilles = null;
  let klokke;
  const tegnStilling = (i, merker, bilder) => {
    figur.querySelector(':scope > svg')?.remove();
    figur.prepend(figurbrett(linje[i].fen, side, merker, linje[i].siste, bilder));
    knapper.forEach((k, n) => k.setAttribute('aria-pressed', n === i));
  };
  const vis = (i) => {
    clearTimeout(klokke);
    spilles = null;
    tegnStilling(i, i === slutt ? tegn : i === start ? starttegn : '');
  };
  // Metaforen er ett bilde eller flere etter hverandre, delt med «|». Et tall først er hvor mange trekk som er spilt.
  const visMetafor = (metafor) => {
    if (spilles === metafor) return;
    clearTimeout(klokke);
    spilles = metafor;
    const ruter = metafor.dataset.metafor.split('|').map((rute) => {
      const [, nr, resten] = rute.trim().match(/^(\d+ )?(.*)$/);
      const deler = resten.split(' ');
      return [nr ? Number(nr) - (fraStilling ? 0 : 1) : start, deler.filter((d) => !d.includes(':')).join(','), deler.filter((d) => d.includes(':')).join(' ')];
    });
    const spillAv = (n) => {
      tegnStilling(...ruter[n]);
      if (ruter[n + 1]) klokke = setTimeout(() => { if (figur.isConnected) spillAv(n + 1); }, 1100);
    };
    spillAv(matchMedia('(prefers-reduced-motion: reduce)').matches ? ruter.length - 1 : 0);
  };
  const visLåst = () => { if (låstMetafor) visMetafor(låstMetafor); else vis(låst); };
  const låsMetafor = (metafor) => {
    låstMetafor = metafor;
    metaforer.forEach((m) => m.setAttribute('aria-pressed', String(m === metafor)));
  };
  const knapper = (trekk ? linje : []).map(({ san }, i) => {
    const k = document.createElement('button');
    k.type = 'button';
    k.textContent = san ?? 'Start';
    k.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') vis(i); });
    k.addEventListener('focus', () => { if (k.matches(':focus-visible')) vis(i); });
    k.addEventListener('blur', visLåst);
    k.addEventListener('click', () => {
      låsMetafor(null);
      låst = låst === i ? start : i;
      vis(låst);
    });
    return k;
  });
  for (const metafor of metaforer) {
    metafor.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') visMetafor(metafor); });
    metafor.addEventListener('pointerleave', visLåst);
    metafor.addEventListener('focus', () => { if (metafor.matches(':focus-visible')) visMetafor(metafor); });
    metafor.addEventListener('blur', visLåst);
    metafor.addEventListener('click', () => { låsMetafor(låstMetafor === metafor ? null : metafor); visLåst(); });
    metafor.addEventListener('keydown', (e) => { if (e.key === 'Escape') { låsMetafor(null); visLåst(); } });
  }
  if (!trekk) { vis(start); return; }
  p.addEventListener('pointerleave', visLåst);
  const [, tur, , , , startnummer] = første.fen.split(' ');
  let nummer = Number(startnummer);
  let i = 0;
  if (fraStilling) p.append(knapper[i++]);
  if (tur === 'b') {
    const svart = document.createElement('span');
    svart.append(`${nummer++}…`, knapper[i++]);
    p.append(svart);
  }
  for (; i < linje.length; i += 2) {
    const par = document.createElement('span');
    par.append(`${nummer++}.`, ...knapper.slice(i, i + 2));
    p.append(par);
  }
  figur.querySelector('figcaption').prepend(p);
  vis(start);
}

export function åpnePrinsipp(id) {
  const nøkler = Object.keys(PRINSIPPER);
  const neste = nøkler[(nøkler.indexOf(id) + 1) % nøkler.length];
  return åpneArtikkel({
    fil: `prinsipper/${id}.html`,
    navn: PRINSIPPER[id],
    tilbake: { href: '#apning', navn: 'Åpningsspill' },
    neste: { navn: PRINSIPPER[neste], href: `#prinsipp/${neste}` },
  });
}

export async function åpneArtikkel({ fil, navn, tilbake, neste, brikker, tittel = [navn], valg = [] }) {
  const adresse = location.hash;
  const artikkelbrikker = $('artikkelbrikker');
  artikkelbrikker.replaceChildren(...(brikker ? [brikker.cloneNode(true)] : []));
  artikkelbrikker.hidden = !brikker;
  $('artikkeltittel').replaceChildren(...tittel);
  $('artikkelvalg').replaceChildren(...valg);
  $('artikkelvalg').hidden = !valg.length;
  $('oppartikkel').href = tilbake.href;
  $('artikkeltilbake').textContent = tilbake.navn;
  $('artikkeltekst').replaceChildren();
  $('nesteartikkel').hidden = true;
  let tekst = '<p>Artikkelen kunne ikke lastes. Prøv igjen om litt.</p>';
  try {
    const svar = await fetch(fil, { cache: 'no-cache' });
    if (svar.ok) tekst = await svar.text();
  } catch { /* uten nett */ }
  if (location.hash !== adresse) return;
  $('artikkeltekst').innerHTML = tekst;
  for (const figur of $('artikkeltekst').querySelectorAll('figure')) tegnFigur(figur);
  if (neste) {
    $('nesteartikkel').textContent = `Neste: ${neste.navn}`;
    $('nesteartikkel').href = neste.href;
    $('nesteartikkel').hidden = false;
  }
}
