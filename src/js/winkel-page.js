// Page "Winkels en advies" (US-04.1, US-04.3, US-04.4): store map, advisors, advice per trade, a concept appointment and help nearby.
import { findProfile, getStoredProfileId } from './profile.js';
import { closeOnOutsideClick } from './dismiss-outside.js';
import { createStoreLocator } from './store-locator-view.js';
import { distanceKm, kmText, nearest } from './store-locator.js';
import { getMyStore, setMyStore, resolveMyStore } from './my-store.js';
import { initFooterStore } from './footer-store.js';
import { adviceNear } from './specialists.js';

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

  // Everything below the map is measured from your own store.
  const view = { tab: 0, recommendedTrade: undefined, update: null };
  const home = () => resolveMyStore(storage, data, stores);

  // Kinds of help, with the closest place on the map; no invented business names (round 3, A4).
  function helpList() {
    return el('ul', { className: 'pro-list' }, ...data.professionals.map((pro) => {
      const from = home();
      const closest = nearest(partners.filter((p) => p.trade === pro.trade), from);
      const link = closest && el('a', { className: 'pro-site', href: `klusser.html?id=${closest.id}` }, 'Meer over deze hulp');
      link?.setAttribute('aria-label', `Meer over deze hulp: ${pro.trade} in ${closest.city}`);
      return el('li', {},
        el('h3', {}, `${pro.trade} in de buurt`),
        el('p', { className: 'pro-specialty' }, pro.specialty),
        el('ul', { className: 'pro-skills' }, ...pro.skills.map((skill) => el('li', {}, skill))),
        ...(closest ? [el('p', { className: 'pro-distance' }, `Dichtstbij: ${closest.city}, ${kmText(distanceKm(from, closest))}`), link] : []));
    }));
  }

  function adviceList() {
    const from = home();
    return el('ul', { className: 'trade-list' }, ...adviceNear(specialists, stores, from, view.recommendedTrade).map((t) => {
      const where = !t.store ? []
        : t.store === from ? [el('span', { className: 'trade-where is-mine' }, `In HUBO ${t.store.name}`)]
          : [button('trade-where', `HUBO ${t.store.name}, ${kmText(t.km)}`, () => locator?.select(t.store.id, { scroll: true }))];
      return el('li', {}, el('h4', {}, t.label), el('p', { className: 'trade-help' }, t.help), ...where);
    }));
  }

  // Two tabs: one tab stop, arrow keys move between them.
  function tabbed(...parts) {
    const tabs = parts.map(({ label }, i) => {
      const tab = button('', label, () => show(i));
      tab.id = `winkel-tab-${i}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', `winkel-panel-${i}`);
      return tab;
    });
    const panels = parts.map(({ content }, i) => {
      const panel = el('div', { id: `winkel-panel-${i}`, className: 'winkel-panel' }, ...content);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', `winkel-tab-${i}`);
      return panel;
    });
    function show(index) {
      view.tab = index;
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
        panels[i].hidden = i !== index;
      });
    }
    const bar = el('div', { className: 'winkel-tabs' }, ...tabs);
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-labelledby', 'winkel-help-title');
    bar.addEventListener('keydown', (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      show((view.tab + step + tabs.length) % tabs.length);
      tabs[view.tab].focus();
    });
    show(view.tab);
    return [bar, ...panels];
  }

  // The map is built once; choosing a profile only moves the chosen store.
  const locator = stores.length
    ? createStoreLocator({
      document, stores, partners, L, mineId: getMyStore(storage), homeId: home()?.id,
      onSelect: (store, { chosen } = {}) => {
        if (!chosen) return;
        setMyStore(storage, store.id, document);
        initFooterStore(document, storage, data, stores);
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
    const trades = el('div', { className: 'trades' });
    const help = el('div', { className: 'help' });
    view.update = () => {
      trades.replaceChildren(...(specialists.length ? [el('h3', {}, 'Advies per vakgebied'), adviceList()] : []));
      help.replaceChildren(helpList());
    };
    view.update();
    root.replaceChildren(
      ...(locator ? [locator.section] : []),
      el('section', { className: 'winkel-section winkel-help' },
        el('h2', { id: 'winkel-help-title' }, 'Hulp bij je klus'),
        ...tabbed(
          { label: 'Advies in de winkel', content: [el('div', { className: 'advisor-grid' }, ...advisors.map((a) => advisorCard(a, a.id === id))), trades] },
          { label: 'Hulp aan huis', content: [el('p', {}, 'Lukt het zelf niet, of wil je hulp bij een deel van de klus?'), help] }
        ))
    );
    if (locator) {
      const homeId = home()?.id ?? data.stores[0].id;
      const first = linked ?? homeId;
      locator.setMine(getMyStore(storage), homeId);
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
