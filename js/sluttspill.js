// Egen avhuking for sluttspill, med samme grå og grønne hake som i AI Skill Trees.
const LAGER = 'sjakk-sluttspill-mestret-v1:';
const HAKE = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><path d="M6 10.3l2.7 2.7 5.4-5.8"/></svg>';
const oppdater = new Map();
let tegnArtikkel = () => {};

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

for (const gruppe of document.querySelectorAll('#sluttspill-liste details')) {
  const lenker = [...gruppe.querySelectorAll('.sluttspill-guider a')];
  const overskrift = gruppe.querySelector('summary');
  const navn = overskrift.getAttribute('aria-label');
  const bar = document.createElement('progress');
  bar.className = 'sluttspill-mestring';
  bar.max = lenker.length;
  bar.setAttribute('aria-label', navn);
  overskrift.querySelector('h2').append(bar);

  const knapper = [];
  function tegnBar() {
    bar.value = knapper.filter((knapp) => knapp.getAttribute('aria-pressed') === 'true').length;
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
