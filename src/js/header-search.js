// The search button in the header, on every page: opens a panel with the search bar.
// site-search.js does the searching; this file only builds the panel and opens or closes it.
import { growFrom } from './grow-from.js';
import { closeOnOutsideClick, showScrim } from './dismiss-outside.js';

// Returns the search form, or null when the page has no search button.
export function initHeaderSearch(document) {
  const toggle = document.querySelector('.site-header .search-toggle');
  if (!toggle) return null;
  const el = (tag, attributes, ...children) => {
    const node = document.createElement(tag);
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
    node.append(...children);
    return node;
  };
  const input = el('input', { type: 'search', id: 'header-search-input', name: 'q', placeholder: 'Zoek een product, klus of winkel', autocomplete: 'off' });
  const form = el('form', { class: 'search', role: 'search', 'aria-label': 'Zoek op elke pagina' },
    el('label', { for: 'header-search-input' }, 'Zoek in HUBO'),
    input,
    el('button', { type: 'submit' }, 'Zoek'),
    el('p', { class: 'search-status', role: 'status' }));
  const panel = el('div', { id: 'search-panel', class: 'search-panel' }, form);
  toggle.after(panel);
  toggle.setAttribute('aria-controls', panel.id);

  const isOpen = () => panel.classList.contains('is-open');
  let stopDismiss = () => {};
  const setOpen = (open) => {
    if (open === isOpen()) return;
    panel.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open) {
      stopDismiss();
      return;
    }
    growFrom(panel, toggle);
    const removeScrim = showScrim(document);
    const stopOutside = closeOnOutsideClick({ panel, opener: toggle, onClose: () => setOpen(false) });
    stopDismiss = () => { stopOutside(); removeScrim(); };
    // Start empty: the results of the last time are gone, so its words should be too.
    input.value = '';
    input.dispatchEvent(new document.defaultView.Event('input', { bubbles: true }));
    input.focus();
  };

  toggle.addEventListener('click', () => {
    // Only one header panel at a time. The cart and profile panels close themselves on a click outside them.
    const menuButton = document.querySelector('.menu-toggle[aria-expanded="true"]');
    if (!isOpen()) menuButton?.click();
    setOpen(!isOpen());
  });
  // A result can lead to a place on this same page, which would stay covered.
  panel.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
  // Walking out with the keyboard: do not leave the page dimmed behind it.
  panel.addEventListener('focusout', ({ relatedTarget }) => {
    if (relatedTarget && relatedTarget !== toggle && !panel.contains(relatedTarget)) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen()) return;
    setOpen(false);
    toggle.focus();
  });
  return form;
}
