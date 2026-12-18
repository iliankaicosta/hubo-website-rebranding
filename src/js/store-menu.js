// Cart button in the header: opens a small panel with links to the in-store screens.
import { loadCart } from './cart-store.js';

export function initStoreMenu(document, storage = defaultStorage(document)) {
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
    const { ids, total } = loadCart(storage);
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
  document.addEventListener('click', (e) => { if (e.target.closest?.('button[data-profile]')) showCart(); });

  const setOpen = (open) => {
    panel.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  const profileToggle = document.querySelector('.profile-toggle');
  toggle.addEventListener('click', () => {
    const open = !panel.classList.contains('is-open');
    showCart();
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
  document.addEventListener('click', (e) => {
    // Also after a tap on a link: on the in-store page only the hash changes, so the page would stay covered.
    if (!menu.contains(e.target) || e.target.closest?.('a')) setOpen(false);
  });
}

function defaultStorage(document) {
  try {
    return document.defaultView.localStorage;
  } catch {
    return { getItem: () => null }; // storage blocked: no cart
  }
}
