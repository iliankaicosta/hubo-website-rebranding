// Page "Mijn klusplan" (US-03.5): summary of the answers and the material list.
import { buildMaterials, levelPlan, formatMeters, areaLabel, patternOf, stepsFor, wallText } from './planner-logic.js';
import { loadPlan, openPlan, workId } from './plan-store.js';
import { findProfile, getStoredProfileId } from './profile.js';
import { createRoomPanel } from './panel.js';
import { attachWebglRoom } from './room-attach.js';
import { keepOnly } from './room-lifecycle.js';
import { START_YAW } from './room3d.js';
import { productPhoto, toolPhoto } from './product-photo.js';
import { toolsFor, toolCartId } from './tools-list.js';
import { resolveMyStore, setMyStore, STORE_CHANGED } from './my-store.js';
import { stockAt } from './store-stock.js';
import { openStatus } from './store-locator.js';
import { actionIcon, swapIcon } from './action-icons.js';
import { loadCart, saveCart, takenIds } from './cart-store.js';
import { cartTools, daysText, jobTools, planMaterials, removeLoose } from './cart-contents.js';
import { looseLines } from './loose-products.js';
import { MAX_RENT_DAYS, rentDays, setToolAmount } from './cart-amounts.js';
import { createStepper, DAYS } from './amount-stepper.js';
import { arrangedTools, missingEssentials, ownedTools, setOwned } from './owned-tools.js';
import { attachTraySheet } from './tray-sheet.js';
import { openAppointment } from './appointment.js';
import { openOrderCheck } from './order-check.js';
import { orderFrom, placeOrder } from './order.js';
import { STATUS, loadProjects, progressOf, progressBar } from './project-state.js';
import { springKeyframes, SPRING_MS } from './spring.js';
import { showPage } from './show-page.js';

const euro = (amount) => `€ ${amount.toFixed(2).replace('.', ',')}`;
const ON_LIST = 'Staat op je lijst';
const COLUMNS = ['Product', 'Aantal', 'Prijs'];
// Viewing angles of the finished room; without a yaw the room is seen from above.
const ANGLES = [
  { id: 'voor', label: 'Voor', yaw: START_YAW },
  { id: 'schuin', label: 'Schuin', yaw: -50 },
  { id: 'recht', label: 'Recht', yaw: 0 },
  { id: 'boven', label: 'Boven' },
];

// One profile listener per document, also when the page is started again.
const listeners = new WeakMap();

export async function initKlusplan({ document, data, storage, search = '', stores = [], roomLoader, navigate }) {
  const main = document.getElementById('inhoud');
  const exampleId = new URLSearchParams(search).get('voorbeeld');
  // "?project=<id>": the plan of one of your own projects; it becomes the plan you work on.
  const chosen = new URLSearchParams(search).get('project');
  if (chosen) openPlan(storage, chosen);
  // "?voorbeeld=<project>" shows the plan of an example job of the active profile, without saving it.
  function examplePlan() {
    const example = findProfile(data, getStoredProfileId(storage))?.projects.find((p) => p.projectId === exampleId);
    return example?.plan ? { project: exampleId, ...example.plan } : null;
  }

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }
  const plannerLink = (label) => el('p', {}, el('a', { href: 'klusplanner.html' }, label));

  // The chosen store (Wilrijk until the visitor picks another); null when the list of stores is not loaded.
  const myStore = () => (stores.length ? resolveMyStore(storage, data, stores) : null);
  const euroPer = (rent) => `${euro(rent.price)} per ${rent.per}`;

  function materialRow(line, storeId) {
    const stock = stockAt(line.stock, line.id, storeId);
    return el(
      'tr',
      {},
      el('td', {}, el('div', { className: 'plan-product' }, productPhoto(document, line.id),
        el('span', {}, el('span', { className: 'plan-product-name' }, line.name), el('span', { className: 'plan-stock' }, stock > 0 ? `${stock} op voorraad` : 'Niet op voorraad')))),
      el('td', {}, `${line.quantity}×`, ...(line.quantity === line.need ? [] : [' ', el('small', { className: 'plan-need' }, `plan: ${line.need}`)])),
      el('td', {}, euro(line.lineTotal))
    );
  }

  // The tool buttons further down show what is in the cart; refreshed when a tile is removed.
  let toolShows = [];

  // One small card in the tray: photo, name, amount and price. Tools can be taken out here, materials belong to the plan.
  function trayTile({ id, name, photo, amount, lineTotal, tool, loose, taken }) {
    const tile = el(
      'li',
      { className: `plan-tool-tile${tool || loose ? ' is-extra' : ''}${taken ? ' is-taken' : ''}`, title: name },
      photo,
      el('strong', { className: 'plan-product-name' }, name),
      el('span', { className: 'plan-tool-cost' }, ...(taken ? [actionIcon(document, 'check'), el('span', { className: 'visually-hidden' }, 'In je mandje. ')] : []), `${amount} · ${euro(lineTotal)}`)
    );
    tile.dataset.cartId = id;
    if (!tool && !loose) return tile;
    const remove = el('button', { type: 'button', className: 'plan-tool-remove', title: 'Verwijder' }, '×');
    remove.setAttribute('aria-label', `Verwijder ${name} van je lijst`);
    remove.addEventListener('click', () => {
      const cart = loadCart(storage);
      if (loose) removeLoose(storage, data, id);
      else saveCart(storage, { ids: cart.ids.filter((x) => x !== id), total: cart.total });
      document.dispatchEvent(new document.defaultView.CustomEvent('hubo-cart-changed'));
      // The tile is gone: keep the keyboard in the open cart, or at the tools.
      if (trayOpen) return main.querySelector('.tray-grip').focus({ preventScroll: true });
      const heading = main.querySelector('.plan-tools h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
    tile.append(remove);
    return tile;
  }

  let trayCounter = { before: '', now: '' }; // the counter text before and after the last change
  let traySheet = null;
  let trayOpen = false; // stays open when the tray is rebuilt
  // The tray sticks to the bottom of the screen along the materials and the tools, with the order button in it.
  // It holds the whole order of this page: the materials and the tools you chose. On a phone it opens with a swipe up.
  function trayBlock({ lines, loose, total }) {
    const items = [
      ...lines.filter((m) => m.quantity > 0).map((m) => ({ id: m.id, name: m.name, photo: productPhoto(document, m.id), amount: `${m.quantity}×`, lineTotal: m.lineTotal })),
      ...orderTools().map(({ id, tool, rent, days, quantity, lineTotal }) => ({ id, tool, name: rent ? `${tool.name} (huur)` : tool.name, photo: toolPhoto(document, tool.id), amount: rent ? daysText(days) : `${quantity}×`, lineTotal })),
      ...loose.map(({ id, name, quantity, lineTotal }) => ({ id, loose: true, name, photo: productPhoto(document, id), amount: `${quantity}×`, lineTotal })),
    ];
    const groups = [['Materiaal', items.filter((i) => !i.tool && !i.loose)], ['Gereedschap', items.filter((i) => i.tool)], ['Losse producten', items.filter((i) => i.loose)]];
    const taken = new Set(examplePlan() ? [] : takenIds(loadCart(storage)));
    trayCounter = { before: trayCounter.now, now: `${items.length} · ${euro(total)}` };
    if (!items.length) {
      trayOpen = false;
      return el('div', { className: 'plan-tray is-empty' });
    }
    // The cart page shows your own plan, so an example project has no link to it.
    const overview = examplePlan() ? [] : [el('a', { className: 'plan-tray-link', href: 'winkelmandje.html' }, 'Bekijk')];
    overview[0]?.setAttribute('aria-label', 'Bekijk je winkelmandje');
    const grip = el('button', { type: 'button', className: 'tray-grip' });
    grip.setAttribute('aria-controls', 'plan-tray-list');
    const list = el('ul', { id: 'plan-tray-list', className: 'plan-tool-tiles' }, ...groups.flatMap(([title, tiles]) => (tiles.length ? [el('li', { className: 'plan-tray-group' }, title), ...tiles.map((tile) => trayTile({ ...tile, taken: taken.has(tile.id) }))] : [])));
    const sheet = el('div', { className: 'plan-cart-tools' },
      grip,
      el('div', { className: 'plan-tray-head' }, el('h3', {}, 'Jouw lijst'), el('span', { className: 'plan-tray-count' }, trayCounter.now), ...overview),
      list,
      el('div', { className: 'plan-tray-actions' }, ...routeButton(), orderButton()),
      el('p', { className: 'plan-order-status', role: 'status' }));
    const tray = el('div', { className: 'plan-tray' }, sheet);
    traySheet = attachTraySheet({ tray, sheet, grip, list, open: trayOpen, onChange: (open) => { trayOpen = open; } });
    return tray;
  }
  // A new tray takes over the room and the scroll position of the old one.
  function replaceTray(price) {
    const old = main.querySelector('.plan-tray');
    const oldList = old?.querySelector('.plan-tool-tiles');
    traySheet?.detach();
    const tray = trayBlock(price);
    if (trayOpen && old) {
      tray.classList.add('is-raised');
      tray.style.setProperty('--tray-height', old.style.getPropertyValue('--tray-height'));
    }
    const { scrollLeft = 0, scrollTop = 0 } = oldList ?? {};
    old?.replaceWith(tray);
    const list = tray.querySelector('.plan-tool-tiles');
    if (!list) return;
    Object.assign(list, { scrollLeft, scrollTop });
    traySheet.markFit();
  }

  // A copy of the new tile travels from the tool you clicked to its place in the tray.
  function flyTo(from, id) {
    const tile = [...main.querySelectorAll('.plan-tool-tile')].find((node) => node.dataset.cartId === id);
    const win = document.defaultView;
    if (!tile) return;
    // Only the tray scrolls (sideways on a phone, down when it is full), never the page.
    const tray = tile.parentElement;
    tray.scrollLeft = tile.offsetLeft - tray.offsetLeft;
    tray.scrollTop = tile.offsetTop - tray.offsetTop;
    if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const to = tile.getBoundingClientRect();
    const ghost = tile.cloneNode(true);
    ghost.classList.add('plan-tool-ghost');
    ghost.setAttribute('aria-hidden', 'true');
    Object.assign(ghost.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px` });
    document.body.append(ghost);
    // A critically damped spring: no overshoot. The counter keeps its old number until the tile lands, then pulses.
    const flight = ghost.animate?.(springKeyframes({ dx: from.left - to.left, dy: from.top - to.top }), { duration: SPRING_MS, easing: 'linear' });
    if (!flight?.finished) return ghost.remove();
    const counter = main.querySelector('.plan-tray .plan-tray-count');
    if (counter && trayCounter.before) counter.textContent = trayCounter.before;
    flight.finished.finally(() => {
      ghost.remove();
      const landed = main.querySelector('.plan-tray .plan-tray-count');
      if (!landed) return;
      landed.textContent = trayCounter.now;
      landed.animate?.(springKeyframes({ dx: 0, dy: 0, scale: 1.18 }), { duration: SPRING_MS, easing: 'linear' });
    });
  }

  function storeChoice() {
    if (!stores.length) return [];
    const select = el('select', { className: 'plan-store-select', id: 'plan-store-select' },
      ...[...stores].sort((x, y) => x.name.localeCompare(y.name, 'nl')).map((st) => el('option', { value: st.id }, `HUBO ${st.name}`)));
    select.value = myStore()?.id ?? '';
    select.addEventListener('change', () => setMyStore(storage, select.value, document));
    return [el('p', { className: 'plan-store-pick' }, el('label', { htmlFor: 'plan-store-select' }, 'Winkel: '), el('span', { className: 'select-wrap' }, select), el('span', { className: 'plan-store-note' }, ' De voorraad hieronder is die van deze winkel.'))];
  }

  // In the tray, next to ordering: fetch everything yourself (feedback Ilian, 1 Jan). Only for your own plan, like the route itself.
  const routeButton = () => (examplePlan() ? [] : [el('a', { className: 'plan-tray-route btn-secondary', href: 'in-de-winkel.html#route' }, actionIcon(document, 'route'), el('span', {}, el('span', {}, 'Vind je producten'), ' ', el('span', {}, 'in de winkel')))]);

  // Demo: nothing is really ordered. The order is the cart: amounts the visitor changed there count here too.
  function orderButton() {
    const button = el('button', { type: 'button', className: 'plan-order btn-primary' }, 'Ik ga bestellen');
    button.addEventListener('click', () => {
      if (!missingEssentials(storage, view.plan).length) return sendOrder();
      openOrderCheck({ document, storage, plan: view.plan, doneText: 'Ik ga bestellen', anywayText: 'Toch bestellen', onDone: sendOrder, onAnyway: sendOrder, onClose: () => main.querySelector('.plan-order')?.focus({ preventScroll: true }) });
    });
    return button;
  }
  function sendOrder() {
    const { lines, loose, total } = currentPrice();
    const store = myStore();
    placeOrder({
      document, storage, store, navigate,
      order: orderFrom({ materials: lines, tools: orderTools(), loose, total, store, plan: view.plan, example: Boolean(examplePlan()) }),
      buttons: main.querySelectorAll('.plan-order'),
      statuses: main.querySelectorAll('.plan-order-status'),
    });
  }

  // An example project counts only the tools of its own job, not what you picked for another one.
  const orderTools = () => (examplePlan() ? jobTools(storage, view.plan) : cartTools(storage));

  // What the visitor pays now, the same everywhere on the page: amounts changed in the cart and the tools count too.
  // The materials of an example project are not in the cart, so it keeps the amounts of its plan.
  function currentPrice() {
    const lines = examplePlan() ? view.lines.map((line) => ({ ...line, need: line.quantity })) : planMaterials(storage, data, view.plan);
    const sum = (items) => Math.round(items.reduce((total, { lineTotal }) => total + lineTotal, 0) * 100) / 100;
    const loose = examplePlan() ? [] : looseLines(storage, data);
    return { lines, loose, materials: sum(lines), tools: sum(orderTools()), looseTotal: sum(loose), total: sum([...lines, ...orderTools(), ...loose]) };
  }

  function materialsSection({ lines, loose, materials, tools: toolsTotal, looseTotal, total }) {
    const subtotal = (name, amount) => el('tr', { className: 'plan-subtotal' }, el('th', { scope: 'row', colSpan: 2 }, name), el('td', {}, euro(amount)));
    const storeId = myStore()?.id;
    const tools = orderTools();
    return el(
      'section',
      { id: 'materiaal', className: 'plan-section plan-materials-section' },
      el('h2', {}, '1. Dit heb je nodig'),
      el('p', { className: 'plan-reason' }, 'Berekend op jouw maten.'),
      // Why your answers changed the list.
      ...view.reasons.map((why) => el('p', { className: 'plan-why' }, why)),
      // The walking route is for in the store, on a phone. It is the route of your own plan.
      ...(examplePlan() ? [] : [el('a', { className: 'plan-route-link btn-secondary btn-solid', href: 'in-de-winkel.html#route' }, 'Vind je producten in de winkel')]),
      ...storeChoice(),
      el(
        'table',
        { className: 'plan-materials' },
        el('thead', {}, el('tr', {}, ...COLUMNS.map((name) => el('th', { scope: 'col' }, name)))),
        el('tbody', {}, ...lines.map((line) => materialRow(line, storeId))),
        el('tfoot', {}, ...(tools.length || loose.length ? [subtotal('Materiaal', materials)] : []), ...(tools.length ? [subtotal('Gereedschap', toolsTotal)] : []), ...(loose.length ? [subtotal('Losse producten', looseTotal)] : []), el('tr', { className: 'plan-total' }, el('th', { scope: 'row', colSpan: 2 }, tools.length && !loose.length ? 'Totaal (materiaal en gereedschap)' : 'Totaal'), el('td', {}, euro(total))))
      ),
      ...(lines.some((line) => line.quantity !== line.need) ? [el('p', { className: 'plan-order-note' }, `Je paste aantallen aan in je winkelmandje. Je bestelt voor ${euro(total)}.`)] : [])
    );
  }

  function toolItem(job, t) {
    const actionButton = (className) => el('button', { type: 'button', className: `tool-action ${className}` }, swapIcon(document, 'plus', 'check'), el('span', { className: 'tool-action-text' }));
    const have = el('button', { type: 'button', className: 'tool-have' }, actionIcon(document, 'check'), 'Heb ik al');
    have.setAttribute('aria-label', `Heb ik al: ${t.name}`);
    // A small tool is bought; a big one can be rented or bought, each with its own cart button.
    const cartButton = actionButton('tool-cart');
    const rentButton = t.big ? actionButton('tool-cart-rent') : null;
    const showHave = () => {
      const on = ownedTools(storage, job).has(t.id);
      have.setAttribute('aria-pressed', String(on));
      cartButton.disabled = on;
      if (rentButton) rentButton.disabled = on;
    };
    const shows = [];
    const showAll = () => shows.forEach((f) => f());
    const cartToggle = (button, rent, addLabel, inLabel = ON_LIST) => {
      const show = () => {
        const on = loadCart(storage).ids.includes(toolCartId(t.id, rent));
        button.setAttribute('aria-pressed', String(on));
        const label = on ? inLabel : addLabel;
        button.querySelector('.tool-action-text').textContent = label;
        button.setAttribute('aria-label', `${label}: ${t.name}`);
        button.title = on ? 'Klik om van je lijst te halen' : '';
      };
      button.addEventListener('click', () => {
        const cart = loadCart(storage);
        const id = toolCartId(t.id, rent);
        // Buying and renting the same tool exclude each other.
        const other = toolCartId(t.id, !rent);
        const ids = cart.ids.includes(id) ? cart.ids.filter((x) => x !== id) : [...cart.ids.filter((x) => x !== other), id];
        saveCart(storage, { ids, total: cart.total });
        showAll();
        const added = ids.includes(id);
        const from = added ? button.closest('li').getBoundingClientRect() : null;
        document.dispatchEvent(new document.defaultView.CustomEvent('hubo-cart-changed'));
        // One pulse says: it is in.
        button.classList.toggle('is-confirmed', added);
        if (added) flyTo(from, id);
      });
      shows.push(show);
      toolShows.push(show);
      show();
    };
    cartToggle(cartButton, false, t.big ? 'Koop' : 'Op mijn lijst');
    if (rentButton) cartToggle(rentButton, true, 'Huur', 'Huur staat op je lijst');
    have.addEventListener('click', () => {
      const on = !ownedTools(storage, job).has(t.id);
      setOwned(storage, job, t.id, on);
      // What you have, you do not pay for.
      const cart = loadCart(storage);
      const ids = cart.ids.filter((id) => id !== toolCartId(t.id) && id !== toolCartId(t.id, true));
      if (on && ids.length < cart.ids.length) saveCart(storage, { ids, total: cart.total });
      document.dispatchEvent(new document.defaultView.CustomEvent('hubo-cart-changed'));
    });
    toolShows.push(showHave);
    showHave();
    // An essential tool says so until it is in the cart or at home.
    const open = t.priority === 'essentieel' ? el('span', { className: 'tool-open' }, 'Nog te kiezen') : null;
    if (open) {
      const showOpen = () => { open.hidden = arrangedTools(storage, job).has(t.id); };
      toolShows.push(showOpen);
      showOpen();
    }
    // How many days you rent it, as long as it is rented.
    const rentId = toolCartId(t.id, true);
    const stepper = t.rent && createStepper(document, t.name, (n) => {
      setToolAmount(storage, rentId, n);
      document.dispatchEvent(new document.defaultView.CustomEvent('hubo-cart-changed'));
    }, { max: MAX_RENT_DAYS, unit: DAYS });
    const daysNote = el('span', { className: 'tool-days-note' });
    const days = stepper && el('div', { className: 'tool-days' }, stepper.node, daysNote);
    if (days) {
      const showDays = () => {
        const n = rentDays(storage, rentId);
        days.hidden = !loadCart(storage).ids.includes(rentId);
        stepper.show(n);
        daysNote.textContent = `${daysText(n)} · ${euro(n * t.rent.price)}`;
      };
      toolShows.push(showDays);
      showDays();
    }
    const link = (className, href, text, label) => {
      const a = el('a', { className, href }, text);
      if (label) {
        a.target = '_blank';
        a.rel = 'noopener';
        a.setAttribute('aria-label', label);
      }
      return a;
    };
    return el(
      'li',
      { className: `tool-item${t.big ? ' is-big' : ''}` },
      toolPhoto(document, t.id),
      el('div', { className: 'tool-text' },
        el('strong', { className: 'tool-name' }, t.name), ...(open ? [' ', open] : []),
        el('p', { className: 'tool-why' }, t.why),
        el('p', { className: 'tool-price' }, t.big ? `Kopen ${euro(t.price)} · Huren ${euroPer(t.rent)}` : euro(t.price))),
      el('div', { className: 'tool-actions' }, ...(rentButton ? [rentButton, days] : []), cartButton, have),
      ...(t.big
        ? [el('div', { className: 'tool-buttons' },
            link('tool-rent', 'https://www.hubo.be/nl/diensten/diensten-in-de-winkel/verhuurservice/', 'Huur bij HUBO', `Huur ${t.name} bij HUBO (opent in nieuw tabblad)`),
            link('tool-borrow', 'winkel.html#kluspartners', 'Leen bij een partner'))]
        : [])
    );
  }

  function toolsSection(plan, level) {
    const tools = toolsFor(plan.project, level);
    const essential = tools.filter((t) => t.priority === 'essentieel');
    const handy = tools.filter((t) => t.priority !== 'essentieel');
    const list = (items) => el('ul', { className: 'tool-list' }, ...items.map((t) => toolItem(plan.project, t)));
    const count = el('p', { className: 'essentials-count', role: 'status' });
    const showCount = () => {
      const arranged = arrangedTools(storage, plan.project);
      const ready = essential.filter((t) => arranged.has(t.id)).length;
      const text = `${ready} van ${essential.length} geregeld`;
      if (count.textContent !== text) count.textContent = text;
      count.classList.toggle('is-complete', ready === essential.length);
    };
    toolShows.push(showCount);
    showCount();
    return el(
      'section',
      { id: 'gereedschap', className: 'plan-section plan-tools' },
      el('h2', {}, 'Gereedschap en werkmateriaal'),
      el('p', {}, `Dit heb je nodig om de klus goed uit te voeren, voor niveau ${level.toLowerCase()}. Zet op je lijst wat je nog niet hebt; grote machines kun je per dag huren of lenen.`),
      ...(essential.length ? [el('div', { className: 'tool-essentials' },
        el('div', { className: 'essentials-head' }, el('h3', {}, 'Essentieel'), count),
        el('p', { className: 'essentials-why' }, 'Zonder deze stukken lukt de klus niet goed. Kies bij elk: op je lijst, of je hebt het al.'),
        list(essential))] : []),
      ...(handy.length ? [el('h3', {}, 'Handig om te hebben'), list(handy)] : [])
    );
  }

  // Status of the job in one line, from the same data and storage as "Mijn projecten"; cost and leftovers are there.
  function statusSection(plan, advisor) {
    const item = loadProjects(data, storage).find((p) => p.id === workId(plan));
    if (!item) return null;
    const [key, label] = STATUS[item.status] ?? STATUS.lopend;
    const progress = progressOf(item);
    const node = el(
      'section',
      { className: 'plan-status' },
      el('p', { className: 'plan-status-line' },
        el('strong', { className: 'plan-status-value' }, label), ' ',
        progressBar(document, 'project-bar', 'Voortgang van deze klus', progress),
        el('span', {}, `${progress}%`), ' ',
        el('a', { href: 'mijn-projecten.html' }, 'Mijn projecten')),
      ...(item.status === 'vastgelopen'
        ? [el('p', { className: 'plan-stuck-reason' }, item.stuckReason), appointmentButton('project-help', 'Vraag hulp van een expert', advisor)]
        : [])
    );
    node.setAttribute('aria-label', 'Status van deze klus');
    node.dataset.status = key;
    return node;
  }

  // The finished room with buttons to look at it from four angles.
  let pendingRoom = null;
  function visual(plan) {
    const panel = createRoomPanel(document, { final: true, color: plan.color });
    panel.setRoom(plan.room);
    panel.update(formatMeters(plan.width), formatMeters(plan.height), plan.project);
    panel.setPattern(patternOf(plan.answer4));
    panel.setFinish(plan.answer4);
    const angles = el('div', { className: 'plan-angles', role: 'group' });
    angles.setAttribute('aria-label', 'Hoek');
    const show = (angle) => {
      panel.element.toggleAttribute('data-top', angle.yaw === undefined);
      panel.setTop(angle.yaw === undefined);
      panel.turnTo(angle.yaw ?? 0); // from above the room is seen straight, not turned
      [...angles.children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.angle === angle.id)));
    };
    for (const angle of ANGLES) {
      const button = el('button', { type: 'button' }, angle.label);
      button.dataset.angle = angle.id;
      button.addEventListener('click', () => show(angle));
      angles.append(button);
    }
    show(ANGLES[0]);
    // The realistic 3D room (the same as in the planner, with the furniture of this profile); the CSS room is the fallback.
    // The finished room has no furniture panel, so there is no host for it.
    pendingRoom = () => attachWebglRoom(document.defaultView, search, panel, null, { pageScroll: true, ...(roomLoader ? { load: roomLoader } : {}) });
    return el('div', { className: 'plan-visual' }, angles, panel.element);
  }

  const priceNote = (price) => {
    const wall = wallText(view.plan.project, view.plan);
    const material = wall ? `Materiaal voor ${wall}` : 'Materiaal';
    return price.tools ? `${material} ${euro(price.materials)} · gereedschap ${euro(price.tools)}` : `${material}, zonder gereedschap`;
  };

  function side(price, advisor) {
    return el(
      'aside',
      { className: 'plan-side' },
      el('p', { className: 'plan-price' }, el('span', {}, 'Richtprijs: '), el('strong', {}, euro(price.total))),
      el('p', { className: 'plan-price-note' }, priceNote(price)),
      // An example job is not saved, only your own plan is.
      ...(examplePlan() ? [] : [el('p', { className: 'plan-saved' }, 'Bewaard op dit toestel')]),
      el(
        'div',
        { className: 'plan-actions' },
        el('a', { className: 'plan-instore btn-secondary btn-solid', href: 'in-de-winkel.html' }, 'Toon in de winkel')
      ),
      el(
        'div',
        { className: 'planner-advisor' },
        el('img', { src: advisor.image.src, alt: advisor.image.alt }),
        el('p', { className: 'advisor-bubble' }, `Hoi, ik ben ${advisor.name}. Je klusplan staat klaar. Twijfel je over iets? Kom langs, ik help je graag.`)
      ),
      appointmentButton('plan-ask btn-secondary btn-solid', 'Vraag advies', advisor)
    );
  }

  function stepsSection(steps, level, advisor) {
    const block = (className, summary, ...body) => el('details', { className }, el('summary', {}, summary), ...body);
    const content =
      level === 'Gevorderd'
        ? [block('plan-steps-short', 'Alle stappen op een rij', el('ol', {}, ...steps.map((s) => el('li', {}, s.title))))]
        : steps.map((s, i) =>
            block(
              'plan-step',
              `Stap ${i + 1}: ${s.title}`,
              ...(level === 'Gemiddeld'
                ? [el('p', {}, s.short)]
                : [el('p', {}, s.explanation), el('p', { className: 'plan-tip' }, el('strong', {}, `Tip van ${advisor.name}: `), s.tip)])
            )
          );
    return el('section', { id: 'stappen', className: 'plan-section plan-steps' }, el('h2', {}, '2. Zo pak je het aan'), ...content);
  }

  // Opens the appointment window on this page, with the advisor of this job.
  function appointmentButton(className, label, advisor) {
    const node = el('button', { type: 'button', className }, label);
    node.setAttribute('aria-haspopup', 'dialog');
    node.addEventListener('click', () => openAppointment({ document, data, advisor, store: myStore(), opener: node }));
    return node;
  }

  function helpSection(advisor) {
    return el(
      'section',
      { className: 'plan-section plan-help' },
      el('h2', {}, '3. Doe het niet alleen'),
      el(
        'div',
        { className: 'plan-cards' },
        el(
          'div',
          { className: 'plan-card' },
          el('img', { src: advisor.image.src, alt: advisor.image.alt }),
          el('h3', {}, `Praat met ${advisor.name}`),
          el('p', {}, `${advisor.expertise}, in jouw winkel.`),
          appointmentButton('btn-secondary btn-solid', 'Plan een afspraak', advisor)
        )
      )
    );
  }

  // The chosen store from the list of stores; without that list the store of the advisor (example data).
  function storeSection(fallback) {
    const mine = myStore();
    const lines = mine
      ? [el('h3', {}, `HUBO ${mine.name}`), el('p', {}, `${mine.street}, ${mine.postalCode} ${mine.city}`), el('p', {}, openStatus(mine, new Date()).label)]
      : [el('h3', {}, fallback.name), el('p', {}, fallback.address), el('p', {}, fallback.openingHours)];
    return el('section', { className: 'plan-section plan-store' }, el('h2', {}, '4. Haal het op'), ...lines);
  }

  // The parts that depend on the store and the cart are rebuilt alone, so the rest of the page keeps its place.
  let view = null;
  function refreshParts() {
    if (!view) return;
    toolShows.forEach((show) => show());
    const price = currentPrice();
    const hadFocus = document.activeElement?.classList?.contains('plan-store-select');
    main.querySelector('.plan-materials-section')?.replaceWith(materialsSection(price));
    main.querySelector('.plan-price strong').textContent = euro(price.total);
    main.querySelector('.plan-price-note').textContent = priceNote(price);
    main.querySelector('.plan-store')?.replaceWith(storeSection(view.store));
    replaceTray(price);
    if (hadFocus) main.querySelector('.plan-store-select')?.focus();
  }

  // A small table of contents that stays on screen on a phone; it marks the part you are reading.
  const PARTS = [['materiaal', 'Materiaal'], ['gereedschap', 'Gereedschap'], ['stappen', 'Stappen']];
  function contents() {
    const nav = el('nav', { className: 'plan-toc' }, ...PARTS.map(([id, label]) => el('a', { href: `#${id}` }, label)));
    nav.setAttribute('aria-label', 'Op deze pagina');
    return nav;
  }
  function markPart() {
    const nav = main.querySelector('.plan-toc');
    if (!nav) return;
    const line = nav.getBoundingClientRect().bottom + 60; // a part counts once its title is just under the contents
    const current = PARTS.filter(([id]) => document.getElementById(id)?.getBoundingClientRect().top <= line).at(-1)?.[0];
    for (const link of nav.children) {
      if (link.getAttribute('href') === `#${current}`) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  function planContent(plan, editHref) {
    const project = data.projects.find((p) => p.id === plan.project);
    const advisor = data.advisors.find((a) => a.id === project.advisorId);
    const store = data.stores.find((s) => s.id === advisor.storeId);
    const { lines, areaM2, reasons } = buildMaterials(plan.project, plan.width, plan.height, data, plan.level, plan.room, plan);
    view = { plan, lines, reasons, store };
    const price = currentPrice();
    const level = plan.level || 'Beginner';
    const chips = [plan.title, areaLabel(plan.project, areaM2), plan.answer3, plan.answer4, level, plan.level && levelPlan(plan.project, plan.level).time].filter(Boolean);
    return [
      el('h1', {}, `Jouw klusplan: ${project.name.replace(/^Een /, '').toLowerCase()}`),
      el('ul', { className: 'plan-chips' }, ...chips.map((chip) => el('li', {}, chip))),
      el('p', { className: 'plan-edit' }, el('a', { href: editHref }, 'Wijzig mijn antwoorden')),
      ...[statusSection(plan, advisor)].filter(Boolean),
      el('div', { className: 'plan-overview' }, visual(plan), side(price, advisor)),
      contents(),
      el('div', { className: 'plan-shop' }, materialsSection(price), toolsSection(plan, level), trayBlock(price)),
      stepsSection(stepsFor(project, plan), level, advisor),
      helpSection(advisor),
      storeSection(store),
      plannerLink('Terug naar de klusplanner'),
    ];
  }

  function render() {
    const example = examplePlan();
    const plan = example ?? loadPlan(storage);
    view = null;
    toolShows = [];
    traySheet?.detach();
    trayOpen = false;
    pendingRoom = null;
    keepOnly(null); // a room of an earlier start (a profile switch) is cleaned up
    main.replaceChildren(
      ...(plan
        ? planContent(plan, example ? `klusplanner.html?hervat=${exampleId}` : 'klusplanner.html?wijzig=1')
        : [el('h1', {}, 'Mijn klusplan'), el('p', {}, 'Je hebt nog geen klusplan.'), plannerLink('Maak je klusplan in de klusplanner')])
    );
    pendingRoom?.(); // the room panel is in the page now: start the 3D room
  }

  render();
  listeners.get(document)?.abort();
  const listener = new document.defaultView.AbortController();
  listeners.set(document, listener);
  // Runs after the profile menu's own handler on the button, so the new profile is already stored.
  document.addEventListener('click', (event) => {
    if (event.target.closest?.('button[data-profile]')) render();
  }, { signal: listener.signal });
  document.defaultView.addEventListener('scroll', markPart, { passive: true, signal: listener.signal });
  document.addEventListener('hubo-cart-changed', refreshParts, { signal: listener.signal });
  document.addEventListener(STORE_CHANGED, refreshParts, { signal: listener.signal });
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="klusplan"]')) {
  let storage = { getItem: () => null };
  try { storage = window.localStorage; } catch { /* storage blocked: there is no saved plan */ }
  fetch('data/mockdata.json')
    .then((response) => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    })
    .then(async (data) => {
      // The list of stores is extra: without it the page works with the example store of the advisor.
      const stores = await fetch('data/stores.json').then((r) => (r.ok ? r.json() : [])).catch(() => []);
      await initKlusplan({ document, data, storage, search: window.location.search, stores });
      // The parts are made by this script, so a link such as klusplan.html#stappen has to wait for them.
      if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    })
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'Je klusplan kan nu niet laden. Probeer het later opnieuw of vraag een adviseur.' })
      );
    })
    .finally(() => showPage(document));
}
