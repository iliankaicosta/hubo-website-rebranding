// The search bar on the home page and in the header: searches the products, the jobs and all stores of the site.
import { normalize, searchStores, openStatus } from './store-locator.js';
import { productPhoto } from './product-photo.js';

const MIN_LETTERS = 2;
const MAX_STORES = 5;
const euro = (amount) => `€ ${amount.toFixed(2).replace('.', ',')}`;

export function searchSite({ data, stores = [] }, query) {
  const text = normalize(query);
  if (text.length < MIN_LETTERS) return { jobs: [], products: [], stores: [] };
  const words = text.split(/\s+/);
  const has = (...fields) => {
    const haystack = normalize(fields.join(' '));
    return words.every((word) => haystack.includes(word));
  };
  const town = text.replace(/^hubo\s+/, ''); // people type "Hubo Wilrijk"
  const starts = (store) => normalize(store.name).startsWith(town);
  return {
    jobs: data.projects.filter((job) => has(job.name, job.description, ...(job.keywords ?? []))),
    products: data.products.filter((product) => has(product.name)),
    stores: searchStores(stores, text).sort((a, b) => starts(b) - starts(a)),
  };
}

export function initSiteSearch({ document, data, stores = [], form = document.querySelector('form.search') }) {
  const input = form.querySelector('input[type="search"]');
  const status = form.querySelector('.search-status');
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  };
  const box = el('div', { className: 'search-results', hidden: true });
  form.append(box);

  const result = (href, photo, name, detail) => {
    const link = el('a', { className: 'search-result' }, ...(photo ? [photo] : []),
      el('span', { className: 'search-result-text' }, el('strong', {}, name), el('span', {}, detail)));
    link.setAttribute('href', href);
    return el('li', {}, link);
  };
  const jobPhoto = (job) => {
    const img = el('img', { className: 'product-photo', alt: '' });
    img.setAttribute('src', job.image.src);
    return img;
  };
  const group = (title, items, more = []) => (items.length ? [el('section', {}, el('h2', {}, title), el('ul', {}, ...items), ...more)] : []);

  function allStores(count, query) {
    const link = el('a', { className: 'search-more' }, `Alle ${count} winkels`);
    link.setAttribute('href', `winkel.html?zoek=${encodeURIComponent(query)}`);
    return link;
  }

  function show() {
    const query = input.value.trim();
    const found = searchSite({ data, stores }, query);
    const count = found.jobs.length + found.products.length + found.stores.length;
    box.replaceChildren(
      ...group('Klussen', found.jobs.map((job) => result(`klusplanner.html?project=${job.id}`, jobPhoto(job), job.name, `Maak je klusplan · ${job.estimatedTime}`))),
      ...group('Producten', found.products.map((p) => result(`producten.html#${p.id}`, productPhoto(document, p.id), p.name, euro(p.price)))),
      ...group('Winkels',
        found.stores.slice(0, MAX_STORES).map((s) => result(`winkel.html?winkel=${s.id}`, null, `HUBO ${s.name}`, `${s.street}, ${s.postalCode} ${s.city} · ${openStatus(s).label}`)),
        found.stores.length > MAX_STORES ? [allStores(found.stores.length, query)] : [])
    );
    box.hidden = count === 0;
    if (query.length < MIN_LETTERS) status.textContent = '';
    else if (count) status.textContent = `${count} ${count === 1 ? 'resultaat' : 'resultaten'}`;
    else status.textContent = `Niets gevonden voor “${query}”. Probeer verf, laminaat of de naam van je gemeente.`;
  }
  function close() {
    box.hidden = true;
    if (box.childElementCount) status.textContent = '';
  }

  input.addEventListener('input', show);
  input.addEventListener('focus', () => { if (box.hidden) show(); });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    show();
  });
  form.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || box.hidden) return;
    event.preventDefault(); // Escape would also empty the field
    input.focus();
    close();
  });
  // Out of the search bar with the mouse or the keyboard: the results go away.
  document.addEventListener('click', (event) => { if (!form.contains(event.target)) close(); });
  form.addEventListener('focusout', (event) => { if (event.relatedTarget && !form.contains(event.relatedTarget)) close(); });
  // Typed or asked before the data was there.
  if (input.value && (document.activeElement === input || 'asked' in form.dataset)) show();
}
