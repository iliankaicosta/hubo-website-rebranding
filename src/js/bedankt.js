// Page "Bedankt": what you ordered, where you pick it up and what you can do now.
import { loadOrder } from './order.js';
import { daysText } from './cart-contents.js';
import { productPhoto, toolPhoto, TOOL_PHOTO_CREDIT } from './product-photo.js';
import { openStatus } from './store-locator.js';
import { actionIcon } from './action-icons.js';

const euro = (amount) => `€ ${amount.toFixed(2).replace('.', ',')}`;

export function initThanksPage({ document, storage, stores = [] }) {
  const main = document.getElementById('inhoud');
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const link = (href, className, text) => {
    const a = el('a', { className }, text);
    a.setAttribute('href', href);
    return a;
  };
  const line = ({ id, name, tool, quantity, days, lineTotal }) => el('li', { className: 'thanks-line' },
    tool ? toolPhoto(document, id) : productPhoto(document, id),
    el('span', { className: 'thanks-name' }, el('strong', {}, name), el('span', {}, days ? `Huur, ${daysText(days)}` : `${quantity}×`)),
    el('strong', { className: 'thanks-price' }, euro(lineTotal)));

  function render() {
    const order = loadOrder(storage);
    if (!order) {
      main.replaceChildren(
        el('h1', {}, 'Je hebt nog niets besteld'),
        el('p', {}, 'Bekijk eerst wat er in je winkelmandje zit.'),
        el('p', {}, link('winkelmandje.html', 'btn-primary', 'Naar je winkelmandje')));
      return;
    }
    const store = stores.find((s) => s.id === order.storeId);
    const check = actionIcon(document, 'check');
    check.classList.add('thanks-check');
    check.querySelector('path').setAttribute('pathLength', '1');
    const planUrl = order.example ? `klusplan.html?voorbeeld=${encodeURIComponent(order.project)}#stappen` : 'klusplan.html#stappen';
    main.replaceChildren(
      el('div', { className: 'thanks-head' },
        check,
        el('h1', {}, 'Bedankt voor je bestelling!'),
        el('p', {}, store ? `Je haalt alles af in HUBO ${store.name}.` : 'Je haalt alles af in je HUBO-winkel.'),
        el('p', { className: 'thanks-demo' }, 'Dit is een demo: er wordt niets echt besteld of betaald.'),
        el('p', { className: 'thanks-actions' },
          order.project ? link(planUrl, 'btn-primary', 'Bekijk hoe je begint') : link('klusplanner.html', 'btn-primary', 'Start een project'),
          link('mijn-projecten.html', 'btn-secondary', 'Mijn projecten'))),
      el('div', { className: 'thanks-layout' },
        el('section', { className: 'thanks-order' },
          el('h2', {}, 'Dit heb je besteld'),
          el('ul', { className: 'thanks-lines' }, ...order.lines.map(line)),
          el('p', { className: 'cart-total' }, el('span', {}, 'Totaal '), el('strong', {}, euro(order.total)))),
        el('section', { className: 'thanks-store' },
          el('h2', {}, 'Afhalen'),
          ...(store ? [
            el('p', {}, el('strong', {}, `HUBO ${store.name}`)),
            el('p', {}, `${store.street}, ${store.postalCode} ${store.city}`),
            el('p', {}, openStatus(store, new Date()).label),
            link(`winkel.html?winkel=${encodeURIComponent(store.id)}`, 'thanks-store-link', 'Bekijk de winkel'),
          ] : [link('winkel.html', 'thanks-store-link', 'Kies je winkel')]),
          ...(order.lines.some((l) => l.days) ? [el('p', { className: 'thanks-rent' }, 'Gehuurd gereedschap haal je op aan de balie en breng je daar ook terug.')] : []))),
      ...(order.lines.some((l) => l.tool) ? [el('p', { className: 'photo-credit' }, TOOL_PHOTO_CREDIT)] : []));
  }
  render();
  // Runs after the profile menu's own handler on the button, so the new profile is already stored.
  document.addEventListener('click', (event) => { if (event.target.closest?.('button[data-profile]')) render(); });
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="bedankt"]')) {
  let storage = { getItem: () => null };
  try { storage = window.localStorage; } catch { /* storage blocked: there is no order to show */ }
  fetch('data/stores.json')
    .then((response) => (response.ok ? response.json() : []))
    .catch(() => [])
    .then((stores) => initThanksPage({ document, storage, stores }));
}
