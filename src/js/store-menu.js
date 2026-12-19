// Cart button in the header: opens a small panel with links to the in-store screens.
import { loadCart } from './cart-store.js';
import { loadPlan } from './plan-store.js';
import { buildMaterials } from './planner-logic.js';
import { findTool } from './tools-list.js';
import { closeOnOutsideClick, showScrim } from './dismiss-outside.js';

const TOOL_PREFIX = 'tool:';
const euro = (n) => n.toFixed(2).replace('.', ',');

export function initStoreMenu(document, storage = defaultStorage(document), data = null) {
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
    // Tools in the cart ("tool:<id>") are not part of the list of products.
    const ids = loadCart(storage).ids.filter((id) => !id.startsWith(TOOL_PREFIX));
    const { total } = loadCart(storage);
    const text = `${ids.length} van ${total} in je kar`;
    badge.hidden = progress.hidden = ids.length === 0;
    badge.textContent = ids.length ? String(ids.length) : '';
    progress.textContent = ids.length ? text : '';
    toggle.setAttribute('aria-label', ids.length ? `${baseLabel}, ${text}` : baseLabel);
  };
  showCart();
  document.addEventListener('hubo-cart-changed', showCart);
  // Another tab changed the stored cart.
  document.defaultView?.addEventListener('storage', showCart);
  // A profile switch changes whose cart this is.
  document.addEventListener('click', (e) => { if (!e.target.closest?.('button[data-profile]')) return;
    showCart();
    if (panel.classList.contains('is-open')) showList();
  });

  // The visitor's saved list, shown above the links (rebuilt on every open).
  const listBox = Object.assign(document.createElement('div'), { className: 'store-list-box' });
  panel.querySelector('a.store-link')?.before(listBox);
  const showList = () => {
    if (!data) return;
    const plan = loadPlan(storage);
    const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, textContent: text });
    const toolNames = loadCart(storage).ids.filter((id) => id.startsWith(TOOL_PREFIX)).map((id) => findTool(id.slice(TOOL_PREFIX.length))?.name).filter(Boolean);
    const toolsBox = () => {
      if (!toolNames.length) return [];
      const items = el('ul', 'store-list-items');
      for (const name of toolNames) items.append(Object.assign(el('li', 'store-list-item'), { textContent: name }));
      return [el('p', 'store-list-title store-tools-title', 'Gereedschap'), items];
    };
    if (!plan) {
      const empty = el('div', 'store-empty');
      const link = el('a', 'store-empty-link', 'Start een project');
      link.setAttribute('href', 'klusplanner.html');
      empty.append(el('p', '', 'Je hebt nog geen lijst. Maak eerst een klusplan, dan staat je materiaallijst hier.'), link);
      listBox.replaceChildren(empty);
      if (toolNames.length) listBox.append(Object.assign(el('div', 'store-list'), {}));
      listBox.lastChild.append(...toolsBox());
      return;
    }
    if (!data.products) { listBox.replaceChildren(); return; } // no product data: no list
    const { lines, total } = buildMaterials(plan.project, plan.width, plan.height, data, plan.level);
    const list = el('div', 'store-list');
    const items = el('ul', 'store-list-items');
    for (const line of lines) {
      const item = el('li', 'store-list-item');
      item.append(el('span', 'store-item-name', line.name), el('span', 'store-item-qty', `${line.quantity}×`), el('span', 'store-item-price', `€ ${euro(line.lineTotal)}`));
      items.append(item);
    }
    list.append(el('p', 'store-list-title', 'Jouw lijst'), items, el('p', 'store-list-total', `Totaal € ${euro(total)}`), ...toolsBox());
    listBox.replaceChildren(list);
  };

  let stopDismiss = () => {};
  const setOpen = (open) => {
    const wasOpen = panel.classList.contains('is-open');
    panel.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open === wasOpen) return;
    if (open) {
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
