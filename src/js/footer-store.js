// The footer on every page shows "Mijn winkel" (US-04.6). Without script the footer keeps a plain link to the store page.
import { resolveMyStore } from './my-store.js';
import { openStatus } from './store-locator.js';

export function initFooterStore(document, storage, data, stores) {
  const p = document.querySelector('footer p.footer-store');
  if (!p) return;
  const makeLink = (text) => {
    const link = Object.assign(document.createElement('a'), { textContent: text });
    link.setAttribute('href', 'winkel.html');
    return link;
  };
  const store = resolveMyStore(storage, data, stores);
  if (!store) {
    p.replaceChildren(makeLink('Vind jouw HUBO-winkel'));
    return;
  }
  const { label } = openStatus(store, new Date());
  p.replaceChildren(
    `Mijn winkel: HUBO ${store.name}, ${store.street}, ${store.postalCode} ${store.city}. ${label}. `,
    makeLink('Wijzig')
  );
}
