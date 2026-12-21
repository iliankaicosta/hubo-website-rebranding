// Page "Winkels en advies" (US-04.1, US-04.3, US-04.4): store map, advisors, specialists, a concept appointment and professionals nearby.
import { findProfile, getStoredProfileId } from './profile.js';
import { closeOnOutsideClick } from './dismiss-outside.js';
import { createStoreLocator, routeButton } from './store-locator-view.js';
import { openStatus, weekHours } from './store-locator.js';
import { getMyStore, setMyStore, resolveMyStore } from './my-store.js';
import { initFooterStore } from './footer-store.js';
import { TRADES, filterSpecialists, orderSpecialists, initials } from './specialists.js';

const HOURS = ['10:00', '11:30', '14:00', '16:30'];
const NO_SHARE = 'Nee, alleen de afspraak';
const SHARE = 'Ja, deel mijn plan';

// The next three days on which the stores are open (all are closed on Sunday and on these holidays).
const isHoliday = (date) => (date.getMonth() === 11 && date.getDate() === 25) || (date.getMonth() === 0 && date.getDate() === 1);
function nextDays() {
  const format = new Intl.DateTimeFormat('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' });
  const days = [];
  const date = new Date();
  while (days.length < 3) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0 && !isHoliday(date)) days.push(format.format(date));
  }
  return days;
}

// One profile listener per document, also when the page is started again.
const listeners = new WeakMap();

export async function initWinkelPage({ document, data, storage, stores = [], partners = [], specialists = [], L, search = '' }) {
  const main = document.getElementById('inhoud');
  const root = main.querySelector('.winkel-content');

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  const button = (className, text, onClick) => {
    const node = el('button', { type: 'button', className }, text);
    node.addEventListener('click', onClick);
    return node;
  };

  const choice = (name, value, checked, onChange) => {
    const input = el('input', { type: 'radio', name, value, checked });
    input.addEventListener('change', () => onChange(value));
    return el('label', { className: 'choice' }, input, el('span', {}, value));
  };

  function openAppointment(advisor, opener, focusBack = opener) {
    const store = data.stores.find((s) => s.id === advisor.storeId);
    const days = nextDays();
    const answers = { dag: days[0], uur: HOURS[0], delen: NO_SHARE };
    const set = (key) => (value) => { answers[key] = value; };
    const dialog = el('div', { className: 'appointment' });
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'appointment-title');
    const overlay = el('div', { className: 'appointment-overlay popup-scrim' }, dialog);
    const background = [...document.body.children].filter((node) => !node.inert);

    function close() {
      stopOutside();
      overlay.remove();
      document.removeEventListener('keydown', onKeydown);
      background.forEach((node) => { node.inert = false; });
      document.body.classList.remove('has-appointment');
      focusBack.focus();
    }

    function show(title, ...content) {
      const heading = el('h2', { id: 'appointment-title', tabIndex: -1 }, title);
      dialog.replaceChildren(heading, ...content);
      heading.focus();
    }

    const fieldset = (legend, name, values) =>
      el('fieldset', {}, el('legend', {}, legend), ...values.map((v) => choice(name, v, v === answers[name], set(name))));
    const actions = (...buttons) => el('div', { className: 'appointment-actions' }, ...buttons);

    function moment() {
      show(`Afspraak met ${advisor.name}`,
        el('p', {}, store.name),
        fieldset('Kies een dag', 'dag', days),
        fieldset('Kies een uur', 'uur', HOURS),
        actions(button('btn-primary', 'Volgende', consent), button('btn-secondary', 'Annuleren', close)));
    }

    function consent() {
      show(`Wil je je klusplan delen met ${advisor.name}?`,
        el('p', {}, 'Dan kan het advies meteen over jouw klus gaan. Het is alleen voor deze afspraak.'),
        fieldset('Klusplan delen', 'delen', [SHARE, NO_SHARE]),
        actions(button('btn-primary', 'Bevestig afspraak', done), button('btn-secondary', 'Terug', moment)));
    }

    function done() {
      show('Je afspraak staat klaar (concept)',
        el('p', {}, `${answers.dag} om ${answers.uur}, met ${advisor.name} in ${store.name}.`),
        el('p', {}, answers.delen === SHARE ? 'Je klusplan is gedeeld.' : 'Je klusplan is niet gedeeld.'),
        el('p', {}, 'Dit is een demo: er wordt geen echte afspraak gemaakt.'),
        actions(button('btn-primary', 'Sluiten', close)));
    }

    // On the document: a click on the background moves the focus out of the window.
    function onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      } else if (event.key === 'Tab') {
        // Keep the focus inside the window; a radio group is one tab stop.
        const stops = [...dialog.querySelectorAll('button, input:checked')];
        const index = stops.indexOf(document.activeElement);
        event.preventDefault();
        const next = index === -1 ? (event.shiftKey ? stops.length - 1 : 0) : (index + (event.shiftKey ? -1 : 1) + stops.length) % stops.length;
        stops[next]?.focus();
      }
    }
    document.addEventListener('keydown', onKeydown);

    background.forEach((node) => { node.inert = true; });
    document.body.classList.add('has-appointment');
    document.body.append(overlay);
    const stopOutside = closeOnOutsideClick({ panel: dialog, opener, onClose: close });
    moment();
  }

  function advisorCard(advisor, recommended) {
    const open = button('btn-secondary', 'Maak een afspraak', () => openAppointment(advisor, open));
    // The photo does the same as the button; the button stays the keyboard stop.
    const photo = button('advisor-photo', '', () => openAppointment(advisor, photo, open));
    photo.tabIndex = -1;
    photo.setAttribute('aria-hidden', 'true');
    photo.replaceChildren(el('img', { src: advisor.image.src, alt: advisor.image.alt }));
    const card = el(
      'article',
      { className: `advisor-card${recommended ? ' is-recommended' : ''}` },
      ...(recommended ? [el('p', { className: 'advisor-badge' }, 'Aanbevolen voor jouw klus')] : []),
      photo,
      el('h3', {}, advisor.name),
      el('p', {}, advisor.expertise),
      open
    );
    card.dataset.advisor = advisor.id;
    return card;
  }

  function siteLink(pro) {
    const a = el('a', { className: 'pro-site' }, 'Bekijk website');
    a.setAttribute('href', `klusser.html?id=${pro.id}`);
    a.setAttribute('aria-label', `Bekijk de website van ${pro.name}`);
    return a;
  }

  function professionals() {
    return el(
      'section',
      { className: 'winkel-section winkel-pros' },
      el('h2', {}, 'Lokale klussers in de buurt'),
      el('p', {}, 'Lukt het zelf niet, of wil je hulp bij een deel van de klus?'),
      el('ul', { className: 'pro-list' }, ...data.professionals.map((pro) => el(
        'li', {},
        el('strong', {}, pro.name),
        el('span', {}, pro.specialty),
        el('span', { className: 'pro-distance' }, `${pro.city}, ${String(pro.distanceKm).replace('.', ',')} km`),
        siteLink(pro),
        el('ul', { className: 'pro-skills' }, ...(pro.skills ?? []).map((skill) => el('li', {}, skill)))
      )))
    );
  }

  const storeName = (id) => (stores.find((s) => s.id === id) ?? data.stores.find((s) => s.id === id))?.name ?? id;

  // The specialists follow the store chosen on the map; the filters survive choosing another profile.
  const view = { trade: '', onlyMine: false, storeId: data.stores[0].id, recommendedTrade: undefined, update: null };

  function specialistCard(specialist) {
    const picture = specialist.photo
      ? el('img', { src: specialist.photo, alt: '', className: 'specialist-photo' })
      : el('span', { className: 'specialist-initials', textContent: initials(specialist.name) });
    picture.setAttribute('aria-hidden', 'true');
    // The name is the button; its ::after stretches over the whole card, so the card is clickable too.
    const open = el('button', { type: 'button', className: 'specialist-open' }, specialist.name);
    open.setAttribute('aria-expanded', 'false');
    open.addEventListener('click', () => view.openPanel?.(specialist));
    const card = el(
      'article',
      { className: 'specialist-card' },
      picture,
      el('h3', {}, open),
      el('p', { className: 'specialist-trade' }, TRADES[specialist.trade]),
      el('p', { className: 'specialist-stores' }, `Te vinden in: ${specialist.storeIds.map(storeName).join(', ')}`),
      el('span', { className: 'specialist-more' }, 'Bekijk winkels')
    );
    card.dataset.specialist = specialist.id;
    return card;
  }

  // One store of a specialist: where to find them, today's hours and the two actions.
  function storeOption(id, onPick) {
    const store = stores.find((s) => s.id === id);
    if (!store) return el('div', { className: 'specialist-store-option' }, el('strong', {}, storeName(id)));
    const today = new Date();
    const row = weekHours(store).find((r) => r.index === today.getDay());
    const status = openStatus(store, today);
    const pick = button('store-pick btn-secondary', 'Kies deze winkel', () => onPick(store));
    return el('div', { className: 'specialist-store-option' },
      el('strong', { className: 'specialist-store-name' }, `HUBO ${store.name}`),
      el('span', {}, `${store.street}, ${store.postalCode} ${store.city}`),
      el('span', { className: `store-status ${status.open ? 'is-open' : 'is-closed'}` }, status.label),
      el('span', { className: 'specialist-store-hours' }, `Vandaag: ${row.text}`),
      el('span', { className: 'specialist-store-actions' }, pick, routeButton(document, store)));
  }

  function specialistsBlock() {
    const tradeSelect = el('select', { id: 'specialist-trade' },
      el('option', { value: '' }, 'Alle vakgebieden'),
      ...Object.entries(TRADES).map(([value, label]) => el('option', { value, selected: value === view.trade }, label)));
    const onlyMine = el('input', { type: 'checkbox', id: 'specialist-mine', checked: view.onlyMine });
    const storeHint = el('span', { className: 'specialist-store' });
    const change = el('button', { type: 'button', className: 'specialist-change btn-secondary' }, 'Andere winkel kiezen');
    change.addEventListener('click', () => locator?.chooseAnother());
    const grid = el('div', { className: 'specialist-grid' });
    const status = el('p', { className: 'specialist-status', role: 'status' });
    const filters = el('div', { className: 'specialist-filters' },
      el('div', { className: 'specialist-field' }, el('label', { htmlFor: 'specialist-trade' }, 'Vakgebied'), el('div', { className: 'select-wrap' }, tradeSelect)),
      el('div', { className: 'specialist-field specialist-check' }, el('label', { className: 'choice', htmlFor: 'specialist-mine' }, onlyMine, el('span', {}, 'Alleen in mijn winkel'))),
      el('div', { className: 'specialist-field specialist-chosen' }, storeHint, change));

    // The panel with the stores of one specialist sits between the filters and the cards.
    let panel = null;
    let openFor = null;
    const cardButton = (id) => grid.querySelector(`[data-specialist="${id}"] .specialist-open`);
    function closePanel({ refocus = true } = {}) {
      if (!panel) return;
      panel.remove();
      panel = null;
      for (const b of grid.querySelectorAll('.specialist-open')) b.setAttribute('aria-expanded', 'false');
      if (refocus) cardButton(openFor)?.focus();
      openFor = null;
    }
    view.openPanel = (specialist) => {
      closePanel({ refocus: false });
      openFor = specialist.id;
      const heading = el('h4', { id: 'specialist-panel-title', tabIndex: -1 }, `${specialist.name} is te vinden in`);
      const close = el('button', { type: 'button', className: 'specialist-panel-close', title: 'Sluit' }, '×');
      close.setAttribute('aria-label', 'Sluit de winkels van deze specialist');
      close.addEventListener('click', () => closePanel());
      panel = el('section', { className: 'specialist-stores-panel' },
        el('div', { className: 'specialist-panel-head' }, heading, close),
        ...specialist.storeIds.map((id) => storeOption(id, (store) => {
          locator?.select(store.id, { scroll: true, choose: true });
          closePanel({ refocus: false });
        })));
      panel.setAttribute('aria-labelledby', 'specialist-panel-title');
      filters.after(panel);
      cardButton(specialist.id)?.setAttribute('aria-expanded', 'true');
      heading.focus();
    };

    function update() {
      view.trade = tradeSelect.value;
      view.onlyMine = onlyMine.checked;
      storeHint.textContent = `Gekozen winkel: ${storeName(view.storeId)}`;
      const shown = orderSpecialists(
        filterSpecialists(specialists, { trade: view.trade, storeId: view.onlyMine ? view.storeId : undefined }),
        { recommendedTrade: view.recommendedTrade, storeId: view.storeId }
      );
      grid.replaceChildren(...shown.map(specialistCard));
      if (panel) cardButton(openFor)?.setAttribute('aria-expanded', 'true');
      status.textContent = shown.length ? `${shown.length} ${shown.length === 1 ? 'specialist' : 'specialisten'}` : 'Geen specialisten gevonden. Probeer een ander vakgebied of een andere winkel.';
    }
    view.closePanel = () => { if (panel) closePanel(); };
    tradeSelect.addEventListener('change', update);
    onlyMine.addEventListener('change', update);
    view.update = update;
    update();

    return el(
      'div',
      { className: 'specialists' },
      el('h3', {}, 'Specialisten per vakgebied'),
      status,
      filters,
      grid
    );
  }

  // The map is built once; choosing a profile only moves the chosen store.
  const locator = stores.length
    ? createStoreLocator({
      document, stores, partners, L, mineId: getMyStore(storage),
      onSelect: (store, { chosen } = {}) => {
        view.storeId = store.id;
        if (chosen) {
          setMyStore(storage, store.id, document);
          initFooterStore(document, storage, data, stores);
        }
        view.update?.();
      },
    })
    : null;

  // From the search bar: "?winkel=aalst" opens that store once, "?zoek=aalst" fills in the search field.
  const params = new URLSearchParams(search);
  let linked = stores.find((store) => store.id === params.get('winkel'))?.id ?? null;
  if (params.get('zoek')) locator?.searchFor(params.get('zoek'));

  function render() {
    const id = findProfile(data, getStoredProfileId(storage))?.advisorId;
    const advisors = [...data.advisors].sort((a, b) => (b.id === id) - (a.id === id));
    const recommended = advisors.find((a) => a.id === id);
    view.recommendedTrade = recommended?.trade;
    view.update = null;
    root.replaceChildren(
      ...(locator ? [locator.section] : []),
      el('section', { className: 'winkel-section winkel-advisors' },
        el('h2', {}, 'Jouw adviseurs'),
        el('div', { className: 'advisor-grid' }, ...advisors.map((a) => advisorCard(a, a.id === id))),
        ...(specialists.length ? [specialistsBlock()] : [])),
      professionals()
    );
    if (locator) {
      const first = linked ?? resolveMyStore(storage, data, stores)?.id ?? data.stores[0].id;
      locator.setMine(getMyStore(storage));
      view.storeId = first;
      view.update?.();
      // A map that cannot start must not take the rest of the page with it.
      try {
        locator.start();
        locator.select(first, { scroll: Boolean(linked) });
        locator.refresh();
        linked = null;
      } catch { /* the list of stores still works */ }
    }
  }

  render();
  listeners.get(document)?.abort();
  const listener = new document.defaultView.AbortController();
  listeners.set(document, listener);
  // The header buttons store the profile in their own handler first.
  document.addEventListener('click', (event) => {
    if (event.target.closest?.('header button[data-profile]')) render();
  }, { signal: listener.signal });
  // Escape closes the specialist panel, but not while the appointment window is open (that has its own Escape).
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || document.body.classList.contains('has-appointment')) return;
    view.closePanel?.();
  }, { signal: listener.signal });
}

if (typeof document !== 'undefined' && typeof fetch === 'function' && document.querySelector('main#inhoud[data-page="winkel"]')) {
  let storage = { getItem: () => null };
  try { storage = window.localStorage; } catch { /* storage blocked: no recommendation */ }
  const load = (url) => fetch(url).then((response) => {
    if (!response.ok) throw new Error(response.status);
    return response.json();
  });
  Promise.all([load('data/mockdata.json'), load('data/stores.json'), load('data/partners.json').catch(() => []), load('data/specialists.json').catch(() => [])])
    .then(([data, stores, partners, specialists]) => initWinkelPage({ document, data, storage, stores, partners, specialists, L: window.L, search: window.location.search }))
    .catch(() => {
      document.getElementById('inhoud').append(
        Object.assign(document.createElement('p'), { role: 'status', textContent: 'De winkels en adviseurs kunnen nu niet laden. Probeer het later opnieuw.' })
      );
    });
}
