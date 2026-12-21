// Page "Producten" (US-02.5): all products from the mockdata, with a filter per job.
import { buildMaterials } from './planner-logic.js';
import { productPhoto } from './product-photo.js';

const JOBS = [
  ['Schilderen', 'muur-schilderen'],
  ['Laminaat', 'laminaat-leggen'],
  ['Tegelen', 'badkamer-betegelen'],
  ['Wandrek', 'rek-ophangen'],
];

export async function initProductenPage({ document, data }) {
  const main = document.getElementById('inhoud');
  const root = main.querySelector('.producten-content');
  const planLink = main.querySelector('.producten-plan');

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  function productCard(product) {
    const card = el(
      'li',
      { className: 'product-card' },
      productPhoto(document, product.id),
      el('h2', {}, product.name),
      el('p', { className: 'product-price' }, `€ ${product.price.toFixed(2).replace('.', ',')}`),
      el('p', {}, product.stock > 0 ? `${product.stock} op voorraad` : 'Niet op voorraad'),
      el('p', {}, `Gang ${product.aisle}, rek ${product.shelf}`)
    );
    card.dataset.product = product.id;
    card.id = product.id;
    return card;
  }

  const cards = data.products.map(productCard);
  const status = el('p', { className: 'product-status' });
  status.setAttribute('role', 'status');

  function show(projectId, active) {
    // The material of a job does not depend on the size, so any size gives the right ids.
    const ids = projectId && new Set(buildMaterials(projectId, 100, 100, data).lines.map((line) => line.id));
    cards.forEach((card) => { card.hidden = Boolean(ids) && !ids.has(card.dataset.product); });
    buttons.forEach((button) => button.setAttribute('aria-pressed', String(button === active)));
    planLink.setAttribute('href', projectId ? `klusplanner.html?project=${projectId}` : 'klusplanner.html');
    const count = cards.filter((card) => !card.hidden).length;
    status.textContent = `${count} ${count === 1 ? 'product' : 'producten'}`;
  }

  const buttons = [['Alles', null], ...JOBS].map(([label, projectId]) => {
    const button = el('button', { type: 'button' }, label);
    if (projectId) button.dataset.project = projectId;
    button.addEventListener('click', () => show(projectId, button));
    return button;
  });

  const filters = el('div', { className: 'product-filters' }, ...buttons);
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Filter per klus');
  root.replaceChildren(filters, status, el('ul', { className: 'product-grid' }, ...cards));
  show(null, buttons[0]);

  // A result of the search bar links to one product: producten.html#p03.
  const wanted = cards.find((card) => card.id === document.location.hash.slice(1));
  if (!wanted) return;
  wanted.classList.add('is-found');
  wanted.tabIndex = -1;
  wanted.scrollIntoView?.({ block: 'center' });
  wanted.focus({ preventScroll: true });
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="producten"]')) {
  fetch('data/mockdata.json')
    .then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    })
    .then((data) => initProductenPage({ document, data }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'De producten kunnen nu niet laden. Probeer het later opnieuw.' })
      );
    });
}
