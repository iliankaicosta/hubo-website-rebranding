// Page "Winkelmandje" (feedback 21 dec): everything you are going to buy, recommended tools, one (demo) order button.
import { loadPlan, workId } from './plan-store.js';
import { loadCart, saveCart, takenIds } from './cart-store.js';
import { getStoredProfileId } from './profile.js';
import { missingEssentials, ownedTools } from './owned-tools.js';
import { missingText, openOrderCheck } from './order-check.js';
import { orderFrom, placeOrder } from './order.js';
import { createStepper, DAYS } from './amount-stepper.js';
import { toolsFor, toolCartId } from './tools-list.js';
import { cartContents, daysText, removeLoose, storeLines } from './cart-contents.js';
import { setMaterialAmount, setToolAmount, maxAmount, MAX_RENT_DAYS } from './cart-amounts.js';
import { setLoose } from './loose-products.js';
import { actionIcon } from './action-icons.js';
import { resetButton } from './confirm-button.js';
import { productPhoto, toolPhoto } from './product-photo.js';
import { resolveMyStore, STORE_CHANGED } from './my-store.js';
import { showPage } from './show-page.js';

const ORDER = 'Ik ga bestellen';
const FIRST_TIPS = 3; // fewer choices first; the rest behind "Toon meer"
const euro = (amount) => `€ ${amount.toFixed(2).replace('.', ',')}`;

// One set of page listeners per document, also when the page is started again.
const listeners = new WeakMap();

export async function initCartPage({ document, data, storage, stores = [], navigate }) {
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

  const changed = () => document.dispatchEvent(new document.defaultView.CustomEvent('hubo-cart-changed'));

  function setCart(ids) {
    saveCart(storage, { ids, total: loadCart(storage).total });
    changed();
    // The clicked button is gone after the redraw: keep the keyboard at the list.
    const heading = main.querySelector('.cart-items > h2') ?? main.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  const labelled = (node, label) => {
    node.setAttribute('aria-label', label);
    return node;
  };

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
    const mark = el('span', { className: 'cart-taken', hidden: true }, actionIcon(document, 'check'), 'In je mandje');
    const node = el('li', { className: `cart-line ${className}`.trim() },
      el('span', { className: 'cart-thumb' }, ...(photo ? [photo] : [])),
      el('span', { className: 'cart-name' }, el('strong', {}, name), ...(detail ? [detail] : []), mark),
      ...(remove ? [remove] : []),
      ...(controls.length ? [el('div', { className: 'cart-controls' }, ...controls)] : []),
      cost);
    return { node, update: (item, taken) => { mark.hidden = !taken.has(item.id) || item.quantity === 0; if (update) { cost.textContent = euro(item.lineTotal); update(item); } } };
  }

  function removeButton(name, onClick) {
    const remove = labelled(el('button', { type: 'button', className: 'cart-remove', title: 'Verwijder' }, actionIcon(document, 'cross')), `Verwijder ${name} van je lijst`);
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
      find('.amount-plus')?.focus({ preventScroll: true });
    });
    const photo = photoOnce(id, () => productPhoto(document, id));
    let view;
    if (material.quantity === 0) {
      view = lineView({ photo, name, className: 'is-out', detail: el('span', {}, `Niet in je bestelling, je plan vraagt er ${need}`), controls: [reset] });
    } else {
      const amount = createStepper(document, name, (n) => {
        setAmount(n);
        announce(name, n, needNote({ quantity: n, need })[1]);
      }, { max: maxAmount(need) });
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
      const daysNote = el('span', { className: 'cart-days' });
      const days = createStepper(document, tool.name, (n) => {
        setToolAmount(storage, id, n);
        changed();
        announce(tool.name, daysText(n));
      }, { max: MAX_RENT_DAYS, unit: DAYS });
      return lineView({
        photo, name: tool.name, remove,
        detail: el('span', {}, el('span', { className: 'cart-rent-badge' }, 'Huur'), ` ${euro(tool.rent.price)} per ${tool.rent.per}`),
        controls: [days.node, daysNote],
        update: (item) => {
          days.show(item.days);
          daysNote.textContent = daysText(item.days);
        },
      });
    }
    const amount = createStepper(document, tool.name, (n) => {
      setToolAmount(storage, id, n);
      changed();
      announce(tool.name, n);
    });
    return lineView({ photo, name: tool.name, controls: [amount.node], remove, update: (item) => amount.show(item.quantity) });
  }

  function looseLine({ id, name }) {
    const amount = createStepper(document, name, (n) => {
      setLoose(storage, id, n);
      changed();
      announce(name, n);
    });
    const remove = removeButton(name, () => {
      removeLoose(storage, data, id);
      setCart(loadCart(storage).ids);
    });
    // Its own photo: the same product can also be a material of the plan.
    return lineView({ photo: photoOnce(`los:${id}`, () => productPhoto(document, id)), name, controls: [amount.node], remove, update: (item) => amount.show(item.quantity) });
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
        addButton('cart-add btn-solid', 'Voeg toe', `Voeg ${tool.name} toe aan je lijst`, false),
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
    const owned = plan ? ownedTools(storage, plan.project) : new Set();
    const signature = JSON.stringify([getStoredProfileId(storage), plan?.project, plan?.level, store?.id, moreTips, contents.materials.map((m) => [m.id, m.need, m.quantity > 0]), contents.tools.map((t) => t.id), contents.loose.map((l) => l.id), [...owned]]);
    if (shown?.signature !== signature) shown = { signature, update: draw(plan, contents, store, owned) };
    shown.update(contents);
  }

  function orderButton(className) {
    const order = el('button', { type: 'button', className: `${className} btn-primary` }, ORDER);
    order.addEventListener('click', () => {
      const plan = loadPlan(storage);
      if (!missingEssentials(storage, plan).length) return sendOrder();
      openOrderCheck({ document, storage, plan, doneText: ORDER, anywayText: 'Toch bestellen', onDone: sendOrder, onAnyway: sendOrder, onClose: () => focusFirst(`.${className}`) });
    });
    return order;
  }
  const focusFirst = (selector) => main.querySelector(selector)?.focus({ preventScroll: true });

  // The page may be drawn again while the check is open, so everything is looked up at the moment of ordering.
  function sendOrder() {
    const plan = loadPlan(storage);
    const store = stores.length ? resolveMyStore(storage, data, stores) : null;
    placeOrder({
      document, storage, store, navigate,
      order: orderFrom({ ...cartContents(storage, data, plan), store, plan }),
      buttons: main.querySelectorAll('.cart-order, .cart-bar-order'),
      statuses: main.querySelectorAll('.cart-order-status, .cart-bar-status'),
    });
  }

  // Tells early what is missing, not only at the order button.
  function missingNotice(plan) {
    const missing = missingEssentials(storage, plan);
    if (!missing.length) return [];
    const choose = el('button', { type: 'button', className: 'btn-secondary btn-solid' }, 'Bekijk en kies');
    choose.addEventListener('click', () => openOrderCheck({ document, storage, plan, doneText: 'Klaar', anywayText: 'Later kiezen', onDone: () => {}, onClose: () => focusFirst('.cart-missing button') }));
    return [el('div', { className: 'cart-missing' }, el('p', {}, el('strong', {}, `${missingText(missing.length)}.`), ` ${missing.map((t) => t.name).join(', ')}.`), choose)];
  }

  // What the phone does for you in the store. Not the main button: that one orders.
  const liveBlock = () => el('div', { className: 'cart-live' },
    el('h2', {}, 'Sta je in de winkel?'),
    el('p', {}, 'Wij tonen je de kortste weg langs al je producten. Scan wat je pakt en het staat meteen in je mandje.'),
    link('in-de-winkel.html#route', 'btn-secondary', 'Vind je producten'));

  // Builds the page and returns a function that shows new amounts in it.
  function draw(plan, { materials, tools, bought, rented, loose }, store, owned) {
    const heading = el('h1', {}, 'Je winkelmandje');
    if (!materials.length && !tools.length && !loose.length) {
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
      materials: materials.map((m) => materialLine(m, workId(plan))),
      bought: bought.map(toolLine),
      rented: rented.map(toolLine),
      loose: loose.map(looseLine),
    };
    const nodes = (list) => list.map(({ node }) => node);
    let total = 0;
    const status = el('p', { className: 'cart-order-status', role: 'status' });
    const barStatus = el('p', { className: 'cart-bar-status', role: 'status' });
    const orders = [];
    for (const className of ['cart-order', 'cart-bar-order']) orders.push(orderButton(className));
    const state = el('p', { className: 'cart-state' });
    const totalText = el('strong');
    const barTotal = el('strong');
    const sums = [['Materiaal', 'materials'], ['Gereedschap kopen', 'bought'], ['Huren', 'rented'], ['Losse producten', 'loose']]
      .filter(([, key]) => views[key].length)
      .map(([name, key]) => ({ key, name, amount: el('span') }));

    main.replaceChildren(
      heading,
      el('div', { className: 'cart-layout' },
        el('section', { className: 'cart-items' },
          ...(tools.length || loose.length || materials.some((m) => m.quantity > 0) ? [liveBlock()] : []),
          ...missingNotice(plan),
          el('h2', {}, 'Dit ga je kopen'),
          state,
          el('p', { className: 'cart-announce visually-hidden', role: 'status' }),
          ...group('materials', 'Materiaal voor je klus', nodes(views.materials)),
          ...group('buy', 'Gereedschap dat je koopt', nodes(views.bought), 'Dit koop je extra en neem je mee naar huis.'),
          ...group('rent', 'Gereedschap dat je huurt', nodes(views.rented), 'Kies hoeveel dagen je huurt. Ophalen en terugbrengen doe je aan de balie.'),
          ...group('loose', 'Losse producten', nodes(views.loose))),
        el('aside', { className: 'cart-summary' },
          el('h2', {}, 'Overzicht'),
          el('p', { className: 'cart-store' }, store ? `Afhalen in HUBO ${store.name}. ` : '', link('winkel.html', 'cart-change', 'Andere winkel kiezen')),
          el('ul', { className: 'cart-sums' }, ...sums.map(({ name, amount }) => el('li', { className: 'cart-sum' }, el('span', {}, `${name} `), amount))),
          el('p', { className: 'cart-total' }, el('span', {}, 'Totaal '), totalText),
          orders[0],
          status,
          plan ? link('klusplan.html', 'cart-back', 'Terug naar je klusplan') : link('producten.html', 'cart-back', 'Verder kijken'))),
      ...(tips.length ? [el('section', { className: 'cart-tips' },
        el('h2', {}, 'Aangeraden gereedschap'),
        el('ul', { className: 'cart-tip-grid' }, ...tipCards),
        ...(!moreTips && tips.length > FIRST_TIPS ? [more] : []))] : []),
      // On a phone the summary sits below the list: this bar keeps the total and the button in reach.
      el('div', { className: 'cart-bar' },
        barStatus,
        el('p', { className: 'cart-bar-total' }, el('span', {}, 'Totaal '), barTotal),
        orders[1])
    );

    return (contents) => {
      // Chosen is not the same as in the cart: that is what you scanned in the store or ordered.
      const taken = new Set(takenIds(loadCart(storage)));
      const { lines } = storeLines(storage, data);
      const count = lines.filter((line) => taken.has(line.id)).length;
      const one = lines.length === 1;
      if (!lines.length) state.textContent = '';
      else if (!count) state.textContent = `Nog niets in je mandje. ${one ? 'Dit staat' : `Deze ${lines.length} staan`} op je lijst. Scan ${one ? 'het' : 'ze'} in de winkel of bestel ${one ? 'het' : 'ze'} online.`;
      else state.textContent = count === lines.length ? 'Alles zit in je mandje.' : `${count} van ${lines.length} in je mandje. De rest staat op je lijst. Scan het in de winkel of bestel het online.`;
      for (const [key, items] of Object.entries({ materials: contents.materials, bought: contents.bought, rented: contents.rented, loose: contents.loose })) {
        views[key].forEach((view, i) => view.update(items[i], taken));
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
    })
    .finally(() => showPage(document));
}
