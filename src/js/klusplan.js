// Page "Mijn klusplan" (US-03.5): summary of the answers and the material list.
import { buildMaterials, levelPlan, materialReason, formatMeters } from './planner-logic.js';
import { loadPlan } from './plan-store.js';
import { findProfile, getStoredProfileId } from './profile.js';
import { createRoomPanel } from './panel.js';
import { attachWebglRoom } from './room-attach.js';
import { keepOnly } from './room-lifecycle.js';
import { START_YAW } from './room3d.js';
import { productPhoto, toolPhoto, TOOL_PHOTO_CREDIT } from './product-photo.js';
import { toolsFor, toolCartId } from './tools-list.js';
import { resolveMyStore, setMyStore, STORE_CHANGED } from './my-store.js';
import { stockAt } from './store-stock.js';
import { openStatus } from './store-locator.js';
import { actionIcon, swapIcon } from './action-icons.js';
import { loadCart, saveCart } from './cart-store.js';
import { cartTools as toolsInCart, planMaterials } from './cart-contents.js';
import { confirmButton } from './confirm-button.js';
import { STATUS, loadProjects, progressOf, progressBar } from './project-state.js';
import { springKeyframes, SPRING_MS } from './spring.js';

const euro = (amount) => `€ ${amount.toFixed(2).replace('.', ',')}`;
const IN_CART = 'Zit in mandje';
const COLUMNS = ['Product', 'Aantal', 'Prijs'];
const TOOL_STOCK = 12; // example stock of a tool in the default store
// Viewing angles of the finished room; without a yaw the room is seen from above.
const ANGLES = [
  { id: 'voor', label: 'Voor', yaw: START_YAW },
  { id: 'schuin', label: 'Schuin', yaw: -50 },
  { id: 'recht', label: 'Recht', yaw: 0 },
  { id: 'boven', label: 'Boven' },
];

// One profile listener per document, also when the page is started again.
const listeners = new WeakMap();

export async function initKlusplan({ document, data, storage, search = '', stores = [], roomLoader }) {
  const main = document.getElementById('inhoud');
  const exampleId = new URLSearchParams(search).get('voorbeeld');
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

  // Tools the visitor put in the cart, with the way they chose: buy or rent.
  function cartTools() {
    return toolsInCart(storage);
  }

  // The tool buttons further down show what is in the cart; refreshed when a tile is removed.
  let toolShows = [];

  function toolTile({ tool, rent, quantity, lineTotal }, storeId) {
    const id = toolCartId(tool.id, rent);
    const remove = el('button', { type: 'button', className: 'plan-tool-remove', title: 'Verwijder' }, '×');
    remove.setAttribute('aria-label', `Verwijder ${tool.name} uit je mandje`);
    remove.addEventListener('click', () => {
      const cart = loadCart(storage);
      saveCart(storage, { ids: cart.ids.filter((x) => x !== id), total: cart.total });
      document.dispatchEvent(new document.defaultView.CustomEvent('hubo-cart-changed'));
      // The tile is gone: keep the keyboard at its section.
      const heading = main.querySelector('.plan-tools h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
    const tile = el(
      'li',
      { className: `plan-tool-tile${rent ? ' is-rent' : ''}` },
      toolPhoto(document, tool.id),
      el('strong', { className: 'plan-product-name' }, tool.name),
      el('span', { className: 'plan-tool-kind' }, rent ? 'Gereedschap: huren' : `Gereedschap: kopen${quantity > 1 ? ` (${quantity}×)` : ''}`),
      el('strong', { className: 'plan-tool-cost' }, rent ? euroPer(tool.rent) : euro(lineTotal)),
      el('span', { className: 'plan-tool-where' }, `${rent ? 'Balie' : 'Gang 7'} · voorraad ${Math.max(0, stockAt(TOOL_STOCK, tool.id, storeId))}`),
      remove
    );
    tile.dataset.cartId = id;
    return tile;
  }

  let trayCounter = { before: '', now: '' }; // the counter text before and after the last change
  // The tray sticks to the bottom of the screen while you pick tools, so the page never jumps.
  function trayBlock() {
    const tools = cartTools();
    const storeId = myStore()?.id;
    const sum = tools.reduce((total, { lineTotal }) => total + lineTotal, 0);
    const overview = el('a', { className: 'plan-tray-link' }, 'Naar je winkelmandje');
    trayCounter = { before: trayCounter.now, now: `${tools.length} · ${euro(sum)}` };
    overview.setAttribute('href', 'winkelmandje.html');
    return el('div', { className: `plan-tray${tools.length ? '' : ' is-empty'}` },
      ...(tools.length ? [el('div', { className: 'plan-cart-tools' },
        el('div', { className: 'plan-tray-head' }, el('h3', {}, 'Gereedschap in je mandje'), el('span', { className: 'plan-tray-count' }, trayCounter.now), overview),
        el('ul', { className: 'plan-tool-tiles' }, ...tools.map((entry) => toolTile(entry, storeId))))] : []));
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

  // Demo: nothing is really ordered; the button shows what would happen.
  // The order is the cart: amounts the visitor changed there count here too.
  function orderBlock(amount, changed) {
    const status = el('p', { className: 'plan-order-status', role: 'status' });
    const button = el('button', { type: 'button', className: 'plan-order btn-primary' }, 'Ik ga bestellen');
    button.disabled = amount === 0;
    button.addEventListener('click', () => {
      confirmButton(button, 'Besteld');
      const store = myStore();
      status.textContent = `Je bestelling van ${euro(amount)} staat klaar om af te halen${store ? ` in HUBO ${store.name}` : ' in de winkel'}. Dit is een demo: er wordt niets echt besteld of betaald.`;
    });
    const note = changed ? [el('p', { className: 'plan-order-note' }, `Je paste aantallen aan in je winkelmandje. Je bestelt voor ${euro(amount)}.`)] : [];
    return el('div', { className: 'plan-order-block' }, ...note, button, status);
  }

  // The tools in the cart belong to your own plan, not to an example project.
  const orderTools = () => (examplePlan() ? [] : cartTools());

  // What the visitor pays now, the same everywhere on the page: amounts changed in the cart and the tools count too.
  // An example project is not in the cart, so it keeps the amounts of its plan.
  function currentPrice() {
    const lines = examplePlan() ? view.lines.map((line) => ({ ...line, need: line.quantity })) : planMaterials(storage, data, view.plan);
    const sum = (items) => Math.round(items.reduce((total, { lineTotal }) => total + lineTotal, 0) * 100) / 100;
    const [materials, tools] = [sum(lines), sum(orderTools())];
    return { lines, materials, tools, total: sum([{ lineTotal: materials }, { lineTotal: tools }]) };
  }

  function materialsSection({ lines, materials, tools: toolsTotal, total }) {
    const subtotal = (name, amount) => el('tr', { className: 'plan-subtotal' }, el('th', { scope: 'row', colSpan: 2 }, name), el('td', {}, euro(amount)));
    const storeId = myStore()?.id;
    const tools = orderTools();
    return el(
      'section',
      { id: 'materiaal', className: 'plan-section plan-materials-section' },
      el('h2', {}, '1. Dit heb je nodig'),
      // Why this many: the calculation behind the main material.
      el('p', { className: 'plan-reason' }, el('strong', {}, 'Berekend op jouw maten.'), ` ${materialReason(view.plan)}`),
      el(
        'div',
        { className: 'plan-qr-row' },
        el('img', { className: 'plan-qr', src: `assets/images/qr-${getStoredProfileId(storage) ?? 'gast'}.svg`, alt: 'QR-code van je klusplan' }),
        el('p', {}, 'Scan met je gsm en neem je klusplan mee naar de winkel.')
      ),
      // On a phone there is nothing to scan: the route opens right here. The route is that of your own plan.
      ...(examplePlan() ? [] : [el('a', { className: 'plan-route-link btn-secondary', href: 'in-de-winkel.html#route' }, 'Start mijn looproute')]),
      ...storeChoice(),
      ...(tools.some((x) => x.rent) ? [el('p', { className: 'plan-rent-note' }, 'Een huurprijs telt één keer (voor één periode) mee in het totaal.')] : []),
      el(
        'table',
        { className: 'plan-materials' },
        el('thead', {}, el('tr', {}, ...COLUMNS.map((name) => el('th', { scope: 'col' }, name)))),
        el('tbody', {}, ...lines.map((line) => materialRow(line, storeId))),
        el('tfoot', {}, ...(tools.length ? [subtotal('Materiaal', materials), subtotal('Gereedschap', toolsTotal)] : []), el('tr', { className: 'plan-total' }, el('th', { scope: 'row', colSpan: 2 }, tools.length ? 'Totaal (materiaal en gereedschap)' : 'Totaal'), el('td', {}, euro(total))))
      ),
      orderBlock(total, lines.some((line) => line.quantity !== line.need))
    );
  }

  // "Heb ik al" ticks, kept per profile and job.
  const toolsKey = (job) => `hubo-tools:${getStoredProfileId(storage) ?? 'gast'}:${job}`;
  function ownedTools(job) {
    try {
      const ids = JSON.parse(storage.getItem(toolsKey(job)));
      return new Set(Array.isArray(ids) ? ids : []);
    } catch {
      return new Set();
    }
  }
  function saveOwnedTools(job, owned) {
    try { storage.setItem(toolsKey(job), JSON.stringify([...owned])); } catch { /* storage blocked: the tick lasts until the page reloads */ }
  }

  function toolItem(job, t, owned) {
    const actionButton = (className) => el('button', { type: 'button', className: `tool-action ${className}` }, swapIcon(document, 'cart', 'check'), el('span', { className: 'tool-action-text' }));
    const have = el('button', { type: 'button', className: 'tool-have' }, actionIcon(document, 'check'), 'Heb ik al');
    have.setAttribute('aria-label', `Heb ik al: ${t.name}`);
    // A small tool is bought; a big one can be rented or bought, each with its own cart button.
    const cartButton = actionButton('tool-cart');
    const rentButton = t.big ? actionButton('tool-cart-rent') : null;
    const showHave = () => {
      const on = owned.has(t.id);
      have.setAttribute('aria-pressed', String(on));
      cartButton.disabled = on;
      if (rentButton) rentButton.disabled = on;
    };
    const shows = [];
    const showAll = () => shows.forEach((f) => f());
    const cartToggle = (button, rent, addLabel) => {
      const show = () => {
        const on = loadCart(storage).ids.includes(toolCartId(t.id, rent));
        button.setAttribute('aria-pressed', String(on));
        const label = on ? IN_CART : addLabel;
        button.querySelector('.tool-action-text').textContent = label;
        button.setAttribute('aria-label', `${label}: ${t.name}`);
        button.title = on ? 'Klik om uit je mandje te halen' : '';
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
    cartToggle(cartButton, false, t.big ? 'Koop in mandje' : 'In mandje');
    if (rentButton) cartToggle(rentButton, true, 'Huur in mandje');
    have.addEventListener('click', () => {
      if (owned.has(t.id)) owned.delete(t.id);
      else owned.add(t.id);
      saveOwnedTools(job, owned);
      showHave();
    });
    showHave();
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
        el('strong', { className: 'tool-name' }, t.name),
        ...(t.big ? [el('span', { className: 'tool-badge' }, 'Groot gereedschap: huren of lenen')] : []),
        el('p', { className: 'tool-why' }, t.why),
        el('p', { className: 'tool-price' }, t.big ? `Kopen ${euro(t.price)} · Huren ${euroPer(t.rent)}` : euro(t.price))),
      el('div', { className: 'tool-actions' }, ...(rentButton ? [rentButton] : []), cartButton, have),
      ...(t.big
        ? [el('div', { className: 'tool-buttons' },
            link('tool-rent', 'https://www.hubo.be/nl/diensten/diensten-in-de-winkel/verhuurservice/', 'Huur bij HUBO', `Huur ${t.name} bij HUBO (opent in nieuw tabblad)`),
            link('tool-borrow', 'winkel.html#kluspartners', 'Leen bij een partner'))]
        : [])
    );
  }

  function toolsSection(plan, level) {
    const tools = toolsFor(plan.project, level);
    const owned = ownedTools(plan.project);
    const list = (items, group) => {
      const ul = el('ul', { className: 'tool-list' }, ...items.map((t) => toolItem(plan.project, t, owned)));
      if (group) ul.dataset.group = group;
      return ul;
    };
    const group = (items, title, key) => (items.length ? [el('h3', {}, title), list(items, key)] : []);
    const buy = tools.filter((t) => !t.rentable);
    return el(
      'section',
      { id: 'gereedschap', className: 'plan-section plan-tools' },
      el('h2', {}, 'Gereedschap en werkmateriaal'),
      el('p', {}, `Dit heb je nodig om de klus goed uit te voeren, voor niveau ${level.toLowerCase()}. Leg in je mandje wat je nog niet hebt; grote machines huur of leen je voor een dag.`),
      ...group(tools.filter((t) => t.rentable), 'Huren of lenen', 'huren'),
      ...group(buy.filter((t) => t.priority === 'essentieel'), 'Essentieel'),
      ...group(buy.filter((t) => t.priority === 'nice'), 'Nice to have'),
      el('p', { className: 'photo-credit' }, TOOL_PHOTO_CREDIT),
      trayBlock()
    );
  }

  // Status of the job in one line, from the same data and storage as "Mijn projecten"; cost and leftovers are there.
  function statusSection(plan) {
    const item = loadProjects(data, storage).find((p) => p.projectId === plan.project);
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
        el('a', { href: 'mijn-projecten.html' }, 'Bekijk in Mijn projecten')),
      ...(item.status === 'vastgelopen'
        ? [el('p', { className: 'plan-stuck-reason' }, item.stuckReason), el('a', { href: 'winkel.html', className: 'project-help' }, 'Vraag hulp van een expert')]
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
    panel.update(formatMeters(plan.width), formatMeters(plan.height), plan.project);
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

  const priceNote = (price) => (price.tools ? `Materiaal ${euro(price.materials)} · gereedschap ${euro(price.tools)}` : 'Materiaal, zonder gereedschap');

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
        el('a', { className: 'plan-instore btn-secondary', href: 'in-de-winkel.html' }, 'Toon in de winkel'),
        el('a', { href: 'winkel.html', className: 'btn-secondary' }, 'Vraag advies of vakman')
      ),
      el(
        'div',
        { className: 'planner-advisor' },
        el('img', { src: advisor.image.src, alt: advisor.image.alt }),
        el('p', { className: 'advisor-bubble' }, `${advisor.name} zegt: je klusplan staat klaar. Twijfel je over iets? Kom langs, ik help je graag.`)
      )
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
          el('a', { href: 'winkel.html', className: 'btn-secondary' }, 'Plan een afspraak')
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
    main.querySelector('.plan-tray')?.replaceWith(trayBlock());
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
    const { lines, areaM2 } = buildMaterials(plan.project, plan.width, plan.height, data, plan.level);
    view = { plan, lines, store };
    const price = currentPrice();
    const level = plan.level || 'Beginner';
    const chips = [`${areaM2.toFixed(1).replace('.', ',')} m²`, plan.answer3, plan.answer4, level, plan.level && levelPlan(plan.project, plan.level).time].filter(Boolean);
    return [
      el('h1', {}, `Jouw klusplan: ${project.name.replace(/^Een /, '').toLowerCase()}`),
      el('ul', { className: 'plan-chips' }, ...chips.map((chip) => el('li', {}, chip))),
      el('p', { className: 'plan-edit' }, el('a', { href: editHref }, 'Wijzig mijn antwoorden')),
      ...[statusSection(plan)].filter(Boolean),
      el('div', { className: 'plan-overview' }, visual(plan), side(price, advisor)),
      contents(),
      materialsSection(price),
      toolsSection(plan, level),
      stepsSection(project.steps, level, advisor),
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
      return initKlusplan({ document, data, storage, search: window.location.search, stores });
    })
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'Je klusplan kan nu niet laden. Probeer het later opnieuw of vraag een adviseur.' })
      );
    });
}
