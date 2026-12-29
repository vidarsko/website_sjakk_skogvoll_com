// Framgangen ligger i nettleseren til den som øver. Framgangen sendes ikke noe sted.
// Hver stilling der du skal trekke, er et kort. Riktig svar flytter det til neste nivå
// og lengre pause, feil svar flytter det tilbake til start.
const DAGER = [0, 1, 3, 7, 16, 35, 90];
const LAGER = 'sjakk-framgang-v1';

let kort = {};
try { kort = JSON.parse(localStorage.getItem(LAGER)) || {}; } catch { /* tomt eller sperret lager */ }

const lagre = () => { try { localStorage.setItem(LAGER, JSON.stringify(kort)); } catch { /* sperret lager */ } };

// Dagen skifter kl. 04, så en kveldsøkt etter midnatt teller som samme dag.
const dag = (tid = Date.now()) => { const d = new Date(tid - 4 * 60 * 60 * 1000); d.setHours(0, 0, 0, 0); return d.getTime(); };

export const sett = (id) => id in kort;
export const skalØves = (id) => !kort[id] || kort[id].neste <= dag();
export const nivå = (id) => kort[id]?.nivå ?? 0;

export function svar(id, riktig) {
  // Et kort som ikke er klart ennå, rykker ikke opp av å bli øvd på ekstra.
  if (riktig && !skalØves(id)) return;
  const n = riktig ? Math.min(nivå(id) + 1, DAGER.length - 1) : 0;
  const neste = new Date(dag());
  neste.setDate(neste.getDate() + DAGER[n]);
  kort[id] = { nivå: n, neste: neste.getTime() };
  lagre();
}

// En taktikkoppgave du løser på første forsøk, kommer ikke igjen før etter den lengste pausen.
// Har du bommet på den før, går den ett nivå opp som andre kort.
export function løst(id) {
  if (sett(id)) return svar(id, true);
  const neste = new Date(dag());
  neste.setDate(neste.getDate() + DAGER.at(-1));
  kort[id] = { nivå: DAGER.length - 1, neste: neste.getTime() };
  lagre();
}
