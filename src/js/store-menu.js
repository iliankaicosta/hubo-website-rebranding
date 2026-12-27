// Cart button in the header: opens a small panel with links to the in-store screens.
import { loadCart, takenIds } from './cart-store.js';
import { loadPlan } from './plan-store.js';
import { cartContents, daysText, storeLines } from './cart-contents.js';
import { looseLines } from './loose-products.js';
import { resolveMyStore, STORE_CHANGED } from './my-store.js';
import { holdPanel } from './dismiss-outside.js';
import { growFrom } from './grow-from.js';

const euro = (n) => n.toFixed(2).replace('.', ',');

export function initStoreMenu(document, storage = defaultStorage(document), data = null, stores = []) {
  const toggle = document.querySelector('.store-toggle');
  const panel = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
  if (!panel) return;
  const menu = toggle.closest('.store-menu');
  menu.classList.add('is-ready');

  const baseLabel = toggle.getAttribute('aria-label');
  const badge = Object.assign(document.createElement('span'), { className: 'store-count', hidden: true });
  const progress = Object.assign(document.createElement('p'), { className: 'store-progress', hidden: true });
  toggle.append(badge);
  panel.querySelector('.store-title')?.after(progress);
  const looseIds = () => new Set(looseLines(storage, data).map((line) => line.id));
  const showCart = () => {
    // Count your list as it is now, the same one as on the walking route. Without a list the count of the last scan stands.
    const lines = data?.products ? storeLines(storage, data).lines : [];
    const ownList = lines.length > 0 || Boolean(data?.products && loadPlan(storage));
    const cart = loadCart(storage);
    const ids = takenIds(cart).filter((id) => !ownList || lines.some((line) => line.id === id));
    const total = ownList ? lines.length : cart.total;
    // Nothing taken yet: an open circle with what you chose. The tools of an example job count, its material is not yours.
    const chosen = (loadPlan(storage) ? lines : lines.filter((line) => line.tool || looseIds().has(line.id))).length;
    const text = ids.length ? `${ids.length} van ${total} in je mandje` : `${chosen} op je lijst`;
    badge.hidden = !ids.length && !chosen;
    badge.classList.toggle('is-chosen', !ids.length);
    badge.textContent = ids.length ? `${ids.length}/${total}` : String(chosen);
    progress.hidden = ids.length === 0;
    progress.textContent = ids.length ? text : '';
    toggle.setAttribute('aria-label', badge.hidden ? baseLabel : `${baseLabel}, ${text}`);
  };
  showCart();
  document.addEventListener('hubo-cart-changed', () => {
    showCart();
    if (panel.classList.contains('is-open')) showList();
  });
  // Another tab changed the stored cart.
  document.defaultView?.addEventListener('storage', showCart);
  // A profile switch changes whose cart this is.
  document.addEventListener('click', (e) => { if (!e.target.closest?.('button[data-profile]')) return;
    showCart();
    if (panel.classList.contains('is-open')) showList();
  });

  // The chosen store (Wilrijk until the visitor picks another), above the list.
  const storeLine = Object.assign(document.createElement('p'), { className: 'store-chosen', hidden: true });
  const showStore = () => {
    const store = stores.length ? resolveMyStore(storage, data, stores) : null;
    storeLine.hidden = !store;
    storeLine.textContent = store ? `Jouw winkel: HUBO ${store.name}` : '';
  };
  showStore();
  document.addEventListener(STORE_CHANGED, showStore);
  document.addEventListener('click', (e) => { if (e.target.closest?.('button[data-profile]')) showStore(); });

  // The visitor's saved list, shown above the links (rebuilt on every open).
  const listBox = Object.assign(document.createElement('div'), { className: 'store-list-box' });
  // The clear way to the full overview, above the in-store screens.
  const cartLink = Object.assign(document.createElement('a'), { className: 'store-cart-link btn-primary', textContent: 'Bekijk winkelmandje' });
  cartLink.setAttribute('href', 'winkelmandje.html');
  panel.querySelector('a.store-link')?.before(storeLine, listBox, cartLink);
  const showList = () => {
    if (!data) return;
    showStore();
    const plan = loadPlan(storage);
    const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });
    const taken = new Set(takenIds(loadCart(storage)));
    const item = (id, name, qty, price, className = '') => {
      const li = el('li', `store-list-item ${className}`.trim());
      li.append(el('span', 'store-item-name', name), el('span', 'store-item-qty', qty), el('span', 'store-item-price', price));
      return [id, li];
    };
    // Tools in the cart ("tool:<id>" to buy, "tool:<id>:rent" to rent) join the list with their price.
    const { materials, tools, loose, total } = cartContents(storage, data, data.products ? plan : null);
    const toolItems = tools.map(({ id, tool, rent, days, quantity, lineTotal }) => item(id, rent ? `${tool.name} (huur, ${daysText(days)})` : tool.name, `${quantity}×`, `€ ${euro(lineTotal)}`, 'store-tool-item'));
    const showEmpty = (text = 'Je hebt nog geen lijst. Maak eerst een klusplan, dan staat je materiaallijst hier.') => {
      const empty = el('div', 'store-empty');
      const link = el('a', 'store-empty-link', 'Start een project');
      link.setAttribute('href', 'klusplanner.html');
      empty.append(el('p', '', text), link);
      return empty;
    };
    if (plan && !data.products) { listBox.replaceChildren(); return; } // no product data: no list
    if (!plan && !toolItems.length && !loose.length) { listBox.replaceChildren(showEmpty()); return; }
    const list = el('div', 'store-list');
    const row = (line) => item(line.id, line.name, `${line.quantity}×`, `€ ${euro(line.lineTotal)}`);
    const items = [...materials.filter((m) => m.quantity > 0).map(row), ...toolItems, ...loose.map(row)];
    // What is really in the cart stands apart from what is only on your list.
    const group = (kind, title, rows, note) => {
      if (!rows.length) return [];
      const box = el('div', `store-group store-group-${kind}`);
      const ul = el('ul', 'store-list-items');
      ul.append(...rows.map(([, li]) => li));
      box.append(el('p', 'store-list-title', `${title} (${rows.length})`), ...(note ? [el('p', 'store-list-note', note)] : []), ul);
      return [box];
    };
    list.append(
      ...group('taken', 'In je mandje', items.filter(([id]) => taken.has(id))),
      ...group('chosen', 'Op je lijst', items.filter(([id]) => !taken.has(id)), 'Nog niet in je mandje. Scan het in de winkel of bestel het online.'),
      el('p', 'store-list-total', `Totaal € ${euro(total)}`));
    listBox.replaceChildren(...(plan ? [] : [showEmpty('Je hebt nog geen klusplan. Maak er een, dan staat ook je materiaal hier.')]), list);
  };

  let stopDismiss = () => {};
  const setOpen = (open) => {
    const wasOpen = panel.classList.contains('is-open');
    panel.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open === wasOpen) return;
    if (open) {
      growFrom(panel, toggle);
      stopDismiss = holdPanel({ panel, opener: toggle, onClose: () => setOpen(false) });
    } else {
      stopDismiss();
    }
  };
  const profileToggle = document.querySelector('.profile-toggle');
  toggle.addEventListener('click', () => {
    const open = !panel.classList.contains('is-open');
    showCart();
    showList();
    // Only one header panel at a time.
    if (open && profileToggle?.getAttribute('aria-expanded') === 'true') profileToggle.click();
    setOpen(open);
  });
  // The profile button opens its own panel; close this one when that happens.
  profileToggle?.addEventListener('click', () => {
    if (profileToggle.getAttribute('aria-expanded') === 'true') setOpen(false);
  });
}

function defaultStorage(document) {
  try {
    return document.defaultView.localStorage;
  } catch {
    return { getItem: () => null }; // storage blocked: no cart
  }
}
