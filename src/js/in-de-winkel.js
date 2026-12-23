// Page "In de winkel" (US-05.1, US-05.2, US-05.4): show the plan to an expert, walk the route and check a product with a simulated scan.
import { formatMeters, secondSizeName } from './planner-logic.js';
import { loadPlan } from './plan-store.js';
import { findProfile, getStoredProfileId, setStoredProfileId } from './profile.js';
import { productPhoto } from './product-photo.js';
import { findProductByBarcode } from './scan-logic.js';
import { renderStoreMap } from './store-map.js';
import { loadCart, saveCart, clearCart } from './cart-store.js';
import { planToOrder } from './cart-contents.js';
import { looseLines } from './loose-products.js';
import { showPage } from './show-page.js';

const euro = (amount) => `€ ${amount.toFixed(2).replace('.', ',')}`;
const natural = (a, b) => String(a).localeCompare(String(b), 'nl', { numeric: true });

// Walking order: aisle first, then shelf.
export function sortRoute(lines) {
  return [...lines].sort((a, b) => natural(a.aisle, b.aisle) || natural(a.shelf, b.shelf));
}

// One set of page listeners per document, also when the page is started again.
const listeners = new WeakMap();

// "?profiel=<id>" comes from the QR code; unknown ids are refused by setStoredProfileId.
function applyLinkedProfile(document, storage, search) {
  const id = new URLSearchParams(search).get('profiel');
  if (!setStoredProfileId(storage, id)) return;
  // Also lets an already started header menu show the new profile.
  [...document.querySelectorAll('header button[data-profile]')].find((b) => b.dataset.profile === id)?.click();
}

export async function initInStorePage({ document, data, storage, search = '' }) {
  const window = document.defaultView;
  const root = document.querySelector('#inhoud .instore');
  let position = 0;
  let finished = false;
  let index = 0; // place in the route of the product that is shown
  let scan = null; // null, { step: 'aim' } or { step: 'result', code }

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }
  const link = (href, className, text) => el('a', { href, className }, text);

  // The saved plan of the profile, or else the answers of its first example job.
  // With loose products and no own plan there is no example: the route shows the same list as the cart.
  function currentPlan() {
    const saved = loadPlan(storage);
    if (saved) return saved;
    if (looseLines(storage, data).length) return null;
    const first = findProfile(data, getStoredProfileId(storage))?.projects[0];
    const answers = first?.plan ?? first?.draft;
    return answers ? { project: first.projectId, ...answers } : null;
  }

  function sharing(plan) {
    const sizes = el('p', { className: 'expert-sizes', hidden: true });
    const input = el('input', { type: 'checkbox' });
    input.setAttribute('role', 'switch');
    input.addEventListener('change', () => {
      sizes.hidden = !input.checked;
      // Sizes are only put in the page after consent.
      sizes.textContent = input.checked
        ? `Breedte ${formatMeters(plan.width)} m, ${secondSizeName(plan.project)} ${formatMeters(plan.height)} m`
        : '';
    });
    return [
      el('label', { className: 'instore-switch' }, el('span', {}, 'Deel mijn maten'), input),
      el('p', { className: 'instore-hint' }, 'Staat dit uit, dan ziet de expert alleen je materiaallijst.'),
      sizes,
    ];
  }

  function expertScreen(plan, lines, total) {
    const project = data.projects.find((p) => p.id === plan.project);
    const id = getStoredProfileId(storage) ?? 'gast';
    const status = el('p', { className: 'instore-notice', role: 'status' });
    const call = el('button', { type: 'button', className: 'btn-primary' }, 'Roep een expert');
    call.addEventListener('click', () => {
      status.textContent = 'Je oproep staat klaar. Toon de QR-code hierboven aan de expert.';
    });
    return [
      el('h1', { tabIndex: -1 }, 'Toon je plan aan een expert'),
      el('p', { className: 'instore-summary' }, `${project.name}, ${lines.length} producten, ${euro(total)}`),
      el('img', { className: 'instore-qr', src: `assets/images/qr-${id}.svg`, alt: 'QR-code van je klusplan' }),
      ...sharing(plan),
      el('label', { className: 'instore-question' },
        el('span', {}, 'Mijn vraag voor de expert'),
        el('textarea', { rows: 3 })),
      call,
      status,
      link('#route', 'btn-secondary', 'Start mijn looproute'),
    ];
  }

  function nextCard(line) {
    return el('div', { className: 'route-next' },
      el('p', { className: 'route-label' }, 'Volgende product'),
      productPhoto(document, line.id),
      el('h2', {}, line.name),
      el('p', { className: 'route-place' }, `Gang ${line.aisle}, rek ${line.shelf}`),
      el('p', {}, `${line.quantity}× ${line.need === line.quantity ? 'nodig' : 'meenemen'} · `, line.stock > 0 ? `${line.stock} op voorraad` : el('strong', {}, 'Niet op voorraad. Vraag hulp aan een medewerker.')));
  }

  function scanButton(action, className, text, onClick) {
    const button = el('button', { type: 'button', className }, text);
    button.dataset.scan = action;
    button.addEventListener('click', onClick);
    return button;
  }

  function showScan(next, focus) {
    scan = next;
    render();
    root.querySelector(focus)?.focus();
  }

  const announceCart = () => document.dispatchEvent(new window.CustomEvent('hubo-cart-changed'));

  function confirmProduct(line, total) {
    const cart = loadCart(storage);
    saveCart(storage, { ids: [...new Set([...cart.ids, line.id])], total });
    announceCart();
    advance();
    if (!finished) root.querySelector('[data-scan="open"]')?.focus();
  }

  function advance() {
    position = index + 1;
    scan = null;
    render();
    root.querySelector(finished ? '.route-done' : '.route-next ~ .btn-secondary')?.focus();
  }

  const barcodeOf = (id) => data.products.find((p) => p.id === id)?.barcode ?? '';

  // Demo only: an example scan supplies a barcode from the mock data instead of a camera.
  function viewfinder(line, lines) {
    const inPlan = new Set(lines.map((item) => item.id));
    const other = data.products.find((p) => !inPlan.has(p.id) && findProductByBarcode(p.barcode, data.products));
    const example = (action, text, code) => scanButton(action, 'btn-secondary', text,
      () => showScan({ step: 'result', code }, '.scan-result'));
    const code = el('span', { className: 'scan-code' }, el('span', { className: 'scan-bars' }), el('span', {}, barcodeOf(line.id)));
    const frame = el('div', { className: 'scan-viewfinder' },
      productPhoto(document, line.id), code, el('span', { className: 'scan-line' }));
    frame.setAttribute('aria-hidden', 'true');
    return [
      el('h2', { tabIndex: -1 }, 'Scan de barcode'),
      frame,
      el('p', { className: 'scan-note' }, 'Kies een voorbeeldscan.'),
      example('right', 'Voorbeeldscan: juiste product', barcodeOf(line.id)),
      ...(other ? [example('wrong', 'Voorbeeldscan: verkeerd product', other.barcode)] : []),
      scanButton('cancel', 'scan-cancel', 'Annuleer', () => showScan(null, '[data-scan="open"]')),
    ];
  }

  function scanResult(line, lines, code) {
    const scanned = findProductByBarcode(code, data.products);
    const list = currentPlan() ? 'plan' : 'lijst';
    const ok = scanned?.id === line.id && lines.some((item) => item.id === scanned.id);
    const result = el('div', { className: 'scan-result', tabIndex: -1, role: 'status' });
    result.dataset.result = ok ? 'ok' : scanned ? 'wrong' : 'unknown';
    if (ok) {
      result.append(
        el('h2', {}, `Klopt met je ${list}`),
        productPhoto(document, scanned.id),
        el('p', {}, el('strong', {}, scanned.name)),
        el('p', {}, 'Kijk het zelf nog even na en bevestig.'));
    } else {
      result.append(
        el('h2', {}, scanned ? 'Klopt niet' : 'Barcode niet herkend'),
        el('p', {}, scanned ? `Je scande: ${scanned.name}.` : `We kunnen dit product niet vergelijken met je ${list}.`),
        el('p', {}, `In je ${list} staat: `, el('strong', {}, line.name), `. Je vindt het in Gang ${line.aisle}, rek ${line.shelf}.`),
        productPhoto(document, line.id));
    }
    return [
      result,
      ...(ok ? [scanButton('confirm', 'btn-primary', 'Ja, in mijn kar', () => confirmProduct(line, lines.length))] : []),
      scanButton('again', 'btn-secondary', 'Scan opnieuw', () => showScan({ step: 'aim' }, '.scan-panel h2')),
    ];
  }

  // The expert of the job you walk with; with only loose products the store page decides.
  function helpLink(text) {
    const plan = currentPlan();
    return link(plan ? `winkel.html?klus=${plan.project}` : 'winkel.html', 'instore-link', text);
  }

  function scanPanel(line, lines) {
    return el('div', { className: 'scan-panel' },
      ...(scan.step === 'aim' ? viewfinder(line, lines) : scanResult(line, lines, scan.code)),
      helpLink('Twijfel? Vraag de expert'));
  }

  function current(isCurrent, node) {
    if (isCurrent) node.setAttribute('aria-current', 'step');
    return node;
  }

  function routeScreen(lines) {
    const route = sortRoute(lines);
    const inCart = new Set(loadCart(storage).ids);
    index = route.findIndex((item, i) => i >= position && !inCart.has(item.id));
    if (index < 0) index = route.length;
    const line = route[index];
    finished = !line;
    const count = route.filter((item) => inCart.has(item.id)).length;
    const counter = el('p', { className: 'route-progress' }, `${count} van ${route.length} in je kar`);
    counter.setAttribute('aria-live', 'polite');
    const progress = el('div', { className: 'route-progress-block' },
      counter,
      el('div', { className: 'route-bar', 'aria-hidden': 'true' }, el('span', { style: `width: ${route.length ? Math.round((count / route.length) * 100) : 0}%` })));
    const back = (className) => link('#', className, 'Terug naar mijn plan');
    let top;
    if (line && scan) {
      top = [scanPanel(line, lines)];
    } else if (line) {
      const button = el('button', { type: 'button', className: 'btn-secondary' }, 'Volgend product');
      button.addEventListener('click', advance);
      top = [nextCard(line), scanButton('open', 'btn-primary', 'Scan dit product', () => showScan({ step: 'aim' }, '.scan-panel h2')), button];
    } else {
      const status = el('p', { className: 'instore-notice', role: 'status' });
      const checkout = el('button', { type: 'button', className: 'btn-primary' }, 'Reken mijn lijst af');
      checkout.dataset.cart = 'checkout';
      checkout.addEventListener('click', () => {
        status.textContent = 'Je lijst staat klaar aan de kassa.';
      });
      const reset = el('button', { type: 'button', className: 'btn-secondary' }, 'Begin opnieuw');
      reset.dataset.cart = 'reset';
      reset.addEventListener('click', () => {
        clearCart(storage);
        position = 0;
        announceCart();
        render();
        root.querySelector('h1')?.focus();
      });
      top = [
        el('h2', { className: 'route-done', tabIndex: -1 }, 'Je lijst is klaar'),
        el('p', {}, 'Je hebt alles gehad. ', count === route.length ? 'Alles staat in je kar.' : `${count} van ${route.length} producten staan in je kar.`),
        ...(count > 0 ? [checkout] : []), status, reset];
    }
    const storeMap = el('figure', { className: 'store-map-figure' },
      renderStoreMap(document, { stops: route, done: Math.min(index, route.length), current: line ? index : -1 }),
      el('p', { className: 'store-map-note' }, 'De kaart volgt je lijst, niet waar je echt staat.'));
    return [
      el('h1', { tabIndex: -1 }, 'Jouw route'),
      progress,
      ...top,
      helpLink('Niet gevonden? Vraag hulp'),
      storeMap,
      el('ol', { className: 'route-list' }, ...route.map((item, i) => current(i === index, el('li',
        { className: i < index || inCart.has(item.id) ? 'is-done' : i === index ? 'is-now' : '' },
        productPhoto(document, item.id),
        el('span', {}, item.name, ...(i < index || inCart.has(item.id) ? [el('span', { className: 'visually-hidden' }, ' (gehad)')] : []), el('small', {}, `Gang ${item.aisle}, rek ${item.shelf}`)),
        el('span', {}, `${item.quantity}×`))))),
      ...(line && currentPlan() ? [back('instore-link')] : []),
    ];
  }

  function render() {
    const plan = currentPlan();
    const { lines, total } = planToOrder(storage, data, plan);
    if (!plan && !lines.length) {
      root.replaceChildren(
        el('h1', { tabIndex: -1 }, 'Toon je plan aan een expert'),
        el('p', {}, 'Je hebt nog geen klusplan op dit toestel.'),
        link('klusplanner.html', 'btn-primary', 'Maak je klusplan'));
      return;
    }
    if (!lines.length) {
      root.replaceChildren(
        el('h1', { tabIndex: -1 }, 'Je looproute is leeg'),
        el('p', {}, 'Je hebt geen materiaal in je bestelling.'),
        link('winkelmandje.html', 'btn-primary', 'Naar je winkelmandje'));
      return;
    }
    // Without a plan there is nothing to show an expert, only the products to walk past.
    root.replaceChildren(...(!plan || ['#route', '#scan'].includes(window.location.hash) ? routeScreen(lines) : expertScreen(plan, lines, total)));
  }

  applyLinkedProfile(document, storage, search);
  if (window.location.hash === '#scan') scan = { step: 'aim' };
  render();

  listeners.get(document)?.abort();
  const listener = new window.AbortController();
  listeners.set(document, listener);
  const { signal } = listener;
  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#inhoud') return; // the skip link does not change the screen
    scan = window.location.hash === '#scan' ? { step: 'aim' } : null;
    if (finished && !['#route', '#scan'].includes(window.location.hash)) position = 0; // a finished route starts over next time
    render();
    root.querySelector('h1')?.focus();
  }, { signal });
  // The header buttons store the profile in their own handler first.
  document.addEventListener('click', (event) => {
    if (!event.target.closest?.('header button[data-profile]')) return;
    position = 0;
    scan = null;
    render();
  }, { signal });
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="in-de-winkel"]')) {
  let storage = { getItem: () => null };
  try { storage = window.localStorage; } catch { /* storage blocked: there is no saved plan */ }
  // Stored before the data loads, so the header menu (started on DOMContentLoaded) already sees it.
  setStoredProfileId(storage, new URLSearchParams(location.search).get('profiel'));
  fetch('data/mockdata.json')
    .then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    })
    .then((data) => initInStorePage({ document, data, storage, search: location.search }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'Je klusplan kan nu niet laden. Probeer het later opnieuw of vraag een medewerker.' })
      );
    })
    .finally(() => showPage(document));
}
