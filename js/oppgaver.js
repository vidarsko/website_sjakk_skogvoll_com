// Taktikkoppgavene, og hvilke du skal ha. Brukes av forsida og av taktikksida.
import { Chess } from '../vendor/chess.js';
import * as framgang from './framgang.js?v=20261229-162352';
import { norsk } from './brett.js?v=20261229-162352';

const PER_ØKT = 10;
export const kortId = (o) => `taktikk|${o.id}`;
const prøvd = (o) => framgang.sett(kortId(o));
const klar = (o) => prøvd(o) && framgang.skalØves(kortId(o));

// Temaene fra taktikk/temaer.json, så blandet og til slutt oppgavene fra våre egne partier.
export async function hentValg() {
  const hent = async (fil) => {
    const svar = await fetch(`taktikk/${fil}`, { cache: 'no-cache' });
    if (!svar.ok) throw new Error(`Fant ikke ${fil}`);
    return svar.json();
  };
  // Uten egne partier skal resten virke som før.
  const [temaer, oppgaver, egne] = await Promise.all([hent('temaer.json'), hent('oppgaver.json'), hent('egne.json').catch(() => ({ oppgaver: [] }))]);
  const navn = Object.fromEntries(temaer.map((t) => [t.id, t.navn]));
  for (const o of oppgaver) o.temanavn = navn[o.tema];
  const valg = temaer.map((t) => ({ ...t, oppgaver: oppgaver.filter((o) => o.tema === t.id && !o.blandet), repetisjon: [] }));
  // Blandet har egne nye oppgaver, men tar også med dem du har bommet på under temaene.
  valg.push({ id: 'blandet', navn: 'Blandet', oppdrag: 'Finn det beste trekket.', oppgaver: oppgaver.filter((o) => o.blandet), repetisjon: oppgaver.filter((o) => !o.blandet) });
  if (egne.oppgaver.length) {
    for (const o of egne.oppgaver) o.temanavn = navn[o.tema] ?? (o.tema === 'matt' ? 'Matt' : '');
    valg.push({ id: 'partier', navn: 'Våre partier', oppgaver: egne.oppgaver, repetisjon: [] });
  }
  return valg;
}

export const status = (v) => ({
  prøvd: v.oppgaver.filter(prøvd).length,
  antall: v.oppgaver.length,
  klare: [...v.oppgaver, ...v.repetisjon].filter(klar).length,
});

function stokk(liste) {
  for (let i = liste.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

// Først de som skal repeteres, så nye.
export function velgOppgaver(v) {
  const kø = [...v.oppgaver, ...v.repetisjon].filter(klar).slice(0, PER_ØKT);
  kø.push(...v.oppgaver.filter((o) => !prøvd(o)).slice(0, PER_ØKT - kø.length));
  // Alt er prøvd og ingenting venter: øv likevel, på tilfeldige oppgaver.
  if (!kø.length) kø.push(...stokk([...v.oppgaver]).slice(0, PER_ØKT));
  if (v.id === 'blandet') return stokk(kø);
  // Oppgavene fra partiene har ingen vanskelighetsgrad. De kommer nyeste først.
  return v.id === 'partier' ? kø : kø.sort((a, b) => a.rating - b.rating);
}

// ---------- Det vi skriver om en oppgave ----------

export const dato = (o) => new Date(`${o.dato}T12:00`).toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' });

// Stillingen du skulle løse, altså etter motstanderens feil.
function etterFeilen(o) {
  const spill = new Chess(o.fen);
  const uci = o.trekk.split(' ')[0];
  spill.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  return spill.fen();
}

export function omOppgaven(o) {
  const deler = o.temanavn ? [`${o.temanavn}.`] : [];
  if (!o.spiller) deler.push(`Vanskelighetsgrad ${o.rating}.`);
  else {
    // Partiet og løsningen skilles på det første trekket, ikke på det siste du spilte.
    const uci = o.trekk.split(' ')[1];
    const best = norsk(new Chess(etterFeilen(o)).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san);
    deler.push(o.funnet ? `${o.spiller} fant ${best} i partiet.` : `I partiet spilte ${o.spiller} ${norsk(o.spilt)} i stedet for ${best}.`);
  }
  return deler.join(' ');
}

export function lichessLenke(o) {
  const lenke = document.createElement('a');
  lenke.href = o.spiller ? `https://lichess.org/analysis/${etterFeilen(o).replaceAll(' ', '_')}` : `https://lichess.org/training/${o.id}`;
  lenke.target = '_blank';
  lenke.rel = 'noopener';
  lenke.textContent = o.spiller ? 'Se stillingen på Lichess' : 'Se oppgaven på Lichess';
  return lenke;
}
