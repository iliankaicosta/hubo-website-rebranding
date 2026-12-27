// The store locator on "Winkels en advies" (US-04.3): a Leaflet map, a searchable list and a detail card.
// Colors live in styles.css (marker classes); nothing here sets a color. Data never goes through innerHTML.
import { byDistance, distanceKm, kmText, nearest, openStatus, routeUrl, searchStores, weekHours } from './store-locator.js';
import { actionIcon } from './action-icons.js';

const BELGIUM = { center: [50.65, 4.5], zoom: 8 };
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '© OpenStreetMap-bijdragers';
const STORE_ZOOM = 12;
// The list starts with your own store and the closest ones; "Toon meer winkels" adds a page.
const FIRST_STORES = 4;
const MORE_STORES = 10;

// Belgian numbers: 09 229 31 39, 015 55 78 55, 0479 12 34 56
function formatPhone(phone) {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10) return digits.replace(/(\d{4})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4');
  if (/^0[2349]/.test(digits)) return digits.replace(/(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4');
  return digits.replace(/(\d{3})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4');
}

// The route button (pill with a route icon), used on the store card, in the popup and in the specialist panel.
export function routeButton(document, store, className = '') {
  const link = document.createElement('a');
  link.className = `btn-route ${className}`.trim();
  link.setAttribute('href', routeUrl(store));
  link.setAttribute('target', '_blank');
  link.setAttribute('rel', 'noopener');
  link.setAttribute('aria-label', `Route naar HUBO ${store.name} in Google Maps (opent in nieuw tabblad)`);
  link.append(actionIcon(document, 'route'), document.createTextNode('Route'));
  return link;
}

export function createStoreLocator({ document, stores, partners, L, mineId: startMineId = null, homeId: startHomeId = null, onSelect = () => {} }) {
  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  };
  const button = (className, text, onClick) => {
    const node = el('button', { type: 'button', className }, text);
    node.addEventListener('click', onClick);
    return node;
  };
  // Smooth scrolling, unless the visitor asked for less motion (prefers-reduced-motion).
  const scrollBehavior = () => (document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  const byId = new Map(stores.map((store) => [store.id, store]));

  const markers = new Map();
  let map = null;
  let partnerLayer = null;
  let selectedId = null;
  let mineId = startMineId;
  // Distances count from your own store, or from where you are after "Gebruik mijn locatie".
  let home = byId.get(startHomeId) ?? null;
  let here = null;
  let shownCount = FIRST_STORES;

  // List with search
  const items = new Map(stores.map((store) => {
    const button = el('button', { type: 'button', className: 'store-item' },
      el('strong', {}, store.name),
      el('span', { className: 'store-item-note' }),
      el('span', {}, `${store.street}, ${store.postalCode} ${store.city}`));
    button.dataset.store = store.id;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => select(store.id));
    return [store.id, el('li', {}, button)];
  }));
  const list = el('ul', { className: 'store-list' });
  const empty = el('p', { className: 'store-empty', hidden: true }, 'Geen winkel gevonden. Probeer een andere naam of postcode.');
  const search = el('input', { id: 'store-search', type: 'search', autocomplete: 'off' });
  search.addEventListener('input', () => { shownCount = FIRST_STORES; showList(); });
  const more = button('store-more btn-secondary', 'Toon meer winkels', () => {
    const before = [...list.children];
    shownCount += MORE_STORES;
    showList();
    [...list.children].find((item) => !before.includes(item))?.firstChild.focus();
  });

  function noteFor(store) {
    if (store.id === mineId) return 'Jouw winkel';
    if (!mineId && store === home) return 'Nu ingesteld'; // the store the site uses until you choose one
    const from = here ?? home;
    return from && from !== store ? kmText(distanceKm(from, store)) : '';
  }

  function showList() {
    const found = byDistance(searchStores(stores, search.value), here ?? home);
    const page = found.slice(0, shownCount);
    // The store in the card is always in the list, also when it is far away.
    const selected = found.find((store) => store.id === selectedId);
    if (selected && !page.includes(selected)) page.push(selected);
    for (const store of page) items.get(store.id).querySelector('.store-item-note').textContent = noteFor(store);
    list.replaceChildren(...page.map((store) => items.get(store.id)));
    empty.hidden = found.length > 0;
    more.hidden = page.length >= found.length;
  }

  // "Gebruik mijn locatie": the location stays in the browser and is not kept.
  const geolocation = document.defaultView?.navigator?.geolocation;
  const locateStatus = el('p', { className: 'store-locate-status' });
  locateStatus.setAttribute('role', 'status');
  const locate = geolocation && button('store-locate btn-secondary', 'Gebruik mijn locatie', () => {
    locate.disabled = true;
    locateStatus.textContent = 'We zoeken je locatie...';
    geolocation.getCurrentPosition(({ coords }) => {
      locate.disabled = false;
      here = { lat: coords.latitude, lon: coords.longitude };
      search.value = '';
      shownCount = FIRST_STORES;
      const closest = nearest(stores, here);
      select(closest.id);
      showList();
      locateStatus.textContent = `Dichtstbij: HUBO ${closest.name}, ${kmText(distanceKm(here, closest))}.`;
    }, () => {
      locate.disabled = false;
      locateStatus.textContent = 'Je locatie is niet beschikbaar. Zoek op naam of postcode.';
    }, { timeout: 10000, maximumAge: 300000 });
  });
  showList();

  // Partner filter
  const partnerToggle = el('input', { id: 'partner-toggle', type: 'checkbox', checked: true });
  partnerToggle.addEventListener('change', showPartners);
  function showPartners() {
    if (!partnerLayer) return;
    if (partnerToggle.checked) partnerLayer.addTo(map);
    else partnerLayer.remove();
  }

  // Detail card
  const card = el('div', { className: 'store-card' });
  card.setAttribute('aria-live', 'polite');
  function showCard(store) {
    const status = openStatus(store, new Date());
    const today = new Date().getDay();
    const rows = weekHours(store).map((row) => {
      const cell = (text) => (row.index === today ? el('strong', {}, text) : text);
      return el('tr', {}, el('th', { scope: 'row' }, cell(row.day)), el('td', {}, cell(row.text)));
    });
    const route = routeButton(document, store, 'store-route');
    const mine = store.id === mineId
      ? el('span', { className: 'store-mine' }, 'Dit is jouw winkel')
      : button('store-pick btn-primary', 'Kies deze winkel', () => select(store.id, { choose: true }));
    card.replaceChildren(
      el('h3', {}, `HUBO ${store.name}`),
      el('p', { className: `store-status ${status.open ? 'is-open' : 'is-closed'}` }, status.label),
      el('p', {}, `${store.street}, ${store.postalCode} ${store.city}`),
      el('p', {}, el('a', { className: 'store-phone', href: `tel:+32${store.phone.replace(/^0/, '')}` }, `Bel ${formatPhone(store.phone)}`)),
      el('table', { className: 'store-hours' }, el('caption', {}, 'Openingsuren'), el('tbody', {}, ...rows)),
      el('p', { className: 'store-actions' }, mine, route)
    );
  }

  const icon = (kind, selected) => L.divIcon({
    className: `${kind}-marker${selected ? ' is-selected' : ''}`,
    iconSize: selected ? [34, 34] : [24, 24],
    html: '',
  });
  const tooltip = (text) => el('span', {}, text);

  // The info card on a marker: the essentials and the two actions. Built when the popup opens.
  function popupFor(store) {
    const status = openStatus(store, new Date());
    const pick = button('store-pick btn-secondary btn-solid', 'Kies deze winkel', () => {
      markers.get(store.id)?.closePopup?.();
      select(store.id, { scroll: true, choose: true });
    });
    return el('div', { className: 'store-popup' },
      el('strong', { className: 'store-popup-name' }, `HUBO ${store.name}`),
      el('span', { className: `store-status ${status.open ? 'is-open' : 'is-closed'}` }, status.label),
      el('span', {}, `${store.street}, ${store.postalCode} ${store.city}`),
      el('a', { className: 'store-popup-phone', href: `tel:+32${store.phone.replace(/^0/, '')}` }, formatPhone(store.phone)),
      el('span', { className: 'store-popup-actions' },
        pick,
        routeButton(document, store, 'store-popup-route')));
  }

  function select(id, { scroll = false, choose = false } = {}) {
    const store = byId.get(id);
    if (!store) return;
    if (choose) {
      mineId = id;
      home = store;
      here = null;
      locateStatus.textContent = '';
    }
    if (selectedId && markers.has(selectedId)) markers.get(selectedId).setIcon(icon('store', false)).setZIndexOffset?.(0);
    selectedId = id;
    markers.get(id)?.setIcon(icon('store', true)).setZIndexOffset?.(1000);
    for (const [storeId, li] of items) li.firstChild.setAttribute('aria-pressed', String(storeId === id));
    if (choose || !list.contains(items.get(id))) showList();
    showCard(store);
    map?.setView([store.lat, store.lon], STORE_ZOOM);
    if (scroll) card.scrollIntoView?.({ behavior: scrollBehavior(), block: 'nearest' });
    onSelect(store, { chosen: choose });
  }

  const siteLink = (partner) => {
    const a = el('a', {}, 'Meer over deze hulp');
    a.setAttribute('href', `klusser.html?id=${partner.id}`);
    return a;
  };

  // What a local partner knows and what you can get there.
  const partnerPopup = (partner) => el('div', { className: 'partner-popup' },
    el('strong', {}, `${partner.trade} in ${partner.city}`),
    el('p', {}, `Je kunt hier terecht voor: ${(partner.offers ?? []).join(', ')}`),
    el('p', {}, `Materieel: ${(partner.tools ?? []).join(', ')}`),
    siteLink(partner));

  const legendItem = (kind, text) => el('li', {}, el('span', { className: `legend-mark ${kind}` }), text);
  const legend = el('ul', { className: 'map-legend' },
    legendItem('store-marker', 'HUBO-winkel'),
    legendItem('store-marker is-selected', 'Jouw gekozen winkel'),
    legendItem('partner-marker', 'Lokale kluspartner: advies, materiaal, uitlenen of uitvoeren'));

  const mapElement = el('div', { id: 'store-map-leaflet' });
  mapElement.setAttribute('role', 'region');
  mapElement.setAttribute('aria-label', 'Kaart van alle HUBO-winkels in België. Kies een winkel met de lijst naast of onder de kaart.');

  // The map needs its element in the page, so it starts after the section is mounted.
  function start() {
    if (map || !L) return;
    map = L.map(mapElement).setView(BELGIUM.center, BELGIUM.zoom);
    L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(map);
    const storeLayer = L.layerGroup();
    for (const store of stores) {
      const marker = L.marker([store.lat, store.lon], { icon: icon('store', false), keyboard: false })
        .bindTooltip(tooltip(store.name))
        .bindPopup(() => popupFor(store));
      markers.set(store.id, marker);
      storeLayer.addLayer(marker);
    }
    storeLayer.addTo(map);
    partnerLayer = L.layerGroup();
    for (const partner of partners) {
      partnerLayer.addLayer(L.marker([partner.lat, partner.lon], { icon: icon('partner', false), keyboard: true })
        .bindTooltip(tooltip(`${partner.trade} in ${partner.city}`))
        .bindPopup(() => partnerPopup(partner)));
    }
    showPartners();
    if (selectedId) select(selectedId);
  }

  const section = el('section', { id: 'kluspartners', className: 'winkel-section winkel-locator' },
    el('h2', {}, 'Vind jouw winkel'),
    el('div', { className: 'locator-columns' },
      el('div', { className: 'locator-map' }, mapElement, legend),
      el('div', { className: 'locator-side' },
        el('label', { htmlFor: 'store-search' }, 'Zoek op naam of postcode'),
        search,
        ...(locate ? [locate] : []),
        locateStatus,
        el('label', { className: 'partner-toggle', htmlFor: 'partner-toggle' }, partnerToggle, el('span', {}, 'Toon kluspartners')),
        empty,
        list,
        more)),
    card,
    el('p', { className: 'store-source' },
      'Kaart: © OpenStreetMap-bijdragers.'));

  return {
    section,
    select,
    start,
    // A search from the home page continues here.
    searchFor(query) { search.value = query; showList(); },
    refresh: () => map?.invalidateSize(),
    // The chosen store changed elsewhere (another profile): update the list and the card.
    setMine(id, homeId = id) {
      mineId = id;
      home = byId.get(homeId) ?? null;
      showList();
      if (selectedId) showCard(byId.get(selectedId));
    },
  };
}
