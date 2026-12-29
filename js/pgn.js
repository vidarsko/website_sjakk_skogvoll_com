// Leser PGN med varianter og kommentarer til et tre av stillinger.
// (chess.js leser PGN, men kaster variantene, og det er dem vi trenger.)
import { Chess } from '../vendor/chess.js';

// Samme stilling skal kjennes igjen uansett trekkrekkefølge: dropp trekktellerne i FEN.
export const nøkkel = (fen) => fen.split(' ').slice(0, 4).join(' ');

const TEGN = /\{([^}]*)\}|;[^\n]*|(\()|(\))|\$\d+|\[[^\]]*\]|(1-0|0-1|1\/2-1\/2|\*)|\d+\.(?:\.\.)?|([^\s(){};$]+)/g;

// Lichess legger piler og klokke i kommentarene, som [%cal Gg1f3]. De skal ikke vises.
const rens = (t) => t.replace(/\[%[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();

export function lesPgn(tekst) {
  const nyRot = () => ({ fen: new Chess().fen(), barn: [], kommentar: '' });
  const rot = nyRot();
  let node = rot;
  let stabel = [];

  for (const m of tekst.matchAll(TEGN)) {
    const [hele, kommentar, start, slutt, resultat, trekk] = m;
    if (kommentar !== undefined) {
      const ren = rens(kommentar);
      if (ren && node !== rot && !node.kommentar.includes(ren)) node.kommentar = `${node.kommentar} ${ren}`.trim();
    } else if (start) {
      if (!node.forelder) throw new Error('En variant kan ikke stå før det første trekket');
      stabel.push(node);
      node = node.forelder;
    } else if (slutt) {
      if (!stabel.length) throw new Error('Det er en ) for mye');
      node = stabel.pop();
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
      node = barn;
    }
  }
  return rot;
}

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
