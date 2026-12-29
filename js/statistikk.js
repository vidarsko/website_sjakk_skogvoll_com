// Besøkstall med GoatCounter: ingen informasjonskapsler og ingen lagrede IP-adresser.
// Sidevisninger telles av seg selv. Hendelser sendes med tellHendelse('ov/italiensk').
// GoatCounter teller ikke besøk fra localhost.
(() => {
  const kø = [];
  const send = (sti) => window.goatcounter.count({ path: sti, title: sti, event: true });
  // Blokkeres skriptet av en annonseblokkerer, blir hendelsene liggende i køen, og sida virker som før.
  window.tellHendelse = (sti) => { if (window.goatcounter?.count) send(sti); else kø.push(sti); };
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = 'https://sjakk-skogvoll.goatcounter.com/count';
  s.onload = () => { while (window.goatcounter?.count && kø.length) send(kø.shift()); };
  document.head.append(s);
})();
