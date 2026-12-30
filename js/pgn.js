// Leser PGN med varianter og kommentarer til et tre av stillinger.
// (chess.js leser PGN, men kaster variantene, og det er dem vi trenger.)
import { Chess } from '../vendor/chess.js';

// Samme stilling skal kjennes igjen uansett trekkrekkefølge: dropp trekktellerne i FEN.
export const nøkkel = (fen) => fen.split(' ').slice(0, 4).join(' ');

const TEGN = /\{([^}]*)\}|;[^\n]*|(\()|(\))|\$(\d+)|\[[^\]]*\]|(1-0|0-1|1\/2-1\/2|\*)|\d+\.(?:\.\.)?|([^\s(){};$]+)/g;

// Et feiltrekk av motstanderen er merket med ? i PGN-fila. Noen programmer skriver tegnet som $2 (?) eller $4 (??).
const FEILTEGN = new Set(['2', '4']);

// Lichess legger piler, felt og klokke i kommentarene, som [%cal Gg1f3] og [%csl Rf7].
const rens = (t) => t.replace(/\[%[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();

// Deler en kommentar i forklaring, åpningsnavn og hjelp: «Navn: … Prinsipp: … Trussel: … Idé: … Plan: …».
// Hver del er «lapp på brettet | utdyping» og tegningene sine. Eldre deler har bare teksten.
// Rød (R) er trussel, alle andre farger er våre egne ideer.
function lesHjelp(tekst) {
  const [forklaring, ...resten] = tekst.split(/(Navn|Prinsipp|Trussel|Idé|Plan):\s*/);
  const deler = [];
  const tegninger = [];
  let navn, prinsipp;
  for (let i = 0; i < resten.length; i += 2) {
    if (resten[i] === 'Navn') { navn = rens(resten[i + 1]).replace(/\.$/, ''); continue; }
    if (resten[i] === 'Prinsipp') { prinsipp = rens(resten[i + 1]).replace(/\.$/, ''); continue; }
    const [første, ...mer] = rens(resten[i + 1]).split(' | ');
    const del = { navn: resten[i], trussel: resten[i] === 'Trussel', lapp: mer.length ? første : null, tekst: mer.length ? mer.join(' | ') : første, piler: [], felt: [] };
    deler.push(del);
    for (const [, slag, innhold] of resten[i + 1].matchAll(/\[%(cal|csl)\s+([^\]]*)\]/g)) {
      for (const [, farge, fra, til] of innhold.matchAll(/([A-Z])([a-h][1-8])([a-h][1-8])?/g)) tegninger.push({ del, slag, trussel: farge === 'R', fra, til });
    }
  }
  // I eldre kommentarer står alle tegningene til slutt. Da hører de til den første delen med samme farge.
  for (const { del, slag, trussel, fra, til } of tegninger) {
    const eier = del.trussel === trussel ? del : deler.find((d) => !del.lapp && d.trussel === trussel) ?? del;
    if (slag === 'cal' && til) eier.piler.push({ fra, til, trussel });
    else if (slag === 'csl') eier.felt.push({ felt: fra, trussel });
  }
  return { forklaring: rens(forklaring), navn, prinsipp, hjelp: { deler } };
}

export function lesPgn(tekst) {
  const nyRot = () => ({ fen: new Chess().fen(), barn: [], kommentar: '' });
  const rot = nyRot();
  let node = rot;
  let stabel = [];

  for (const m of tekst.matchAll(TEGN)) {
    const [hele, kommentar, start, slutt, merke, resultat, trekk] = m;
    if (kommentar !== undefined) {
      if (node === rot) continue;
      const { forklaring, navn, prinsipp, hjelp } = lesHjelp(kommentar);
      if (prinsipp) node.prinsipp = prinsipp;
      if (navn) node.navn = navn;
      if (forklaring && !node.kommentar.includes(forklaring)) node.kommentar = `${node.kommentar} ${forklaring}`.trim();
      if (hjelp.deler.length) node.hjelp ??= hjelp;
    } else if (start) {
      if (!node.forelder) throw new Error('En variant kan ikke stå før det første trekket');
      stabel.push(node);
      node = node.forelder;
    } else if (slutt) {
      if (!stabel.length) throw new Error('Det er en ) for mye');
      node = stabel.pop();
    } else if (merke) {
      if (FEILTEGN.has(merke) && node !== rot) node.feil = true;
    } else if (resultat) {
      node = rot; // neste parti eller kapittel i samme fil
      stabel = [];
    } else if (hele.startsWith('[')) {
      if (/^\[(FEN|SetUp)\b/i.test(hele)) throw new Error('Kapitler som starter i en egen stilling støttes ikke');
    } else if (trekk) {
      const san = trekk.replace(/^\.+/, '').replace(/[!?]+$/, '').replace(/0/g, (z) => (/^0-0/.test(trekk) ? 'O' : z));
      if (!san) continue;
      const spill = new Chess(node.fen);
      let t;
      try { t = spill.move(san); } catch { throw new Error(`Ugyldig trekk: ${trekk}`); }
      let barn = node.barn.find((b) => b.san === t.san);
      if (!barn) {
        barn = { san: t.san, fra: t.from, til: t.to, tur: t.color, fen: spill.fen(), barn: [], kommentar: '', forelder: node };
        node.barn.push(barn);
      }
      if (/[^!]\?$/.test(trekk)) barn.feil = true;
      node = barn;
    }
  }
  return rot;
}

// Stillingen uten trekktellere og en passant, slik verktoy/lag_feiltrekk.py skriver den.
export const feilnøkkel = (fen) => fen.split(' ').slice(0, 3).join(' ');

// Alle linjer fra start til slutt, som lister av trekk.
export function linjer(rot) {
  const ut = [];
  const gå = (node, sti) => {
    if (!node.barn.length) { if (sti.length) ut.push(sti); return; }
    for (const b of node.barn) gå(b, [...sti, b]);
  };
  gå(rot, []);
  return ut;
}
