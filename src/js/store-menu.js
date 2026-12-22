// Cart button in the header: opens a small panel with links to the in-store screens.
import { loadCart } from './cart-store.js';
import { loadPlan } from './plan-store.js';
import { cartContents, daysText, planToOrder } from './cart-contents.js';
import { resolveMyStore, STORE_CHANGED } from './my-store.js';
import { closeOnOutsideClick, showScrim } from './dismiss-outside.js';
import { growFrom } from './grow-from.js';

const TOOL_PREFIX = 'tool:';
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
  const showCart = () => {
    // Count your list as it is now. Only an example job has no list of its own: then the count of the last scan stands.
    const plan = loadPlan(storage);
    const lines = data?.products ? planToOrder(storage, data, plan).lines : [];
    const ownList = lines.length > 0 || Boolean(data?.products && plan);
    const cart = loadCart(storage);
    // Tools in the cart ("tool:<id>") are not part of the list of products.
    const ids = cart.ids.filter((id) => (ownList ? lines.some((line) => line.id === id) : !id.startsWith(TOOL_PREFIX)));
    const total = ownList ? lines.length : cart.total;
    const text = `${ids.length} van ${total} in je kar`;
    badge.hidden = progress.hidden = ids.length === 0;
    badge.textContent = ids.length ? String(ids.length) : '';
    progress.textContent = ids.length ? text : '';
    toggle.setAttribute('aria-label', ids.length ? `${baseLabel}, ${text}` : baseLabel);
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
    const item = (name, qty, price, className = '') => {
      const li = el('li', `store-list-item ${className}`.trim());
      li.append(el('span', 'store-item-name', name), el('span', 'store-item-qty', qty), el('span', 'store-item-price', price));
      return li;
    };
    // Tools in the cart ("tool:<id>" to buy, "tool:<id>:rent" to rent) join the list with their price.
    const { materials, tools, loose, total } = cartContents(storage, data, data.products ? plan : null);
    const toolItems = tools.map(({ tool, rent, days, quantity, lineTotal }) => item(rent ? `${tool.name} (huur, ${daysText(days)})` : tool.name, `${quantity}×`, `€ ${euro(lineTotal)}`, 'store-tool-item'));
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
    const items = el('ul', 'store-list-items');
    for (const line of materials.filter((m) => m.quantity > 0)) items.append(item(line.name, `${line.quantity}×`, `€ ${euro(line.lineTotal)}`));
    items.append(...toolItems, ...loose.map((line) => item(line.name, `${line.quantity}×`, `€ ${euro(line.lineTotal)}`)));
    list.append(el('p', 'store-list-title', 'Jouw lijst'), items, el('p', 'store-list-total', `Totaal € ${euro(total)}`));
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
      const removeScrim = showScrim(document);
      // Also after a tap on a link: on the in-store page only the hash changes, so the page would stay covered.
      const stopOutside = closeOnOutsideClick({ panel, opener: toggle, onClose: () => setOpen(false) });
      const stopLinks = (e) => { if (e.target.closest?.('a') && panel.contains(e.target)) setOpen(false); };
      document.addEventListener('click', stopLinks);
      stopDismiss = () => { stopOutside(); removeScrim(); document.removeEventListener('click', stopLinks); };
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
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !panel.classList.contains('is-open')) return;
    setOpen(false);
    toggle.focus();
  });
}

function defaultStorage(document) {
  try {
    return document.defaultView.localStorage;
  } catch {
    return { getItem: () => null }; // storage blocked: no cart
  }
}
