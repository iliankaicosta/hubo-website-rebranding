// Ronde 6, story US-04.3: map of all real HUBO stores with search, route link and local partners.
// Agreed interface (not built yet):
//   src/js/store-locator.js exports searchStores(stores, query), openStatus(store, date), routeUrl(store)
//   src/data/partners.json is an array of { id, name, trade, city, lat, lon, tools[], example: true }
//   initWinkelPage({ document, data, storage, stores, partners, L }) gets the store list, partners and Leaflet injected.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];

// Minimal Leaflet stub: records layers so tests can see what is on the map.
function fakeLeaflet() {
  const markers = [];
  const calls = [];
  const container = () => {
    const c = { children: new Set(), parent: null };
    c.addLayer = (l) => { c.children.add(l); l.parent = c; return c; };
    c.removeLayer = (l) => { c.children.delete(l); l.parent = null; return c; };
    c.clearLayers = () => { for (const l of [...c.children]) c.removeLayer(l); return c; };
    c.addTo = (t) => { t.addLayer(c); return c; };
    c.remove = () => { c.parent?.removeLayer(c); return c; };
    return c;
  };
  const onMap = (l) => { for (let n = l; n; n = n.parent) if (n.isMap) return true; return false; };
  const L = {
    map() {
      const m = container();
      m.isMap = true;
      for (const name of ['setView', 'flyTo', 'panTo', 'fitBounds']) m[name] = (...a) => { calls.push({ name, args: a }); return m; };
      m.invalidateSize = () => m;
      m.on = () => m;
      return m;
    },
    tileLayer: () => { const t = container(); t.addTo = (m) => { m.addLayer(t); return t; }; return t; },
    divIcon: (o) => ({ ...o, isIcon: true }),
    icon: (o) => ({ ...o, isIcon: true }),
    layerGroup: () => container(),
    featureGroup: () => container(),
    latLng: (lat, lon) => ({ lat, lng: lon }),
    latLngBounds: () => ({}),
    marker(latlng, opts = {}) {
      const handlers = {};
      const mk = {
        latlng, opts, icon: opts.icon, parent: null,
        addTo: (t) => { t.addLayer(mk); return mk; },
        remove: () => { mk.parent?.removeLayer(mk); return mk; },
        setIcon: (i) => { mk.icon = i; return mk; },
        on: (ev, fn) => { handlers[ev] = fn; return mk; },
        bindTooltip: () => mk, bindPopup: (content) => { mk.popupContent = content; return mk; },
        getElement: () => null,
        fire: (ev) => handlers[ev]?.({ target: mk }),
      };
      markers.push(mk);
      return mk;
    },
  };
  const cls = (m) => String(m.icon?.className ?? '');
  return {
    L, calls, markers,
    storeMarkers: () => markers.filter((m) => onMap(m) && /store-marker/.test(cls(m))),
    partnerMarkers: () => markers.filter((m) => onMap(m) && /partner-marker/.test(cls(m))),
    selectedMarkers: () => markers.filter((m) => onMap(m) && /store-marker/.test(cls(m)) && /selected/.test(cls(m))),
  };
}

let partners;
const loadPartners = () => (partners ??= JSON.parse(read('data/partners.json')));

async function open() {
  const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
  const fake = fakeLeaflet();
  w.L = fake.L;
  (await load('profile-menu.js')).initProfileMenu(w.document, w.localStorage, data);
  const { initWinkelPage } = await load('winkel-page.js');
  await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners: loadPartners(), L: fake.L });
  return { w, fake };
}
const listItems = (w) => $$(w, 'main ul.store-list button');
const search = (w, text) => {
  const input = $(w, '#store-search');
  input.value = text;
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
};
const toggle = (w) => $$(w, 'main input[type="checkbox"]').find((c) => /kluspartners/i.test(flat(c.labels[0]?.textContent)));

describe('TC-04.3.a: the store data', () => {
  it('has 160 stores with name, address, Belgian coordinates and opening hours', () => {
    expect(stores).toHaveLength(160);
    for (const s of stores) {
      expect(s.name && s.street && s.postalCode && s.city && s.url, s.id).toBeTruthy();
      expect(s.lat).toBeGreaterThan(49.4);
      expect(s.lat).toBeLessThan(51.6);
      expect(s.lon).toBeGreaterThan(2.5);
      expect(s.lon).toBeLessThan(6.5);
      for (const day of ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo']) expect(s.hours[day], `${s.id} ${day}`).toBeDefined();
    }
  });
});

describe('searching stores', () => {
  it('TC-04.3.c: finds Mechelen by name', async () => {
    const { searchStores } = await load('store-locator.js');
    const found = searchStores(stores, 'Mechelen');
    expect(found.map((s) => s.id)).toContain('mechelen');
    expect(found.length).toBeGreaterThan(0);
    expect(found.length).toBeLessThan(10);
  });
  it('TC-04.3.c: finds a store by postcode', async () => {
    const { searchStores } = await load('store-locator.js');
    expect(searchStores(stores, '2800').map((s) => s.id)).toEqual(['mechelen']);
  });
  it('ignores capitals and accents', async () => {
    const { searchStores } = await load('store-locator.js');
    expect(searchStores(stores, 'MECHELEN').map((s) => s.id)).toContain('mechelen');
    expect(searchStores(stores, 'chenee').map((s) => s.name)).toContain('Chênée');
  });
  it('gives all stores back for an empty search and none for nonsense', async () => {
    const { searchStores } = await load('store-locator.js');
    expect(searchStores(stores, '')).toHaveLength(160);
    expect(searchStores(stores, 'zzzzqq')).toHaveLength(0);
  });
});

describe('opening status', () => {
  const aalst = () => stores.find((s) => s.id === 'aalst'); // Saturday 08:30-18:00, Sunday 09:00-12:30
  it('says open until closing time during opening hours', async () => {
    const { openStatus } = await load('store-locator.js');
    const status = openStatus(aalst(), new Date(2026, 11, 19, 10, 0)); // Saturday
    expect(status.open).toBe(true);
    expect(status.label).toBe('Open tot 18u00');
  });
  it('says closed and when it opens tomorrow after closing time', async () => {
    const { openStatus } = await load('store-locator.js');
    const status = openStatus(aalst(), new Date(2026, 11, 19, 19, 30));
    expect(status.open).toBe(false);
    expect(status.label).toBe('Gesloten, opent morgen om 9u00');
  });
});

describe('route link', () => {
  it('builds a Google Maps route to the store coordinates', async () => {
    const { routeUrl } = await load('store-locator.js');
    const s = stores[0];
    expect(routeUrl(s)).toBe(`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`);
  });
});

describe('local partners data', () => {
  // Changed 21 dec (Ilian): many more local businesses, to fill the gaps without a HUBO store.
  it('has many example partners with place and tools', () => {
    const list = loadPartners();
    expect(list.length).toBeGreaterThanOrEqual(100);
    for (const p of list) {
      expect(p.id && p.trade && p.city, p.id).toBeTruthy();
      expect(typeof p.lat).toBe('number');
      expect(typeof p.lon).toBe('number');
      expect(Array.isArray(p.tools) && p.tools.length > 0, p.id).toBe(true);
      expect(p.example).toBe(true);
    }
  });
});

describe('the winkel page', () => {
  it('loads Leaflet from the vendor folder', () => {
    const html = read('winkel.html');
    expect(html).toMatch(/<script[^>]+src="vendor\/leaflet\/leaflet\.js"/);
    expect(html).toMatch(/<link[^>]+href="vendor\/leaflet\/leaflet\.css"/);
  });

  it('TC-04.3.b: shows a map with one marker per store and a short list', async () => {
    const { w, fake } = await open();
    expect($(w, '#store-map-leaflet')).toBeTruthy();
    expect(fake.storeMarkers()).toHaveLength(160);
    expect(listItems(w)).toHaveLength(4); // changed 22 Dec: the rest is behind "Toon meer winkels"
  });

  it('TC-04.3.b: the map has a text alternative and credits OpenStreetMap', async () => {
    const { w } = await open();
    const mapEl = $(w, '#store-map-leaflet');
    expect(flat(mapEl.getAttribute('aria-label') ?? mapEl.getAttribute('aria-labelledby'))).not.toBe('');
    expect($(w, 'main').textContent).toContain('OpenStreetMap');
  });

  it('TC-04.3.b: choosing a store in the list shows address, phone, hours, status and the route', async () => {
    const { w, fake } = await open();
    const { routeUrl } = await load('store-locator.js');
    const mechelen = stores.find((s) => s.id === 'mechelen');
    search(w, '2800');
    const item = listItems(w).find((b) => flat(b.textContent).includes('Mechelen') && flat(b.textContent).includes('2800'));
    item.click();
    const card = flat($(w, 'main .store-card').textContent);
    expect(card).toContain(mechelen.street);
    expect(card).toContain(mechelen.postalCode);
    expect(card).toContain(mechelen.phone.slice(0, 3));
    expect(card).toMatch(/Open tot|Gesloten/);
    expect(card).toMatch(/ma/i);
    expect($(w, 'main a.store-route').getAttribute('href')).toBe(routeUrl(mechelen));
    expect(item.getAttribute('aria-pressed')).toBe('true');
    expect(listItems(w).filter((b) => b.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
    expect(fake.calls.some((c) => ['setView', 'flyTo', 'panTo'].includes(c.name))).toBe(true);
  });

  // Changed: US-04.5, a marker click opens an info card; "Kies deze winkel" in it chooses the store.
  it('TC-04.3.b: choosing a store from its marker card chooses that store and colours it differently', async () => {
    const { w, fake } = await open();
    const mk = fake.storeMarkers()[5];
    mk.fire('click');
    const card = typeof mk.popupContent === 'function' ? mk.popupContent(mk) : mk.popupContent;
    card.querySelector('button.store-pick').click();
    expect(fake.selectedMarkers()).toHaveLength(1);
    expect(listItems(w).filter((b) => b.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
    expect($(w, 'main a.store-route').getAttribute('href')).toContain(`destination=${mk.latlng[0] ?? mk.latlng.lat},`);
  });

  it('TC-04.3.c: searching "Mechelen" or "2800" keeps only matching stores in the list', async () => {
    const { w } = await open();
    expect($(w, 'label[for="store-search"]')).toBeTruthy();
    search(w, 'Mechelen');
    const n = listItems(w).length;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(10);
    search(w, '2800');
    expect(listItems(w)).toHaveLength(1);
    expect(flat(listItems(w)[0].textContent)).toContain('Mechelen');
  });

  it('TC-04.3.d: partner markers appear and disappear with the checkbox', async () => {
    const { w, fake } = await open();
    const box = toggle(w);
    expect(box, 'checkbox "Toon kluspartners"').toBeTruthy();
    const count = loadPartners().length;
    if (!box.checked) box.click();
    expect(fake.partnerMarkers()).toHaveLength(count);
    box.click();
    expect(fake.partnerMarkers()).toHaveLength(0);
    box.click();
    expect(fake.partnerMarkers()).toHaveLength(count);
  });
});
