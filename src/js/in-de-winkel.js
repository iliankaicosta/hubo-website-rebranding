// Page "In de winkel" (US-05.1, US-05.2, US-05.4): show the plan to an expert, walk the route and check a product with the barcode scanner.
import { formatMeters, secondSizeName } from './planner-logic.js';
import { getStoredProfileId, setStoredProfileId } from './profile.js';
import { productPhoto, toolPhoto } from './product-photo.js';
import { barcodeFrom, findProductByBarcode } from './scan-logic.js';
import { openReader } from './barcode-reader.js';
import { productFor, rememberBarcode } from './own-barcodes.js';
import { directions, sideOnArrival, wayRound } from './store-map.js';
import { stopsOf, walkingOrder } from './store-route.js';
import { createStoreView } from './store-view.js';
import { emptyInStore, loadCart, putBackInStore, takeInStore, takenIds } from './cart-store.js';
import { planInStore, storeLines } from './cart-contents.js';
import { allTools, findTool } from './tools-list.js';
import { showPage } from './show-page.js';

const euro = (amount) => `€ ${amount.toFixed(2).replace('.', ',')}`;
const products = (n) => (n === 1 ? '1 product' : `${n} producten`);

export { walkingOrder as sortRoute } from './store-route.js';

// One set of page listeners per document, also when the page is started again.
const listeners = new WeakMap();

// "?profiel=<id>" comes from the QR code; unknown ids are refused by setStoredProfileId.
function applyLinkedProfile(document, storage, search) {
  const id = new URLSearchParams(search).get('profiel');
  if (!setStoredProfileId(storage, id)) return;
  // Also lets an already started header menu show the new profile.
  [...document.querySelectorAll('header button[data-profile]')].find((b) => b.dataset.profile === id)?.click();
}

export async function initInStorePage({ document, data, storage, search = '', reader = openReader }) {
  const window = document.defaultView;
  const root = document.querySelector('#inhoud .instore');
  let position = 0;
  let finished = false;
  let lastId = null; // the product you took or skipped last: that is where you stand
  let walking = null; // { line, lines }: the product that is shown and the whole list
  let index = 0; // place in the route of the product that is shown
  let scan = null; // null, { step: 'aim' } or { step: 'result', code }
  let stopReader = null; // turns the camera off, while it is on
  let pauseScan = () => {}; // the same, and tells it on the scan panel
  let added = null; // what the last scan put in your cart: { id, code, own, before, from }, or null
  let exampleKind = 'right'; // the switch next to the example scan

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }
  const link = (href, className, text) => el('a', { href, className }, text);

  // The saved plan of the profile, or else the answers of its first example job.
  // With loose products and no own plan there is no example: the route shows the same list as the cart.
  const currentPlan = () => planInStore(storage, data).plan;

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
      el('p', { className: 'instore-hint' }, 'Staat dit uit, dan ziet de expert alleen je materiaal en gereedschap.'),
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
      link('#route', 'btn-secondary', 'Vind je producten in de winkel'),
    ];
  }

  // After loading the page again: at the last product you put in the cart.
  function whereYouAre(route) {
    const id = lastId ?? takenIds(loadCart(storage)).findLast((inCart) => route.some((item) => item.id === inCart));
    return route.find((item) => item.id === id) ?? null;
  }

  const photoOf = (item) => (item.tool ? toolPhoto(document, item.tool) : productPhoto(document, item.id));

  const storeView = createStoreView(document, { photoOf });

  const whyOf = (item) => (item.tool ? findTool(item.tool) : data.products.find((p) => p.id === item.id))?.why ?? '';

  function amountOf(line) {
    if (line.rent) return ['Haal dit af bij de verhuur.'];
    if (line.tool) return [`${line.quantity}× meenemen · gereedschap`];
    return [`${line.quantity}× ${line.need === line.quantity ? 'nodig' : 'meenemen'} · `, line.stock > 0 ? `${line.stock} op voorraad` : el('strong', {}, 'Niet op voorraad. Vraag hulp aan een medewerker.')];
  }

  // One glance is enough: which way, which aisle and shelf, how far.
  function nextCard(line, route) {
    const from = whereYouAre(route);
    const way = directions(from, line);
    const arrow = el('span', { className: 'way-arrow' });
    arrow.dataset.turn = way.turn;
    arrow.setAttribute('aria-hidden', 'true');
    const side = sideOnArrival(from, line);
    const round = wayRound(from, line);
    const inCart = takenIds(loadCart(storage));
    const more = route.slice(index + 1).filter((item) => item.aisle === line.aisle && !inCart.includes(item.id)).length;
    storeView.show({ stops: route.map((item) => ({ ...item, taken: inCart.includes(item.id) })), done: index, current: index, from });
    return el('div', { className: 'route-next' },
      el('div', { className: 'way-product' },
        photoOf(line),
        el('div', {},
          el('h2', {}, line.name),
          el('p', { className: 'way-why' }, whyOf(line)),
          el('p', {}, ...amountOf(line)))),
      el('div', { className: 'way' },
        arrow,
        el('p', { className: 'route-place' }, `Gang ${line.aisle}, rek ${line.shelf}`),
        el('p', { className: 'way-text' }, way.text),
        ...(way.metres > 0 ? [el('p', { className: 'way-distance' }, `± ${way.metres} m`)] : []),
        ...(side ? [el('p', { className: 'way-side' }, `${round ? `${round} ` : ''}Het ligt aan je ${side}.`)] : [])),
      storeView.node,
      ...(more ? [el('p', { className: 'way-more' }, `Hierna nog ${products(more)} in deze gang.`)] : []));
  }

  function scanButton(action, className, text, onClick) {
    const button = el('button', { type: 'button', className }, text);
    button.dataset.scan = action;
    button.addEventListener('click', onClick);
    return button;
  }

  function showScan(next, focus) {
    scan = next;
    if (next) added = null;
    render();
    root.querySelector(focus)?.focus();
  }

  const announceCart = () => document.dispatchEvent(new window.CustomEvent('hubo-cart-changed'));

  const placeOf = (id) => walkingOrder(walking.lines).findIndex((item) => item.id === id);

  // A right scan goes straight into the cart (Ilian, 25 Dec); the message on the route has a way back.
  function takeProduct(id, code, own) {
    const { line, lines } = walking;
    added = { id, code, own, before: lastId, from: position };
    takeInStore(storage, id, lines.length);
    announceCart();
    lastId = id;
    scan = null;
    if (id === line?.id) position = placeOf(id) + 1; // from further down the list: the product you look for stays the next
    render();
    root.querySelector(finished ? '.route-done' : '[data-scan="open"]')?.focus({ preventScroll: true });
    toTop();
  }

  // `before` and `from`: where you stood and where you were on the route, to go back to.
  function takeOut({ id, code, own, before, from }) {
    putBackInStore(storage, id);
    announceCart();
    lastId = before;
    position = from;
    added = null;
    scan = null;
    if (own) {
      rememberBarcode(storage, code); // it was linked to the wrong product
      return showCode(code);
    }
    render();
    root.querySelector('[data-scan="open"]')?.focus({ preventScroll: true });
    toTop();
  }

  function addedNote(lines) {
    const item = added && lines.find((line) => line.id === added.id);
    if (!item) return [];
    const amount = item.quantity > 1 && !item.rent ? ` Neem er ${item.quantity}.` : '';
    return [el('div', { className: 'route-added' },
      photoOf(item),
      el('p', { id: 'route-added' }, el('strong', {}, 'Klopt!'), ` ${item.name} ligt in je mandje.${amount}`),
      scanButton('undo', 'scan-cancel', added.own ? 'Dit is een ander product' : 'Haal er weer uit', () => takeOut(added)))];
  }

  // A next product: begin at the top of its card, where the way is.
  const toTop = () => root.querySelector('.route-progress-block')?.scrollIntoView?.({ block: 'start' });

  function advance() {
    position = index + 1;
    scan = null;
    render();
    root.querySelector(finished ? '.route-done' : '.route-next ~ .btn-secondary')?.focus({ preventScroll: true });
    toTop();
  }

  // Right and not in the cart yet: done. Everything else gets a screen that says what is going on.
  function showCode(code) {
    const { lines } = storeLines(storage, data); // the list can be changed in another tab
    walking = { line: lines.find((item) => item.id === walking.line?.id), lines };
    const { product, own } = checkCode(code);
    if (product?.isListed && !product.isTaken) takeProduct(product.id, code, own);
    else showScan({ step: 'result', code }, '.scan-result');
  }

  // For who cannot scan: type the number under the barcode.
  function typeForm(status, onType) {
    const input = el('input', { type: 'text', inputMode: 'numeric', autocomplete: 'off' });
    input.setAttribute('inputmode', 'numeric');
    input.setAttribute('aria-describedby', status.id);
    input.addEventListener('focus', onType);
    const form = el('form', { className: 'scan-type', noValidate: true },
      el('label', {}, el('span', {}, 'Nummer onder de barcode'), input),
      el('button', { type: 'submit', className: 'btn-primary' }, 'Zoek'));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const code = barcodeFrom(input.value);
      if (code) return showCode(code);
      input.focus(); // first: this turns the camera off, with its own message
      input.setAttribute('aria-invalid', 'true');
      status.textContent = 'Dit nummer klopt niet. Kijk de cijfers onder de barcode na.';
    });
    return form;
  }

  // For a device without a camera: one button, and a switch for a right or a wrong product.
  function exampleScan(line, lines) {
    const inPlan = new Set(lines.map((item) => item.id));
    const other = data.products.find((p) => !inPlan.has(p.id) && findProductByBarcode(p.barcode, data.products));
    const choice = (kind, text) => {
      const input = el('input', { type: 'radio', name: 'scan-example', checked: kind === exampleKind });
      input.dataset.scan = kind;
      input.addEventListener('change', () => { exampleKind = kind; });
      return el('label', {}, input, el('span', {}, text));
    };
    const group = el('div', { className: 'scan-switch' }, choice('right', 'Juist'), choice('wrong', 'Fout'));
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', 'Uitkomst van de voorbeeldscan');
    return el('div', { className: 'scan-example' },
      scanButton('example', 'scan-cancel', 'Voorbeeldscan', () => showCode(exampleKind === 'wrong' && other ? other.barcode : line.barcode ?? '')),
      group);
  }

  // The camera reads the barcode. While it is on you only aim; when it is off there is one main button.
  function viewfinder(line, lines) {
    const taken = takenIds(loadCart(storage));
    const open = lines.filter((item) => !taken.includes(item.id)).length;
    const video = el('video', { muted: true, playsInline: true, hidden: true });
    video.setAttribute('playsinline', '');
    const frame = el('div', { className: 'scan-viewfinder' }, video,
      el('div', { className: 'scan-frame' }, el('span', { className: 'scan-bars' }), el('span', { className: 'scan-line' })));
    frame.setAttribute('aria-hidden', 'true');
    const status = el('p', { className: 'scan-note', id: 'scan-status', role: 'status' }, 'Camera start...');
    const again = scanButton('again', 'btn-primary', 'Scan opnieuw', () => showScan({ step: 'aim' }, '.scan-panel h2'));
    again.hidden = true;
    function cameraOff(text) {
      closeReader();
      video.hidden = true;
      again.hidden = false;
      status.textContent = text;
    }
    const others = el('details', { className: 'scan-other' },
      el('summary', {}, 'Typ het nummer'),
      typeForm(status, () => pauseScan()));
    pauseScan = () => { if (stopReader) cameraOff('De camera is uit.'); };
    stopReader = reader(window, {
      video,
      onReady: () => {
        video.hidden = false;
        status.textContent = 'Richt je camera op de barcode.';
      },
      onCode: showCode,
      onCancel: () => cameraOff('De camera is uit.'),
      onProblem: cameraOff,
    });
    return [
      el('div', { className: 'scan-head' },
        el('h2', { tabIndex: -1 }, 'Scan de barcode'),
        scanButton('cancel', 'scan-cancel', 'Annuleer', () => showScan(null, '[data-scan="open"]'))),
      el('div', { className: 'scan-target' },
        photoOf(line),
        el('p', {}, el('strong', {}, line.name), el('small', {}, whyOf(line)), el('small', {}, `Gang ${line.aisle}, rek ${line.shelf}`))),
      el('ol', { className: 'scan-steps' },
        el('li', {}, 'Zoek de zwarte streepjes op het product. Ze staan meestal op de achterkant of onderkant.'),
        el('li', {}, 'Hou de streepjes voor de camera. Scannen gaat vanzelf.')),
      frame,
      status,
      again,
      ...(open > 1 ? [el('p', { className: 'scan-note' }, 'Heb je iets anders van je lijst vast? Dat mag je ook scannen.')] : []),
      others,
      exampleScan(line, lines),
    ];
  }

  // A barcode we do not know: the visitor tells which product of the list it is, and this device remembers it.
  function chooseProduct(lines, code) {
    return el('div', { className: 'scan-choose' },
      el('p', {}, 'Weet je welk product dit is? Kies het, dan herkennen we deze barcode de volgende keer.'),
      ...lines.map((item) => scanButton('choose', 'btn-secondary', item.name, () => {
        rememberBarcode(storage, code, item.id);
        showCode(code);
      })));
  }

  // Your own list first: there a rented tool has its own line. Then all products and tools of the store.
  // The same tool for two jobs stands on it twice: the one you look for goes first, then one you do not have yet.
  function everything(line, lines) {
    const taken = takenIds(loadCart(storage));
    const open = lines.filter((item) => !taken.includes(item.id));
    return [...(open.includes(line) ? [line] : []), ...open, ...lines, ...data.products, ...allTools().map((tool) => ({ ...tool, id: `tool:${tool.id}`, tool: tool.id }))];
  }

  function checkCode(code) {
    const { line, lines } = walking;
    const { product, own } = productFor(storage, code, everything(line, lines));
    if (!product) return { product: null, own };
    return { own, product: { ...product, isListed: lines.some((item) => item.id === product.id), isTaken: takenIds(loadCart(storage)).includes(product.id) } };
  }

  // Only when there is something to say: wrong, unknown or already in the cart.
  function scanResult(line, lines, code) {
    const { product: scanned, own } = checkCode(code);
    const list = currentPlan() ? 'plan' : 'lijst';
    const result = el('div', { className: 'scan-result', tabIndex: -1, role: 'status' });
    result.dataset.result = scanned?.isListed ? 'double' : scanned ? 'wrong' : 'unknown';
    const earlier = (isOwn) => ({ id: scanned.id, code, own: isOwn, before: lastId, from: Math.min(position, placeOf(scanned.id)) });
    const place = () => el('p', {}, 'Nu zoek je: ', el('strong', {}, line.name), `. Je vindt het in Gang ${line.aisle}, rek ${line.shelf}.`);
    if (scanned?.isListed) {
      result.append(el('h2', {}, 'Al in je mandje'), photoOf(scanned), el('p', {}, el('strong', {}, scanned.name)), place());
    } else {
      result.append(
        el('h2', {}, scanned ? 'Klopt niet' : 'Barcode niet herkend'),
        el('p', {}, scanned ? `Je scande: ${scanned.name}, ${euro(scanned.price).replace(' ', '\u00a0')}. Dit staat niet op je ${list}. Leg het terug.` : `Nummer ${code}. We kunnen dit product niet vergelijken met je ${list}.`),
        place(),
        ...(scanned ? [photoOf(line)] : []));
    }
    return [
      result,
      ...(!scanned && barcodeFrom(code) ? [chooseProduct(lines, code)] : []),
      scanButton('again', scanned ? 'btn-primary' : 'btn-secondary btn-solid', 'Scan opnieuw', () => showScan({ step: 'aim' }, '.scan-panel h2')),
      ...(scanned?.isListed ? [scanButton('undo', 'scan-cancel', 'Haal er weer uit', () => takeOut(earlier(false)))] : []),
      ...(own ? [scanButton('forget', 'scan-cancel', 'Dit is een ander product', () => {
        if (scanned?.isListed) return takeOut(earlier(true));
        rememberBarcode(storage, code);
        showCode(code);
      })] : []),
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
    const route = walkingOrder(lines);
    const inCart = new Set(takenIds(loadCart(storage)));
    index = route.findIndex((item, i) => i >= position && !inCart.has(item.id));
    if (index < 0) index = route.length;
    const line = route[index];
    finished = !line;
    walking = { line, lines };
    const count = route.filter((item) => inCart.has(item.id)).length;
    const counter = el('p', { className: 'route-progress' }, `${count} van ${route.length} in je mandje`);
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
      button.addEventListener('click', () => {
        lastId = line.id;
        added = null;
        advance();
      });
      const open = scanButton('open', 'btn-primary', 'Scan dit product', () => showScan({ step: 'aim' }, '.scan-panel h2'));
      const note = addedNote(lines);
      if (note.length) open.setAttribute('aria-describedby', 'route-added'); // the focus goes there, so it is read out
      top = [
        ...note,
        ...(count ? [] : [howTo()]),
        nextCard(line, route), open, button];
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
        emptyInStore(storage);
        position = 0;
        lastId = null;
        added = null;
        announceCart();
        render();
        root.querySelector('h1')?.focus();
      });
      const done = el('h2', { className: 'route-done', tabIndex: -1 }, 'Je lijst is klaar');
      if (added) done.setAttribute('aria-describedby', 'route-added');
      top = [
        ...addedNote(lines),
        done,
        el('p', {}, 'Je hebt alles gehad. ', count === route.length ? 'Alles staat in je mandje.' : `${count} van ${route.length} producten staan in je mandje.`),
        ...(count > 0 ? [checkout] : []), status, reset];
    }
    return [
      el('h1', { tabIndex: -1 }, 'Vind je producten'),
      progress,
      ...top,
      ...(line && scan ? [] : routeOverview(route, line, inCart)),
      ...(line && !scan && currentPlan() ? [back('instore-link')] : []),
    ];
  }

  const howTo = () => el('ol', { className: 'route-how' }, ...['Loop erheen', 'Pak het', 'Scan het'].map((step) => el('li', {}, step)));

  // Not while you scan: then there is one thing to do.
  function routeOverview(route, line, inCart) {
    const row = (item) => {
      const i = route.indexOf(item);
      const done = i < index || inCart.has(item.id);
      return current(i === index, el('li', { className: done ? 'is-done' : i === index ? 'is-now' : '' },
        photoOf(item),
        el('span', {}, item.name, ...(done ? [el('span', { className: 'visually-hidden' }, ' (gehad)')] : []), el('small', {}, `Rek ${item.shelf}`)),
        el('span', {}, `${item.quantity}×`)));
    };
    if (!line) storeView.show({ stops: route, done: route.length, current: -1, from: whereYouAre(route) });
    return [
      helpLink('Niet gevonden? Vraag hulp'),
      ...(line ? [] : [storeView.node]),
      el('p', { className: 'store-map-note' }, 'De kaart volgt je lijst, niet waar je echt staat.'),
      el('div', { className: 'route-list' }, ...stopsOf(route).map(({ aisle, lines }) => el('section', { className: 'route-aisle' },
        el('h3', {}, `Gang ${aisle} `, el('small', {}, products(lines.length))),
        el('ol', {}, ...lines.map(row))))),
    ];
  }

  function closeReader() {
    stopReader?.();
    stopReader = null;
  }

  function render() {
    closeReader();
    const plan = currentPlan();
    const { lines, total } = storeLines(storage, data);
    const onWay = ['#route', '#scan'].includes(window.location.hash);
    if (!plan && !lines.length && onWay) {
      root.replaceChildren(
        el('h1', { tabIndex: -1 }, 'Vind je producten'),
        el('p', {}, 'Je hebt nog geen lijst. Maak een klusplan of kies producten, dan tonen wij je de weg.'),
        link('klusplanner.html', 'btn-primary', 'Start een project'),
        link('producten.html', 'btn-secondary', 'Kies producten'));
      return;
    }
    if (!plan && !lines.length) {
      root.replaceChildren(
        el('h1', { tabIndex: -1 }, 'Toon je plan aan een expert'),
        el('p', {}, 'Je hebt nog geen klusplan op dit toestel.'),
        link('klusplanner.html', 'btn-primary', 'Maak je klusplan'));
      return;
    }
    if (!lines.length) {
      root.replaceChildren(
        el('h1', { tabIndex: -1 }, 'Je lijst is leeg'),
        el('p', {}, 'Je hebt geen materiaal in je bestelling.'),
        link('winkelmandje.html', 'btn-primary', 'Naar je winkelmandje'));
      return;
    }
    // Without a plan there is nothing to show an expert, only the products to walk past.
    root.replaceChildren(...(!plan || onWay ? routeScreen(lines) : expertScreen(plan, lines, total)));
  }

  applyLinkedProfile(document, storage, search);
  if (window.location.hash === '#scan') scan = { step: 'aim' };
  render();

  listeners.get(document)?.abort();
  const listener = new window.AbortController();
  listeners.set(document, listener);
  const { signal } = listener;
  window.addEventListener('pagehide', () => pauseScan(), { signal }); // the browser may show this page again as it was
  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#inhoud') return; // the skip link does not change the screen
    added = null;
    scan = window.location.hash === '#scan' ? { step: 'aim' } : null;
    if (finished && !['#route', '#scan'].includes(window.location.hash)) position = 0, lastId = null; // a finished route starts over next time
    render();
    root.querySelector('h1')?.focus();
  }, { signal });
  // The header buttons store the profile in their own handler first.
  document.addEventListener('click', (event) => {
    if (!event.target.closest?.('header button[data-profile]')) return;
    position = 0;
    lastId = null;
    scan = null;
    added = null;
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
