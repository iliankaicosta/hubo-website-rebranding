// Page "Winkels en advies" (US-04.1, US-04.3, US-04.4): store map, advisors, advice per trade, a concept appointment and help nearby.
import { findProfile, getStoredProfileId } from './profile.js';
import { openAppointment } from './appointment.js';
import { createStoreLocator } from './store-locator-view.js';
import { distanceKm, kmText, nearest } from './store-locator.js';
import { getMyStore, setMyStore, resolveMyStore } from './my-store.js';
import { initFooterStore } from './footer-store.js';
import { adviceIn } from './specialists.js';
import { loadProjects } from './project-state.js';
import { showPage } from './show-page.js';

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

  function advisorCard(advisor, recommended) {
    const open = button('btn-secondary btn-solid', 'Maak een afspraak', () => openAppointment({ document, data, advisor, store: home(), opener: open }));
    // The photo does the same as the button; the button stays the keyboard stop.
    const photo = button('advisor-photo', '', () => openAppointment({ document, data, advisor, store: home(), opener: photo, focusBack: open }));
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
  const view = { tab: 0, jobTrade: undefined, update: null };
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

  function advice() {
    const store = home();
    if (!store || !specialists.length) return [];
    return [
      el('h3', {}, `Advies per vakgebied in HUBO ${store.name}`),
      el('ul', { className: 'trade-list' }, ...adviceIn(specialists, data.advisors, store, view.jobTrade).map((t) => el('li', {},
        el('h4', {}, t.label),
        el('p', { className: 'trade-help' }, t.help),
        ...(t.advisor ? [el('p', { className: 'trade-who' }, `Vraag naar ${t.advisor.name}`)] : [])))),
    ];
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

  // The job you need advice on: the one in the link ("?klus=", empty for a job we do not know), or else a job that is
  // not finished: the one you are busy with in the planner, your own plan, or the example of the profile.
  let asked = params.get('klus');
  function currentJob() {
    const open = loadProjects(data, storage).filter((p) => p.status !== 'afgerond');
    const mine = open.filter((p) => p.own);
    const id = asked ?? (mine.find((p) => p.draft) ?? mine[0] ?? open[0])?.projectId;
    return data.projects.find((p) => p.id === id);
  }

  function render() {
    const job = currentJob();
    const id = job?.advisorId;
    const advisors = [...data.advisors].sort((a, b) => (b.id === id) - (a.id === id));
    view.jobTrade = job?.trade;
    const trades = el('div', { className: 'trades' });
    const help = el('div', { className: 'help' });
    view.update = () => {
      trades.replaceChildren(...advice());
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
    if (!event.target.closest?.('header button[data-profile]')) return;
    asked = null; // the job in the link was of the other profile
    render();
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
    })
    .finally(() => showPage(document));
}
