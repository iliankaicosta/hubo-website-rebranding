// Example "website" of a local business (feedback 21 dec). Every business here is fictitious.
export async function initKlusserPage({ document, data, partners = [], search = '' }) {
  const main = document.getElementById('inhoud');
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  };
  const back = el('a', { textContent: 'Terug naar Winkels en advies' });
  back.setAttribute('href', 'winkel.html');
  const list = (title, items = []) => (items.length ? [el('h2', {}, title), el('ul', {}, ...items.map((item) => el('li', {}, item)))] : []);

  const id = new URLSearchParams(search).get('id');
  const business = [...data.professionals, ...partners].find((b) => b.id === id);
  if (!business) {
    main.replaceChildren(el('h1', {}, 'Deze zaak is niet gevonden'), el('p', {}, back));
    return;
  }
  document.title = `${business.name} | voorbeeld`;
  main.replaceChildren(
    el('h1', {}, business.name),
    el('p', {}, `${business.specialty ?? business.trade} in ${business.city}`),
    el('p', { className: 'klusser-note' }, 'Voorbeeldwebsite voor de demo: deze zaak is verzonnen. Je kunt hier niets bestellen of boeken.'),
    ...list('Waarmee we helpen', business.skills),
    ...list('Bij ons kun je terecht voor', business.offers),
    ...list('Materieel', business.tools),
    el('p', {}, back)
  );
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="klusser"]')) {
  const load = (url) => fetch(url).then((response) => {
    if (!response.ok) throw new Error(response.status);
    return response.json();
  });
  Promise.all([load('data/mockdata.json'), load('data/partners.json').catch(() => [])])
    .then(([data, partners]) => initKlusserPage({ document, data, partners, search: window.location.search }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'Deze pagina kan nu niet laden. Probeer het later opnieuw.' })
      );
    });
}
