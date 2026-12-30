// Åpningsfeil: hvor vi gikk ut av repertoaret i våre egne partier. verktoy/finn_apningsfeil.py finner dem hver
// uke. Figurene under prinsippene er inngangen, og bak hver av dem ligger partiene til den spilleren. Selve
// gjennomgangen er treningsmodus i app.js, med ett parti for hver linje.
import { $ } from './brett.js?v=20261230-145536';
import { kjent, merke } from './valg.js?v=20261230-145536';

const FIL = 'data/apningsfeil.json';
const RÅ = `https://raw.githubusercontent.com/vidarsko/website_sjakk_skogvoll_com/main/${FIL}`;
const FÅ = 10; // færre trekk enn dette sier ikke noe, og da er figuren nøytral
const GRENSER = [40, 50, 60, 70, 80, 90, 98]; // prosent riktige for å komme opp på nivå 2 til 8
const TIDSKONTROLL = { bullet: 'bullet', blitz: 'blitz', rapid: 'rapid', daily: 'korrespondanse' };

let data = null;
let spillere = [];

const el = (navn, tekst, klasse) => {
  const e = document.createElement(navn);
  if (tekst !== undefined) e.textContent = tekst;
  if (klasse) e.className = klasse;
  return e;
};
const json = async (url, valg) => { const s = await fetch(url, valg); if (!s.ok) throw new Error(url); return s.json(); };
const dato = (t, form = { day: 'numeric', month: 'long' }) => new Date(t).toLocaleDateString('nb-NO', { timeZone: 'Europe/Oslo', ...form });
const klokka = (t) => new Date(t).toLocaleTimeString('nb-NO', { timeZone: 'Europe/Oslo', hour: '2-digit', minute: '2-digit' });
const adressen = (s) => s.navn.toLowerCase();

// Feilene du har rettet, ligger i nettleseren din, som framgangen. De teller bare for deg, ikke for figuren.
const LAGER = 'sjakk-rettet-v1';
let rettede = {};
const lesRettede = () => { try { rettede = { ...rettede, ...JSON.parse(localStorage.getItem(LAGER)) }; } catch { /* tomt eller sperret lager */ } };
lesRettede();
const feilId = ({ parti }) => `${parti.spiller.navn}/${parti.tid}/${parti.linje}`;
export const erRettet = (linje) => feilId(linje) in rettede;
export function lagreRettet(linje) {
  lesRettede(); // en annen fane kan ha rettet noe imens
  rettede[feilId(linje)] = Date.now();
  try { localStorage.setItem(LAGER, JSON.stringify(rettede)); } catch { /* sperret lager */ }
}

// Den ukentlige jobben kan ikke starte en ny utlegging av sida, så på nett leses fila rett fra repoet.
export async function hentÅpningsfeil() {
  const ny = { cache: 'no-cache' };
  try {
    const feil = () => (location.hostname === 'sjakk.skogvoll.com' ? json(RÅ, ny).catch(() => json(FIL, ny)) : json(FIL, ny));
    [data, spillere] = await Promise.all([feil(), json('spillere.json', ny)]);
  } catch { data = null; } // uten fila vises bare ikke delen
}

// Feilene til en spiller som linjer å øve på, det nyeste partiet først. Har repertoaret endret seg siden jobben
// gikk, slik at stillingen eller trekket er borte, tas partiet ikke med.
function linjene(periode, spiller, repertoarer) {
  const ut = [];
  for (const f of periode?.spillere[spiller.navn]?.feil ?? []) {
    const rep = repertoarer.find((x) => x.fil === f.fil && !x.feil);
    const linje = [];
    let node = rep?.rot;
    for (const san of `${f.linje} ${f.riktig}`.trim().split(' ')) { node = node?.barn.find((b) => b.san === san); linje.push(node); }
    if (!node) continue;
    ut.push(Object.assign(linje, { rep, fra: Math.max(linje.length - 2, 0), parti: { ...f, spiller } }));
  }
  return ut;
}

// #feil/vidar er partiene siden forrige samling, og #feil/vidar/forrige er de fra før den.
export function finnFeil(navn, periode, repertoarer) {
  const spiller = data && spillere.find((s) => adressen(s) === navn && data.spillere[s.navn]);
  if (!spiller) return null;
  const linjer = linjene(periode === 'forrige' ? data.forrige : data, spiller, repertoarer);
  if (!linjer.length) return null;
  const eier = /[sxz]$/i.test(spiller.navn) ? "'" : 's';
  return { id: 'feil', navn: `${spiller.navn}${eier} åpningsfeil`, linjer, spiller, periode: periode === 'forrige' ? 'forrige' : 'nå' };
}

// ---------- Figurene under prinsippene ----------

function figur(spiller, repertoarer) {
  const r = data.spillere[spiller.navn] ?? { riktige: 0, feil: [] }; // uten bruker på chess.com ennå
  const sum = r.riktige + r.feil.length;
  const prosent = sum ? (100 * r.riktige) / sum : 0;
  const nivå = sum < FÅ ? 0 : 1 + GRENSER.filter((g) => prosent >= g).length;
  const feil = linjene(data, spiller, repertoarer);
  const nå = feil.length;
  const igjen = feil.filter((l) => !erRettet(l)).length;
  const før = linjene(data.forrige, spiller, repertoarer).length;
  const inni = el(nå || før ? 'a' : 'div');
  if (nå || før) inni.href = `#feil/${encodeURIComponent(adressen(spiller))}${nå ? '' : '/forrige'}`;
  if (spiller.figur) {
    const bilde = el('img');
    Object.assign(bilde, { src: `avatarer/${spiller.figur}-${nivå}.png`, alt: '', width: 280, height: 372 });
    inni.append(bilde);
  }
  const strek = el('span', undefined, 'feilbar');
  const fyll = el('i');
  fyll.style.width = `${prosent}%`;
  fyll.style.setProperty('--fargetone', 28 + 117 * Math.max(0, (prosent - 40) / 60));
  strek.append(fyll);
  inni.append(el('b', spiller.navn), strek, el('span', sum ? `${r.riktige} av ${sum} riktige` : 'Ingen partier ennå'));
  if (nå || før) inni.append(el('span', nå ? (igjen ? `Rett opp ${igjen} feil` : 'Alle feil er rettet') : 'Se forrige samling', 'rett'));
  const li = el('li');
  li.append(inni);
  return li;
}

export function tegnÅpningsfeil(repertoarer) {
  const med = data ? spillere.filter((s) => s.apninger) : [];
  $('feildel').hidden = !med.length;
  if (!med.length) return;
  $('feilsiden').textContent = `Åpningstrekk på chess.com siden ${dato(data.fra)}`;
  $('feilspillere').replaceChildren(...med.map((s) => figur(s, repertoarer)));
}

// ---------- Partiene ----------

// Hvem vi møtte, lagres aldri, for repoet er åpent. Nettleseren slår det opp hos chess.com når menyen åpnes.
// Går ikke det, står alt annet der likevel.
const måneder = new Map();
async function slåOpp({ spiller, tid }) {
  if (!spiller.bruker || !tid) return null;
  const d = new Date(tid * 1000);
  const url = `https://api.chess.com/pub/player/${spiller.bruker.toLowerCase()}/games/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  if (!måneder.has(url)) måneder.set(url, json(url).then((s) => s.games).catch(() => { måneder.delete(url); return []; }));
  const treff = (await måneder.get(url)).find((p) => p.end_time === tid);
  if (!treff) return null;
  const mot = treff.white.username.toLowerCase() === spiller.bruker.toLowerCase() ? treff.black : treff.white;
  return { navn: mot.username, rating: mot.rating, url: /^https:\/\/www\.chess\.com\//.test(treff.url) ? treff.url : null };
}

const nummer = (linje) => { const [, tur, , , , nr] = linje.at(-1).forelder.fen.split(' '); return `${nr}${tur === 'w' ? '. ' : '...'}`; };
const åpningen = (linje) => linje.findLast((t) => t.navn)?.navn ?? (linje.length > 1 ? `Mot 1. ${linje[0].san}` : 'Første trekk');

// Gikk vi ut før linja var gitt, har partiet ikke noe merke.
function merket(linje, størrelse) {
  const valg = kjent(linje.rep.side, linje.slice(0, -1));
  return valg ? [merke(valg, størrelse)] : [];
}

export function tegnParti(linje) {
  const { parti } = linje;
  const t = parti.tid * 1000;
  $('partimot').textContent = '';
  $('partinår').textContent = `${dato(t, { weekday: 'long', day: 'numeric', month: 'long' })} kl. ${klokka(t)}`;
  $('partiom').textContent = `${linje.rep.side === 'w' ? 'Hvit' : 'Svart'}, ${TIDSKONTROLL[parti.kontroll] ?? parti.kontroll}, ${parti.resultat}`;
  $('partispilt').replaceChildren(...merket(linje, 36), `${parti.spiller.navn} spilte ${nummer(linje)}${parti.spilt}`);
  $('partilenke').hidden = true;
  slåOpp(parti).then((mot) => {
    if (!mot || $('feilmeny').querySelector('[aria-current]')?.dataset.tid !== String(parti.tid)) return;
    $('partimot').textContent = `Mot ${mot.navn} (${mot.rating})`;
    $('partilenke').hidden = !mot.url;
    if (mot.url) $('partilenke').href = mot.url;
  });
}

// Menyen med alle partiene, også de du har rettet.
export function tegnFeilmeny(rep, valgt, velg) {
  $('feilperiode').hidden = !data.forrige?.spillere[rep.spiller.navn]?.feil.length;
  for (const a of $('feilperiode').children) {
    a.href = `#feil/${encodeURIComponent(adressen(rep.spiller))}${a.dataset.periode === 'nå' ? '' : '/forrige'}`;
    if (a.dataset.periode === rep.periode) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  const rull = $('feilmeny').scrollTop;
  $('feilmeny').replaceChildren(...rep.linjer.map((linje) => {
    const { parti } = linje;
    const k = el('button');
    const mot = el('span', åpningen(linje));
    k.dataset.tid = parti.tid;
    k.append(...(merket(linje, 24).length ? merket(linje, 24) : [el('i', '', 'merke')]), el('b', nummer(linje) + parti.spilt), mot, erRettet(linje) ? el('small', 'Rettet', 'rettet') : el('small', dato(parti.tid * 1000, { day: 'numeric', month: 'short' })));
    if (linje === valgt) k.setAttribute('aria-current', 'true');
    k.onclick = () => velg(linje);
    slåOpp(parti).then((m) => { if (m) mot.textContent = `mot ${m.navn}`; });
    const li = el('li');
    li.append(k);
    return li;
  }));
  $('feilmeny').scrollTop = rull;
  const nå = $('feilmeny').querySelector('[aria-current]');
  if (nå) { // bare lista ruller, aldri sida
    const topp = nå.offsetTop - $('feilmeny').offsetTop;
    if (topp < rull) $('feilmeny').scrollTop = topp;
    else if (topp + nå.offsetHeight > rull + $('feilmeny').clientHeight) $('feilmeny').scrollTop = topp + nå.offsetHeight - $('feilmeny').clientHeight;
  }
}
