// Egen avhuking for sluttspill, med samme grå og grønne hake som i AI Skill Trees.
const LAGER = 'sjakk-sluttspill-mestret-v1:';
const HAKE = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><path d="M6 10.3l2.7 2.7 5.4-5.8"/></svg>';
const oppdater = new Map();
let tegnArtikkel = () => {};
const filter = document.getElementById('sluttspill-filter');
const grupper = [...document.querySelectorAll('#sluttspill-liste details')];
const NIVÅ = { lett: 'Lett', middels: 'Middels', vanskelig: 'Vanskelig' };

export function nivåmerke(lenke) {
  const merke = document.createElement('span');
  merke.className = 'sluttspill-nivå';
  merke.textContent = NIVÅ[lenke.dataset.niva] ?? '';
  return merke;
}

// Tegner baren i hver gruppe på nytt. Baren teller bare guidene filteret viser.
const tegnBarer = [];

function filtrer() {
  const nivå = filter.value;
  let antall = 0;
  for (const gruppe of grupper) {
    for (const rad of gruppe.querySelectorAll('.sluttspill-guider li')) {
      rad.hidden = Boolean(nivå) && rad.querySelector('a').dataset.niva !== nivå;
    }
    for (const del of gruppe.querySelectorAll('.sluttspill-guider section')) {
      del.hidden = !del.querySelector('li:not([hidden])');
    }
    const synlig = Boolean(gruppe.querySelector('.sluttspill-guider section:not([hidden])'));
    gruppe.parentElement.hidden = !synlig;
    if (synlig) antall += 1;
    if (nivå && synlig) gruppe.open = true;
  }
  document.getElementById('sluttspill-ingen').hidden = antall > 0;
  for (const tegn of tegnBarer) tegn();
}

let åpneFørFilter = null;
filter.addEventListener('change', () => {
  if (filter.value && !åpneFørFilter) åpneFørFilter = grupper.map((gruppe) => gruppe.open);
  filtrer();
  if (!filter.value && åpneFørFilter) {
    grupper.forEach((gruppe, indeks) => { gruppe.open = åpneFørFilter[indeks]; });
    åpneFørFilter = null;
  }
});

export function visGuideIListe(lenke) {
  if (lenke.parentElement.hidden) {
    filter.value = '';
    filter.dispatchEvent(new Event('change'));
  }
  lenke.closest('details').open = true;
}

// Den samme avhukingen inne i guiden. Den trykker på haken i lista, så de to alltid er like.
export function mestretKnapp(lenke) {
  const iLista = lenke.previousElementSibling;
  const knapp = document.createElement('button');
  knapp.type = 'button';
  knapp.className = 'knapp sluttspill-hake';
  knapp.innerHTML = `${HAKE}Mestret`;
  knapp.onclick = () => iLista.click();
  tegnArtikkel = () => knapp.setAttribute('aria-pressed', iLista.getAttribute('aria-pressed'));
  tegnArtikkel();
  return knapp;
}

for (const gruppe of grupper) {
  const lenker = [...gruppe.querySelectorAll('.sluttspill-guider a')];
  const overskrift = gruppe.querySelector('summary');
  const navn = overskrift.getAttribute('aria-label');
  const bar = document.createElement('progress');
  bar.className = 'sluttspill-mestring';
  bar.setAttribute('aria-label', navn);
  overskrift.querySelector('h2').append(bar);

  const knapper = [];
  tegnBarer.push(tegnBar);
  function tegnBar() {
    const synlige = knapper.filter((knapp) => !knapp.parentElement.hidden);
    bar.max = synlige.length || 1;
    bar.value = synlige.filter((knapp) => knapp.getAttribute('aria-pressed') === 'true').length;
    const status = `${bar.value} av ${bar.max} mestret`;
    bar.setAttribute('aria-valuetext', status);
    overskrift.setAttribute('aria-label', `${navn}. ${status}`);
    tegnArtikkel();
  }

  for (const lenke of lenker) {
    const nøkkel = LAGER + lenke.hash.slice(1);
    const knapp = document.createElement('button');
    knapp.type = 'button';
    knapp.className = 'sluttspill-hake';
    knapp.setAttribute('aria-label', `Mestret: ${lenke.getAttribute('aria-label') ?? lenke.textContent.trim()}`);
    knapp.innerHTML = HAKE;
    knapp.setAttribute('aria-pressed', 'false');
    lenke.before(knapp);
    lenke.after(nivåmerke(lenke));
    knapper.push(knapp);

    function les() {
      try { knapp.setAttribute('aria-pressed', String(localStorage.getItem(nøkkel) === '1')); }
      catch { /* Avhukingen virker i denne økta selv om lagring er sperret. */ }
    }
    les();
    oppdater.set(nøkkel, () => { les(); tegnBar(); });
    knapp.addEventListener('click', () => {
      const på = knapp.getAttribute('aria-pressed') !== 'true';
      knapp.setAttribute('aria-pressed', String(på));
      try {
        if (på) localStorage.setItem(nøkkel, '1');
        else localStorage.removeItem(nøkkel);
      } catch { /* sperret lager */ }
      tegnBar();
    });
  }
  tegnBar();
}

addEventListener('storage', (e) => {
  if (e.key === null) oppdater.forEach((oppdaterKnapp) => oppdaterKnapp());
  else oppdater.get(e.key)?.();
});
