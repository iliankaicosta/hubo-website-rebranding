// Page "Winkelmandje" (feedback 21 dec): everything you are going to buy, recommended tools, one (demo) order button.
import { buildMaterials } from './planner-logic.js';
import { loadPlan } from './plan-store.js';
import { loadCart, saveCart } from './cart-store.js';
import { getStoredProfileId } from './profile.js';
import { toolsFor, toolCartId, parseToolCartId } from './tools-list.js';
import { productPhoto, toolPhoto, TOOL_PHOTO_CREDIT } from './product-photo.js';
import { resolveMyStore, STORE_CHANGED } from './my-store.js';

const euro = (amount) => `€ ${amount.toFixed(2).replace('.', ',')}`;

// One set of page listeners per document, also when the page is started again.
const listeners = new WeakMap();

export async function initCartPage({ document, data, storage, stores = [] }) {
  const main = document.getElementById('inhoud');

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }
  const link = (href, className, text) => {
    const a = el('a', { className, textContent: text });
    a.setAttribute('href', href);
    return a;
  };

  function ownedTools(job) {
    try {
      const ids = JSON.parse(storage.getItem(`hubo-tools:${getStoredProfileId(storage) ?? 'gast'}:${job}`));
      return new Set(Array.isArray(ids) ? ids : []);
    } catch {
      return new Set();
    }
  }

  function setCart(ids) {
    saveCart(storage, { ids, total: loadCart(storage).total });
    document.dispatchEvent(new document.defaultView.CustomEvent('hubo-cart-changed'));
    // The clicked button is gone after the redraw: keep the keyboard at the list.
    const heading = main.querySelector('.cart-items h2') ?? main.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  function line(photo, name, detail, price, action) {
    return el('li', { className: 'cart-line' },
      el('span', { className: 'cart-thumb' }, ...(photo ? [photo] : [])),
      el('span', { className: 'cart-name' }, el('strong', {}, name), el('span', {}, detail)),
      el('strong', { className: 'cart-price' }, price),
      ...(action ? [action] : []));
  }

  function toolLine({ tool, rent }) {
    const remove = el('button', { type: 'button', className: 'cart-remove btn-secondary' }, 'Verwijder');
    remove.setAttribute('aria-label', `Verwijder ${tool.name} uit je mandje`);
    remove.addEventListener('click', () => setCart(loadCart(storage).ids.filter((id) => id !== toolCartId(tool.id, rent))));
    return line(toolPhoto(document, tool.id), tool.name, rent ? el('span', {}, el('span', { className: 'cart-rent-badge' }, 'Huur'), ` 1 ${tool.rent.per}, ophalen aan de balie`) : '1× gereedschap, kopen', rent ? `${euro(tool.rent.price)} per ${tool.rent.per}` : euro(tool.price), remove);
  }

  function tipCard(tool) {
    const addButton = (className, text, label, rent) => {
      const add = el('button', { type: 'button', className: `${className} btn-secondary` }, text);
      add.setAttribute('aria-label', label);
      add.addEventListener('click', () => setCart([...loadCart(storage).ids, toolCartId(tool.id, rent)]));
      return add;
    };
    return el('li', { className: 'cart-tip' },
      toolPhoto(document, tool.id),
      el('strong', {}, tool.name),
      el('span', {}, tool.why),
      el('strong', { className: 'cart-price' }, euro(tool.price)),
      el('span', { className: 'cart-tip-buttons' },
        addButton('cart-add', 'Voeg toe', `Voeg ${tool.name} toe aan je mandje`, false),
        ...(tool.rentable ? [addButton('cart-add-rent', `Huur ${euro(tool.rent.price)} per ${tool.rent.per}`, `Huur ${tool.name} voor ${euro(tool.rent.price)} per ${tool.rent.per}`, true)] : [])));
  }

  const group = (kind, title, lines, note) => (lines.length ? [el('div', { className: `cart-group cart-group-${kind}` },
    el('h3', {}, title),
    ...(note ? [el('p', { className: 'cart-group-note' }, note)] : []),
    el('ul', { className: 'cart-lines' }, ...lines))] : []);

  function render() {
    const plan = loadPlan(storage);
    const materials = plan ? buildMaterials(plan.project, plan.width, plan.height, data, plan.level) : { lines: [], total: 0 };
    const tools = loadCart(storage).ids.map(parseToolCartId).filter(Boolean);
    const store = stores.length ? resolveMyStore(storage, data, stores) : null;
    const heading = el('h1', {}, 'Je winkelmandje');

    if (!materials.lines.length && !tools.length) {
      main.replaceChildren(heading,
        el('p', {}, 'Je winkelmandje is leeg. Maak een klusplan, dan staat alles wat je nodig hebt hier klaar.'),
        el('p', {}, link('klusplanner.html', 'btn-primary', 'Start een project')));
      return;
    }

    const bought = tools.filter((t) => !t.rent);
    const rented = tools.filter((t) => t.rent);
    const boughtTotal = bought.reduce((sum, { tool }) => sum + tool.price, 0);
    const rentedTotal = rented.reduce((sum, { tool }) => sum + tool.rent.price, 0);
    const total = materials.total + boughtTotal + rentedTotal;
    const sums = [['Materiaal', materials.total, materials.lines.length], ['Gereedschap kopen', boughtTotal, bought.length], ['Huren (1 dag)', rentedTotal, rented.length]]
      .filter(([, , count]) => count);
    const inCart = new Set(tools.map(({ tool }) => tool.id));
    const owned = plan ? ownedTools(plan.project) : new Set();
    const tips = plan ? toolsFor(plan.project, plan.level || 'Beginner').filter((t) => !inCart.has(t.id) && !owned.has(t.id)) : [];

    const status = el('p', { className: 'cart-order-status', role: 'status' });
    const order = el('button', { type: 'button', className: 'cart-order btn-primary' }, 'Bestelling afronden');
    order.addEventListener('click', () => {
      status.textContent = `Je bestelling van ${euro(total)} staat klaar om af te halen${store ? ` in HUBO ${store.name}` : ' in de winkel'}. Dit is een demo: er wordt niets echt besteld of betaald.`;
    });

    main.replaceChildren(
      heading,
      el('div', { className: 'cart-layout' },
        el('section', { className: 'cart-items' },
          el('h2', {}, 'Dit ga je kopen'),
          ...group('materials', 'Materiaal voor je klus', materials.lines.map((m) => line(productPhoto(document, m.id), m.name, `${m.quantity}× · gang ${m.aisle}, ${m.shelf}`, euro(m.lineTotal)))),
          ...group('buy', 'Gereedschap dat je koopt', bought.map(toolLine), 'Dit koop je extra en neem je mee naar huis.'),
          ...group('rent', 'Gereedschap dat je huurt', rented.map(toolLine), 'Na gebruik terugbrengen aan de balie. De prijs is voor één dag.')),
        el('aside', { className: 'cart-summary' },
          el('h2', {}, 'Overzicht'),
          el('p', { className: 'cart-store' }, store ? `Afhalen in HUBO ${store.name}. ` : '', link('winkel.html', 'cart-change', 'Andere winkel kiezen')),
          el('ul', { className: 'cart-sums' }, ...sums.map(([name, amount]) => el('li', { className: 'cart-sum' }, el('span', {}, `${name} `), el('span', {}, euro(amount))))),
          el('p', { className: 'cart-total' }, el('span', {}, 'Totaal '), el('strong', {}, euro(total))),
          order,
          status,
          link('klusplan.html', 'cart-back', 'Terug naar je klusplan'))),
      ...(tips.length ? [el('section', { className: 'cart-tips' },
        el('h2', {}, 'Aangeraden gereedschap'),
        el('ul', { className: 'cart-tip-grid' }, ...tips.map(tipCard)))] : []),
      el('p', { className: 'photo-credit' }, TOOL_PHOTO_CREDIT)
    );
  }

  render();
  listeners.get(document)?.abort();
  const listener = new document.defaultView.AbortController();
  listeners.set(document, listener);
  const options = { signal: listener.signal };
  document.addEventListener('hubo-cart-changed', render, options);
  document.addEventListener(STORE_CHANGED, render, options);
  document.defaultView.addEventListener('storage', render, options);
  // Runs after the profile menu's own handler on the button, so the new profile is already stored.
  document.addEventListener('click', (event) => { if (event.target.closest?.('button[data-profile]')) render(); }, options);
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="winkelmandje"]')) {
  let storage = { getItem: () => null };
  try { storage = window.localStorage; } catch { /* storage blocked: the cart stays empty */ }
  const load = (url) => fetch(url).then((response) => {
    if (!response.ok) throw new Error(response.status);
    return response.json();
  });
  Promise.all([load('data/mockdata.json'), load('data/stores.json').catch(() => [])])
    .then(([data, stores]) => initCartPage({ document, data, storage, stores }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'Je winkelmandje kan nu niet laden. Probeer het later opnieuw.' })
      );
    });
}
