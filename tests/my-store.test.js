// Ronde 6 (T5), US-04.6: "Mijn winkel" is kept per profile and shown everywhere.
// Agreed interface (not built yet):
//   src/js/my-store.js: getMyStore(storage) -> store id or null; setMyStore(storage, storeId) -> boolean.
//     Key: `hubo-winkel:<profielid>` (guest: `hubo-winkel:gast`).
//   src/js/footer-store.js: initFooterStore(document, storage, data, stores) fills `footer p.footer-store`
//     with "Mijn winkel: <naam>, <adres>, <uren van vandaag>" and a link to winkel.html. main.js uses the module.
//   Route button: `a.store-route.btn-route` (card) and `a.store-popup-route.btn-route` (popup), each with an svg.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const partners = JSON.parse(read('data/partners.json'));
const specialists = JSON.parse(read('data/specialists.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const storeOf = (id) => stores.find((s) => s.id === id);

function fakeLeaflet() {
  const views = [];
  const markers = [];
  const container = () => {
    const c = { children: new Set(), parent: null };
    c.addLayer = (l) => { c.children.add(l); l.parent = c; return c; };
    c.removeLayer = (l) => { c.children.delete(l); l.parent = null; return c; };
    c.addTo = (t) => { t.addLayer(c); return c; };
    c.remove = () => { c.parent?.removeLayer(c); return c; };
    return c;
  };
  const L = {
    map() {
      const m = container();
      m.isMap = true;
      for (const name of ['panTo', 'fitBounds', 'invalidateSize', 'on']) m[name] = () => m;
      for (const name of ['setView', 'flyTo']) m[name] = (ll) => { views.push({ name, lat: ll[0] ?? ll.lat, lon: ll[1] ?? ll.lon ?? ll.lng }); return m; };
      return m;
    },
    tileLayer: () => { const t = container(); t.addTo = (m) => { m.addLayer(t); return t; }; return t; },
    divIcon: (o) => ({ ...o, isIcon: true }),
    icon: (o) => ({ ...o, isIcon: true }),
    layerGroup: () => container(),
    marker(latlng, opts = {}) {
      const handlers = {};
      const mk = {
        latlng, opts, icon: opts.icon, parent: null, popupContent: null,
        addTo: (t) => { t.addLayer(mk); return mk; },
        remove: () => { mk.parent?.removeLayer(mk); return mk; },
        setIcon: (i) => { mk.icon = i; return mk; },
        on: (ev, fn) => { handlers[ev] = fn; return mk; },
        bindTooltip: () => mk,
        bindPopup: (c) => { mk.popupContent = c; return mk; },
        openPopup: () => mk, closePopup: () => mk, getElement: () => null,
        fire: (ev) => handlers[ev]?.({ target: mk }),
        popupElement: () => (typeof mk.popupContent === 'function' ? mk.popupContent(mk) : mk.popupContent),
      };
      markers.push(mk);
      return mk;
    },
  };
  const lastView = () => views[views.length - 1];
  const markerOf = (store) => markers.find((m) => (m.latlng[0] ?? m.latlng.lat) === store.lat && /store-marker/.test(String(m.icon?.className ?? '')));
  return { L, views, lastView, markerOf };
}

async function open({ profile, saved } = {}) {
  const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
  w.Element.prototype.scrollIntoView = () => {};
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  if (saved) w.localStorage.setItem(`hubo-winkel:${profile ?? 'gast'}`, saved);
  const fake = fakeLeaflet();
  w.L = fake.L;
  const { initWinkelPage } = await load('winkel-page.js');
  await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners, specialists, L: fake.L });
  return { w, fake };
}

describe('TC-04.6.a: my store is kept per profile and the map starts there', () => {
  it('getMyStore and setMyStore use hubo-winkel:<profielid>', async () => {
    const { getMyStore, setMyStore } = await load('my-store.js');
    const w = new JSDOM('', { url: 'http://localhost/' }).window;
    expect(getMyStore(w.localStorage)).toBeNull();
    w.localStorage.setItem('hubo-profile', 'karim');
    expect(setMyStore(w.localStorage, 'aalst')).toBe(true);
    expect(w.localStorage.getItem('hubo-winkel:karim')).toBe('aalst');
    expect(getMyStore(w.localStorage)).toBe('aalst');
    w.localStorage.setItem('hubo-profile', 'emma');
    expect(getMyStore(w.localStorage)).toBeNull();
  });

  it('starts the map on the saved store and shows it in .store-card', async () => {
    const { w, fake } = await open({ profile: 'emma', saved: 'aalst' });
    const aalst = storeOf('aalst');
    expect(fake.lastView()).toMatchObject({ lat: aalst.lat, lon: aalst.lon });
    expect(flat($(w, 'main .store-card').textContent)).toContain(aalst.street);
  });

  it('without a saved store it starts on the default store Wilrijk (decision Ilian 20 dec)', async () => {
    const { w, fake } = await open({ profile: 'karim' });
    const wilrijk = storeOf('wilrijk');
    expect(fake.lastView()).toMatchObject({ lat: wilrijk.lat, lon: wilrijk.lon });
    expect(flat($(w, 'main .store-card').textContent)).toContain(wilrijk.street);
  });

  it('choosing a store in the popup saves it for this profile', async () => {
    const { w, fake } = await open({ profile: 'jeroen' });
    const mk = fake.markerOf(storeOf('lier'));
    mk.fire('click');
    mk.popupElement().querySelector('button.store-pick').click();
    expect(w.localStorage.getItem('hubo-winkel:jeroen')).toBe('lier');
  });

  it('a saved choice wins over the advisor store after a reload', async () => {
    const { w, fake } = await open({ profile: 'jeroen' });
    const mk = fake.markerOf(storeOf('lier'));
    mk.fire('click');
    mk.popupElement().querySelector('button.store-pick').click();
    const again = fakeLeaflet();
    const { initWinkelPage } = await load('winkel-page.js');
    await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners, specialists, L: again.L });
    expect(again.lastView()).toMatchObject({ lat: storeOf('lier').lat, lon: storeOf('lier').lon });
  });
});

describe('TC-04.6.b: the footer shows my store on every page', () => {
  const pages = readdirSync(src).filter((f) => f.endsWith('.html'));

  it.each(pages)('%s: footer p.footer-store shows the real store with a link to winkel.html', async (file) => {
    const { initFooterStore } = await load('footer-store.js');
    const w = new JSDOM(read(file), { url: `http://localhost/${file}` }).window;
    w.localStorage.setItem('hubo-profile', 'emma');
    w.localStorage.setItem('hubo-winkel:emma', 'aalst');
    initFooterStore(w.document, w.localStorage, data, stores);
    const p = $(w, 'footer p.footer-store');
    expect(p, 'footer p.footer-store').not.toBeNull();
    const text = flat(p.textContent);
    const aalst = storeOf('aalst');
    expect(text).toMatch(/^HUBO /); // Changed 22 Dec: the heading above it already says "Jouw winkel"
    expect(text).toContain(aalst.name);
    expect(text).toContain(aalst.street);
    expect(text).toMatch(/\d{1,2}[:u.]\d{2}|\d{1,2}u/);
    expect(p.querySelector('a')?.getAttribute('href')).toBe('winkel.html');
    expect(text).not.toContain('Voorbeeldstad');
  });

  it('without a choice the footer shows the default store Wilrijk', async () => {
    const { initFooterStore } = await load('footer-store.js');
    const w = new JSDOM(read('index.html'), { url: 'http://localhost/index.html' }).window;
    w.localStorage.setItem('hubo-profile', 'karim');
    initFooterStore(w.document, w.localStorage, data, stores);
    expect(flat($(w, 'footer p.footer-store').textContent)).toContain(storeOf('wilrijk').name);
  });

  it('main.js loads the footer-store module', () => {
    expect(read('js/main.js')).toContain('footer-store');
  });

  it('"Voorbeeldstad" is in no html or js file of src', () => {
    const files = [
      ...readdirSync(src).filter((f) => f.endsWith('.html')),
      ...readdirSync(resolve(src, 'js')).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`),
    ];
    for (const f of files) expect(read(f), f).not.toContain('Voorbeeldstad');
  });
});

describe('TC-04.6.c: the route button is a button with an icon', () => {
  it('the store card has a.store-route.btn-route with an svg and no a.store-site', async () => {
    const { w } = await open({ profile: 'emma' });
    const route = $(w, 'main a.store-route');
    expect(route.classList.contains('btn-route')).toBe(true);
    expect(route.querySelector('svg'), 'svg icon').not.toBeNull();
    expect(flat(route.textContent)).toContain('Route');
    expect($(w, 'a.store-site')).toBeNull();
    expect($(w, 'main').textContent).not.toContain('Bekijk op hubo.be');
  });

  it('the popup has a.store-popup-route.btn-route with an svg', async () => {
    const { fake } = await open({ profile: 'emma' });
    const mk = fake.markerOf(storeOf('aalst'));
    mk.fire('click');
    const route = mk.popupElement().querySelector('a.store-popup-route');
    expect(route?.classList.contains('btn-route')).toBe(true);
    expect(route.querySelector('svg')).not.toBeNull();
  });

  it('the source line no longer mentions hubo.be but keeps OpenStreetMap', async () => {
    const { w } = await open({ profile: 'emma' });
    const text = flat($(w, 'main').textContent);
    expect(text).not.toContain('Winkelgegevens: hubo.be');
    expect(text).toContain('OpenStreetMap');
  });
});
