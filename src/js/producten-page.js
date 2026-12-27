// Page "Producten" (US-02.5): all products from the mockdata, with a filter per job.
import { buildMaterials } from './planner-logic.js';
import { productPhoto } from './product-photo.js';
import { looseAmount, setLoose } from './loose-products.js';
import { openDialog } from './dialog.js';
import { showPage } from './show-page.js';

const JOBS = [
  ['Schilderen', 'muur-schilderen'],
  ['Laminaat', 'laminaat-leggen'],
  ['Tegelen', 'badkamer-betegelen'],
  ['Wandrek', 'rek-ophangen'],
];

// One set of page listeners per document, also when the page is started again.
const listeners = new WeakMap();

export async function initProductenPage({ document, data, storage = { getItem: () => null } }) {
  const main = document.getElementById('inhoud');
  const root = main.querySelector('.producten-content');
  const planLink = main.querySelector('.producten-plan');

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  const link = (href, className, text) => {
    const a = el('a', { className }, text);
    a.setAttribute('href', href);
    return a;
  };
  const announce = el('p', { className: 'product-announce visually-hidden' });
  announce.setAttribute('role', 'status');
  const jobsOf = (id) => JOBS.filter(([, projectId]) => buildMaterials(projectId, 100, 100, data).lines.some((line) => line.id === id));

  // "Op mijn lijst" with the amount under it, on the card and in the detail view. They follow every change of the cart.
  const buys = new Set();
  function buyBlock(product, className = 'btn-secondary btn-solid') {
    const add = el('button', { type: 'button', className: `product-add ${className}`, disabled: product.stock <= 0 }, 'Op mijn lijst');
    add.setAttribute('aria-label', `Op mijn lijst: ${product.name}`);
    add.dataset.repeat = '';
    add.addEventListener('click', () => {
      const n = setLoose(storage, product.id, looseAmount(storage, product.id) + 1);
      announce.textContent = n ? `${product.name}: ${n} op je lijst` : 'Je lijst kan op dit toestel niet bewaard worden.';
      document.dispatchEvent(new document.defaultView.CustomEvent('hubo-cart-changed'));
    });
    const amount = el('span');
    const note = el('p', { className: 'product-in-cart' }, amount, ' ', link('winkelmandje.html', '', 'Bekijk lijst'));
    const show = () => {
      const n = looseAmount(storage, product.id);
      note.hidden = n === 0;
      amount.textContent = `${n} op je lijst.`;
    };
    buys.add(show);
    show();
    return { nodes: [add, note], forget: () => buys.delete(show) };
  }

  const price = (product) => el('p', { className: 'product-price' }, `€ ${product.price.toFixed(2).replace('.', ',')}`);
  const stock = (product) => el('p', {}, product.stock > 0 ? `${product.stock} op voorraad` : 'Niet op voorraad');
  const place = (product) => el('p', {}, `Gang ${product.aisle}, rek ${product.shelf}`);

  function openDetail(product, opener) {
    const title = el('h2', { id: 'product-detail-title', tabIndex: -1 }, product.name);
    const buy = buyBlock(product, 'btn-primary');
    buy.nodes[1].setAttribute('role', 'status'); // the status line of the page is silent behind the window
    const jobs = jobsOf(product.id);
    const dialog = el('dialog', { className: 'product-detail' },
      productPhoto(document, product.id),
      el('div', { className: 'product-detail-text' },
        title, price(product), stock(product), place(product),
        ...(jobs.length ? [
          el('h3', {}, 'Voor deze klussen'),
          el('ul', { className: 'product-jobs' }, ...jobs.map(([label, projectId]) => el('li', {}, link(`klusplanner.html?project=${projectId}`, '', label)))),
        ] : []),
        ...buy.nodes));
    dialog.setAttribute('aria-labelledby', title.id);
    openDialog({ document, dialog, focus: title, onClose: () => { buy.forget(); opener.focus({ preventScroll: true }); } });
  }

  function productCard(product) {
    // The name is the button; its ::after covers the card, so the photo opens the detail view too.
    const open = el('button', { type: 'button', className: 'product-open' }, product.name);
    open.setAttribute('aria-haspopup', 'dialog');
    open.addEventListener('click', () => openDetail(product, open));
    const card = el(
      'li',
      { className: 'product-card' },
      productPhoto(document, product.id),
      el('h2', {}, open),
      price(product),
      stock(product),
      place(product),
      ...buyBlock(product).nodes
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
  root.replaceChildren(filters, status, announce, el('ul', { className: 'product-grid' }, ...cards));
  show(null, buttons[0]);

  listeners.get(document)?.abort();
  const listener = new document.defaultView.AbortController();
  listeners.set(document, listener);
  const options = { signal: listener.signal };
  const refresh = () => buys.forEach((update) => update());
  document.addEventListener('hubo-cart-changed', refresh, options);
  document.defaultView.addEventListener('storage', refresh, options);
  // Runs after the profile menu's own handler on the button, so the new profile is already stored.
  document.addEventListener('click', (event) => { if (event.target.closest?.('button[data-profile]')) refresh(); }, options);

  // A result of the search bar links to one product: producten.html#p03.
  const showWanted = () => {
    const wanted = cards.find((card) => card.id === document.location.hash.slice(1));
    if (!wanted) return;
    if (wanted.hidden) show(null, buttons[0]); // the filter hid it
    cards.forEach((card) => card.classList.toggle('is-found', card === wanted));
    wanted.tabIndex = -1;
    wanted.scrollIntoView?.({ block: 'center' });
    wanted.focus({ preventScroll: true });
  };
  showWanted();
  // Searching from the header while you are already on this page only changes the hash.
  document.defaultView.addEventListener('hashchange', showWanted, options);
  // The same product again: the address stays the same, so there is no hashchange.
  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a');
    if (!link || link.href !== document.location.href || !cards.some((card) => `#${card.id}` === link.hash)) return;
    event.preventDefault();
    showWanted();
  }, options);
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="producten"]')) {
  let storage = { getItem: () => null };
  try { storage = window.localStorage; } catch { /* storage blocked: the cart stays empty */ }
  fetch('data/mockdata.json')
    .then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    })
    .then((data) => initProductenPage({ document, data, storage }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'De producten kunnen nu niet laden. Probeer het later opnieuw.' })
      );
    })
    .finally(() => showPage(document));
}
