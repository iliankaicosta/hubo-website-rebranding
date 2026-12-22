// What a kind of local help does (round 3, A4): a trade in a place, without an invented business name.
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
  const partner = partners.find((p) => p.id === id);
  if (!partner) {
    main.replaceChildren(el('h1', {}, 'Deze hulp is niet gevonden'), el('p', {}, back));
    return;
  }
  const kind = data.professionals.find((p) => p.trade === partner.trade);
  const title = `${partner.trade} in ${partner.city}`;
  document.title = `${title} | HUBO`;
  main.replaceChildren(
    el('h1', {}, title),
    ...(kind ? [el('p', {}, kind.specialty)] : []),
    el('p', { className: 'klusser-note' }, 'Dit is een voorbeeld: je kunt hier niets bestellen of boeken.'),
    ...list('Waarmee je hulp krijgt', kind?.skills),
    ...list('Je kunt er terecht voor', partner.offers),
    ...list('Materieel', partner.tools),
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
