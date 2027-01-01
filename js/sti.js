// Læremodus: en sti av fliser for hver åpning. Annenhver flis lærer bort to nye linjer, og annenhver er en test
// av alle linjene så langt. En flis åpner den neste. Testen blir gull når du klarer den uten feil.
// Øvinga i flisene er den samme som i treningsmodus, og ligger i js/app.js.
const PER_FLIS = 2;
const LAGER = 'sjakk-sti-v1'; // { <åpning>: { lært: [linjer i rekkefølgen du lærte dem], test: { <siste linje i testen>: 1 bestått, 2 gull } } }

let lagret = {};
try { lagret = JSON.parse(localStorage.getItem(LAGER)) || {}; } catch { /* tomt eller sperret lager */ }
const lagre = () => { try { localStorage.setItem(LAGER, JSON.stringify(lagret)); } catch { /* sperret lager */ } };

const tekst = (linje) => linje.map((t) => t.san).join(' ');

// Hvor mange trekk linja har felles med en av de andre, fra start.
const felles = (linje, andre) => Math.max(0, ...andre.map((a) => { const n = linje.findIndex((t, i) => t.san !== a[i]?.san); return n < 0 ? linje.length : n; }));

// De du har lært, står i rekkefølgen du lærte dem. Kommer det nye linjer i repertoaret, havner de bakerst, så
// flisene du har gjort, ikke flytter seg. Ellers følger vi repertoaret, med de vanlige feilene til slutt.
function rekkefølge(rep) {
  const lært = lagret[rep.id]?.lært ?? [];
  const plass = (l) => { const n = lært.indexOf(tekst(l)); return n < 0 ? lært.length + l.some((t) => t.feil) : n; };
  return [...rep.linjer].sort((a, b) => plass(a) - plass(b));
}

// Trekket av motstanderen som skiller linja fra dem du har lært før.
function kjennetegn(linje, før) {
  const t = før.length && linje[felles(linje, før)];
  return t ? `${t.forelder.fen.split(' ')[5]}${t.tur === 'w' ? '.' : '...'} ${t.san}` : 'Hovedlinja';
}

export function fliser(rep) {
  const { lært = [], test = {} } = lagret[rep.id] ?? {};
  const alle = rekkefølge(rep);
  const ut = [];
  for (let n = 0; n < alle.length; n += PER_FLIS) {
    const nye = alle.slice(n, n + PER_FLIS);
    const hittil = alle.slice(0, n + PER_FLIS);
    ut.push({ slag: 'lær', linjer: nye, navn: nye.map((l, i) => kjennetegn(l, alle.slice(0, n + i))), gjort: nye.every((l) => lært.includes(tekst(l))) });
    const nivå = test[tekst(hittil.at(-1))] ?? 0;
    ut.push({ slag: 'test', linjer: hittil, siste: hittil.length === alle.length, gjort: nivå > 0, gull: nivå > 1 });
  }
  // Har du gjort en flis lenger framme, er alt før den åpent også.
  const lengst = ut.findLastIndex((f) => f.gjort);
  ut.forEach((f, i) => { f.nr = i + 1; f.åpen = i <= lengst + 1; });
  return ut;
}

// Linjene i flisa, klare til å øves på. Det en linje har felles med dem før, spilles av, så hvert trekk kommer én gang.
export function flislinjer(linjer) {
  return linjer.map((linje, n) => {
    const ny = [...linje];
    ny.rep = linje.rep;
    const { side } = linje.rep;
    const fra = felles(linje, linjer.slice(0, n));
    const vårt = linje.findIndex((t, i) => i >= fra && t.tur === side);
    ny.fra = Math.max((vårt < 0 ? linje.length - 1 : vårt) - 1, 0);
    return ny;
  });
}

export function lagreFlis(rep, flis, feil) {
  const min = lagret[rep.id] ??= { lært: [], test: {} };
  if (flis.slag === 'lær') min.lært.push(...flis.linjer.map(tekst).filter((l) => !min.lært.includes(l)));
  else {
    const siste = tekst(flis.linjer.at(-1));
    min.test[siste] = Math.max(min.test[siste] ?? 0, feil ? 1 : 2); // gull blir stående
  }
  lagre();
}

const ikon = (navn) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'ikon');
  svg.setAttribute('aria-hidden', 'true');
  const bruk = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  bruk.setAttribute('href', `ikoner.svg?v=20270101-161536#${navn}`);
  svg.append(bruk);
  return svg;
};

export function tegnFliser(liste, rep) {
  const alle = fliser(rep);
  const neste = alle.find((f) => f.åpen && !f.gjort);
  liste.replaceChildren(...alle.map((f) => {
    const li = document.createElement('li');
    const el = document.createElement(f.åpen ? 'a' : 'span');
    el.className = ['flis', f.gull ? 'gull' : f === neste ? 'nå' : f.gjort ? 'gjort' : 'låst'].join(' ');
    if (f.åpen) el.href = `#${rep.id}/laer/${f.nr}`;
    const navn = document.createElement('b');
    navn.textContent = f.slag === 'lær' ? 'Lær' : 'Test';
    const hva = document.createElement('small');
    hva.textContent = f.slag === 'lær' ? f.navn.join(' og ') : `${f.siste && f.linjer.length > 1 ? 'Alle ' : ''}${f.linjer.length} ${f.linjer.length === 1 ? 'linje' : 'linjer'}${f.gull ? ', uten feil' : ''}`;
    const merke = f.gull ? 'pokal' : f.gjort ? 'fullfor' : f.åpen ? '' : 'las';
    el.append(navn, ...(merke ? [ikon(merke)] : []), hva);
    el.setAttribute('aria-label', `${navn.textContent}: ${hva.textContent}${f.gull ? ', gull' : f.gjort ? ', gjort' : f.åpen ? '' : ', låst'}`);
    if (!f.åpen) { el.setAttribute('role', 'link'); el.setAttribute('aria-disabled', 'true'); }
    li.append(el);
    return li;
  }));
}
