// Page "Winkelmandje" (feedback 21 dec): everything you are going to buy, recommended tools, one (demo) order button.
import { loadPlan } from './plan-store.js';
import { loadCart, saveCart } from './cart-store.js';
import { getStoredProfileId } from './profile.js';
import { toolsFor, toolCartId } from './tools-list.js';
import { cartContents } from './cart-contents.js';
import { setMaterialAmount, setToolAmount, maxAmount } from './cart-amounts.js';
import { actionIcon } from './action-icons.js';
import { confirmButton, resetButton } from './confirm-button.js';
import { productPhoto, toolPhoto, TOOL_PHOTO_CREDIT } from './product-photo.js';
import { resolveMyStore, STORE_CHANGED } from './my-store.js';

const ORDER = 'Ik ga bestellen';
const FIRST_TIPS = 3; // fewer choices first; the rest behind "Toon meer"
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

  const changed = () => document.dispatchEvent(new document.defaultView.CustomEvent('hubo-cart-changed'));

  function setCart(ids) {
    saveCart(storage, { ids, total: loadCart(storage).total });
    changed();
    // The clicked button is gone after the redraw: keep the keyboard at the list.
    const heading = main.querySelector('.cart-items h2') ?? main.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  const labelled = (node, label) => {
    node.setAttribute('aria-label', label);
    return node;
  };

  // Minus, number, plus. It calls onChange with a whole number from 1 to max.
  function stepper(name, onChange, max = maxAmount()) {
    let value = 1;
    const input = labelled(el('input', { type: 'number', className: 'amount-input', inputMode: 'numeric', min: '1', max: String(max) }), `Aantal ${name}`);
    const button = (className, text, label, step) => {
      const b = labelled(el('button', { type: 'button', className }, text), label);
      b.addEventListener('click', () => {
        const hadFocus = document.activeElement === b;
        set(value + step);
        // The last step disables its own button: hand the keyboard to the other one.
        if (hadFocus && b.disabled) (b === minus ? plus : minus).focus({ preventScroll: true });
      });
      return b;
    };
    const minus = button('amount-minus', '−', `Eén ${name} minder`, -1);
    const plus = button('amount-plus', '+', `Eén ${name} meer`, 1);
    const show = (n) => {
      value = n;
      input.value = String(n);
      minus.disabled = n <= 1;
      plus.disabled = n >= max;
    };
    function set(n) {
      const next = Math.min(max, Math.max(1, n));
      if (next === value) return show(value);
      onChange(next);
    }
    input.addEventListener('change', () => set(/^\d+$/.test(input.value) ? Number(input.value) : value));
    return { node: el('span', { className: 'amount' }, minus, input, plus), show };
  }

  const photos = new Map(); // a photo is kept when the list is rebuilt, so it does not flicker
  const photoOnce = (key, make) => {
    if (!photos.has(key)) photos.set(key, make());
    return photos.get(key);
  };

  const NOTE_ICON = { enough: 'check', less: 'less', more: 'more' };
  function needNote({ quantity, need }) {
    if (quantity === need) return ['enough', 'Genoeg voor je klus'];
    if (quantity < need) return ['less', `${need - quantity} te weinig, je plan vraagt er ${need}`];
    return ['more', `${quantity - need} meer dan nodig`];
  }

  // One status line for screen readers: the new amount and what the order costs now.
  function announce(name, n, note) {
    main.querySelector('.cart-announce').textContent = `${name}: ${n}${note ? `, ${note}` : ''}. Totaal ${main.querySelector('.cart-total strong').textContent}`;
  }

  // One line of the list. `update` shows new amounts in place, so buttons and focus stay where they are.
  function lineView({ photo, name, detail, price, controls = [], remove, update, className = '' }) {
    const cost = el('strong', { className: 'cart-price' }, price ?? '');
    const node = el('li', { className: `cart-line ${className}`.trim() },
      el('span', { className: 'cart-thumb' }, ...(photo ? [photo] : [])),
      el('span', { className: 'cart-name' }, el('strong', {}, name), ...(detail ? [detail] : [])),
      ...(remove ? [remove] : []),
      ...(controls.length ? [el('div', { className: 'cart-controls' }, ...controls)] : []),
      cost);
    return { node, update: (item) => { if (update) { cost.textContent = euro(item.lineTotal); update(item); } } };
  }

  function removeButton(name, onClick) {
    const remove = labelled(el('button', { type: 'button', className: 'cart-remove', title: 'Verwijder' }, actionIcon(document, 'cross')), `Verwijder ${name} uit je mandje`);
    remove.addEventListener('click', onClick);
    return remove;
  }

  function materialLine(material, project) {
    const { id, name, need } = material;
    const setAmount = (n) => {
      setMaterialAmount(storage, project, id, n, need);
      changed();
    };
    const find = (selector) => main.querySelector(`.cart-line[data-id="${id}"] ${selector}`);
    const reset = labelled(el('button', { type: 'button', className: 'cart-reset' }, 'Zet terug naar plan'), `Zet ${name} terug naar plan`);
    reset.addEventListener('click', () => {
      setAmount(need);
      find('.amount-input')?.focus({ preventScroll: true });
    });
    const photo = photoOnce(id, () => productPhoto(document, id));
    let view;
    if (material.quantity === 0) {
      view = lineView({ photo, name, className: 'is-out', detail: el('span', {}, `Niet in je bestelling, je plan vraagt er ${need}`), controls: [reset] });
    } else {
      const amount = stepper(name, (n) => {
        setAmount(n);
        announce(name, n, needNote({ quantity: n, need })[1]);
      }, maxAmount(need));
      const note = el('p', { className: 'cart-need' });
      view = lineView({
        photo, name,
        controls: [amount.node, note, reset],
        remove: removeButton(name, () => {
          setAmount(0);
          find('.cart-reset')?.focus({ preventScroll: true });
        }),
        update: (item) => {
          const [state, text] = needNote(item);
          amount.show(item.quantity);
          reset.hidden = state === 'enough';
          if (note.textContent === text) return;
          note.dataset.state = state;
          note.replaceChildren(actionIcon(document, NOTE_ICON[state]), text);
        },
      });
    }
    view.node.dataset.id = id;
    return view;
  }

  function toolLine({ tool, rent, id }) {
    const photo = photoOnce(id, () => toolPhoto(document, tool.id));
    const remove = removeButton(tool.name, () => setCart(loadCart(storage).ids.filter((other) => other !== id)));
    if (rent) {
      return lineView({ photo, name: tool.name, detail: el('span', {}, el('span', { className: 'cart-rent-badge' }, 'Huur'), ` 1 ${tool.rent.per}, ophalen aan de balie`), price: `${euro(tool.rent.price)} per ${tool.rent.per}`, remove });
    }
    const amount = stepper(tool.name, (n) => {
      setToolAmount(storage, id, n);
      changed();
      announce(tool.name, n);
    });
    return lineView({ photo, name: tool.name, controls: [amount.node], remove, update: (item) => amount.show(item.quantity) });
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

  let moreTips = false;
  let shown = null; // the page as it is drawn now: { signature, update }

  // Draws the page again only when something came or went; a changed amount is updated in place.
  function render() {
    const plan = loadPlan(storage);
    const contents = cartContents(storage, data, plan);
    const store = stores.length ? resolveMyStore(storage, data, stores) : null;
    const owned = plan ? ownedTools(plan.project) : new Set();
    const signature = JSON.stringify([getStoredProfileId(storage), plan?.project, plan?.level, store?.id, moreTips, contents.materials.map((m) => [m.id, m.need, m.quantity > 0]), contents.tools.map((t) => t.id), [...owned]]);
    if (shown?.signature !== signature) shown = { signature, update: draw(plan, contents, store, owned) };
    shown.update(contents);
  }

  function orderButton(className, orders, statuses, current, store) {
    const order = el('button', { type: 'button', className: `${className} btn-primary` }, ORDER);
    order.addEventListener('click', () => {
      for (const button of orders) confirmButton(button, 'Besteld');
      for (const status of statuses) status.textContent = `Je bestelling van ${euro(current())} staat klaar om af te halen${store ? ` in HUBO ${store.name}` : ' in de winkel'}. Dit is een demo: er wordt niets echt besteld of betaald.`;
    });
    return order;
  }

  // Builds the page and returns a function that shows new amounts in it.
  function draw(plan, { materials, tools, bought, rented }, store, owned) {
    const heading = el('h1', {}, 'Je winkelmandje');
    if (!materials.length && !tools.length) {
      main.replaceChildren(heading,
        el('p', {}, 'Je winkelmandje is leeg. Maak een klusplan, dan staat alles wat je nodig hebt hier klaar.'),
        el('p', {}, link('klusplanner.html', 'btn-primary', 'Start een project')));
      return () => {};
    }

    const inCart = new Set(tools.map(({ tool }) => tool.id));
    const tips = plan ? toolsFor(plan.project, plan.level || 'Beginner').filter((t) => !inCart.has(t.id) && !owned.has(t.id)) : [];
    const tipCards = tips.map(tipCard);
    const more = el('button', { type: 'button', className: 'cart-more btn-secondary' }, `Toon meer (${tips.length - FIRST_TIPS})`);
    const showTips = () => tipCards.forEach((card, i) => { card.hidden = !moreTips && i >= FIRST_TIPS; });
    showTips();
    more.addEventListener('click', () => {
      moreTips = true;
      showTips();
      tipCards[FIRST_TIPS].querySelector('button').focus({ preventScroll: true });
      more.remove();
    });

    const views = {
      materials: materials.map((m) => materialLine(m, plan.project)),
      bought: bought.map(toolLine),
      rented: rented.map(toolLine),
    };
    const nodes = (list) => list.map(({ node }) => node);
    let total = 0;
    const status = el('p', { className: 'cart-order-status', role: 'status' });
    const barStatus = el('p', { className: 'cart-bar-status', role: 'status' });
    const orders = [];
    for (const className of ['cart-order', 'cart-bar-order']) orders.push(orderButton(className, orders, [status, barStatus], () => total, store));
    const totalText = el('strong');
    const barTotal = el('strong');
    const sums = [['Materiaal', 'materials'], ['Gereedschap kopen', 'bought'], ['Huren (1 dag)', 'rented']]
      .filter(([, key]) => views[key].length)
      .map(([name, key]) => ({ key, name, amount: el('span') }));

    main.replaceChildren(
      heading,
      el('div', { className: 'cart-layout' },
        el('section', { className: 'cart-items' },
          el('h2', {}, 'Dit ga je kopen'),
          el('p', { className: 'cart-announce visually-hidden', role: 'status' }),
          ...group('materials', 'Materiaal voor je klus', nodes(views.materials)),
          ...group('buy', 'Gereedschap dat je koopt', nodes(views.bought), 'Dit koop je extra en neem je mee naar huis.'),
          ...group('rent', 'Gereedschap dat je huurt', nodes(views.rented), 'Na gebruik terugbrengen aan de balie. De prijs is voor één dag.')),
        el('aside', { className: 'cart-summary' },
          el('h2', {}, 'Overzicht'),
          el('p', { className: 'cart-store' }, store ? `Afhalen in HUBO ${store.name}. ` : '', link('winkel.html', 'cart-change', 'Andere winkel kiezen')),
          el('ul', { className: 'cart-sums' }, ...sums.map(({ name, amount }) => el('li', { className: 'cart-sum' }, el('span', {}, `${name} `), amount))),
          el('p', { className: 'cart-total' }, el('span', {}, 'Totaal '), totalText),
          orders[0],
          status,
          link('klusplan.html', 'cart-back', 'Terug naar je klusplan'))),
      ...(tips.length ? [el('section', { className: 'cart-tips' },
        el('h2', {}, 'Aangeraden gereedschap'),
        el('ul', { className: 'cart-tip-grid' }, ...tipCards),
        ...(!moreTips && tips.length > FIRST_TIPS ? [more] : []))] : []),
      el('p', { className: 'photo-credit' }, TOOL_PHOTO_CREDIT),
      // On a phone the summary sits below the list: this bar keeps the total and the button in reach.
      el('div', { className: 'cart-bar' },
        barStatus,
        el('p', { className: 'cart-bar-total' }, el('span', {}, 'Totaal '), barTotal),
        orders[1])
    );

    return (contents) => {
      for (const [key, items] of Object.entries({ materials: contents.materials, bought: contents.bought, rented: contents.rented })) {
        views[key].forEach((view, i) => view.update(items[i]));
      }
      for (const { key, amount } of sums) amount.textContent = euro(contents.totals[key]);
      if (contents.total !== total) {
        // An earlier confirmation was for another amount.
        for (const order of orders) resetButton(order, ORDER);
        status.textContent = barStatus.textContent = '';
      }
      total = contents.total;
      totalText.textContent = barTotal.textContent = euro(total);
      for (const order of orders) order.disabled = total === 0;
    };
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
