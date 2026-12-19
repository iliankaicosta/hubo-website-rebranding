// Ronde 6 (T5), US-04.5: a marker opens an info card on the map; "Kies deze winkel" chooses the store.
// Agreed form: the locator calls marker.bindPopup(content) with a DOM element (or a function returning one).
// Like real Leaflet, a click on a marker with a bound popup opens it. The popup holds the name, address,
// today's open/closed, a phone link, button.store-pick "Kies deze winkel" and a link "Route".
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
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

function fakeLeaflet() {
  const markers = [];
  const container = () => {
    const c = { children: new Set(), parent: null };
    c.addLayer = (l) => { c.children.add(l); l.parent = c; return c; };
    c.removeLayer = (l) => { c.children.delete(l); l.parent = null; return c; };
    c.addTo = (t) => { t.addLayer(c); return c; };
    c.remove = () => { c.parent?.removeLayer(c); return c; };
    return c;
  };
  const onMap = (l) => { for (let n = l; n; n = n.parent) if (n.isMap) return true; return false; };
  const L = {
    map() {
      const m = container();
      m.isMap = true;
      for (const name of ['setView', 'flyTo', 'panTo', 'fitBounds', 'invalidateSize', 'on']) m[name] = () => m;
      return m;
    },
    tileLayer: () => { const t = container(); t.addTo = (m) => { m.addLayer(t); return t; }; return t; },
    divIcon: (o) => ({ ...o, isIcon: true }),
    icon: (o) => ({ ...o, isIcon: true }),
    layerGroup: () => container(),
    marker(latlng, opts = {}) {
      const handlers = {};
      const mk = {
        latlng, opts, icon: opts.icon, parent: null, popupContent: null, popupOpen: false,
        addTo: (t) => { t.addLayer(mk); return mk; },
        remove: () => { mk.parent?.removeLayer(mk); return mk; },
        setIcon: (i) => { mk.icon = i; return mk; },
        on: (ev, fn) => { handlers[ev] = fn; return mk; },
        bindTooltip: () => mk,
        bindPopup: (content) => { mk.popupContent = content; return mk; },
        openPopup: () => { mk.popupOpen = true; return mk; },
        closePopup: () => { mk.popupOpen = false; return mk; },
        getElement: () => null,
        // Real Leaflet opens a bound popup on click.
        fire: (ev) => { handlers[ev]?.({ target: mk }); if (ev === 'click' && mk.popupContent) mk.popupOpen = true; },
        popupElement: () => (typeof mk.popupContent === 'function' ? mk.popupContent(mk) : mk.popupContent),
      };
      markers.push(mk);
      return mk;
    },
  };
  const cls = (m) => String(m.icon?.className ?? '');
  return {
    L,
    storeMarkers: () => markers.filter((m) => onMap(m) && /store-marker/.test(cls(m))),
    selectedMarkers: () => markers.filter((m) => onMap(m) && /store-marker/.test(cls(m)) && /selected/.test(cls(m))),
  };
}

async function open() {
  const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
  const scrolled = [];
  w.Element.prototype.scrollIntoView = function (arg) { scrolled.push({ el: this, arg }); };
  const fake = fakeLeaflet();
  w.L = fake.L;
  const { initWinkelPage } = await load('winkel-page.js');
  await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners, specialists, L: fake.L });
  return { w, fake, scrolled };
}
const markerOf = (fake, id) => fake.storeMarkers().find((m) => (m.latlng[0] ?? m.latlng.lat) === stores.find((s) => s.id === id).lat);

describe('TC-04.5.a: a marker opens an info card with the details', () => {
  it('opens a popup with address, open/closed, phone, "Kies deze winkel" and "Route"', async () => {
    const { fake } = await open();
    const store = stores.find((s) => s.id === 'aalst');
    const mk = markerOf(fake, 'aalst');
    mk.fire('click');
    expect(mk.popupOpen).toBe(true);
    const pop = mk.popupElement();
    expect(pop, 'popup content element').toBeTruthy();
    const text = flat(pop.textContent);
    expect(text).toContain(store.name);
    expect(text).toContain(store.street);
    expect(text).toContain(store.postalCode);
    expect(text).toMatch(/Open tot|Gesloten/);
    expect(pop.querySelector('a[href^="tel:"]'), 'phone link').not.toBeNull();
    expect(flat(pop.querySelector('button.store-pick')?.textContent)).toBe('Kies deze winkel');
    const route = [...pop.querySelectorAll('a')].find((a) => flat(a.textContent) === 'Route');
    const { routeUrl } = await load('store-locator.js');
    expect(route?.getAttribute('href')).toBe(routeUrl(store));
  });
});

describe('TC-04.5.b: "Kies deze winkel" chooses the store', () => {
  it('colours the marker, shows the details in .store-card and scrolls it smoothly into view', async () => {
    const { w, fake, scrolled } = await open();
    const store = stores.find((s) => s.id === 'aalst');
    const mk = markerOf(fake, 'aalst');
    mk.fire('click');
    scrolled.length = 0;
    const before = w.document.activeElement;
    mk.popupElement().querySelector('button.store-pick').click();
    expect(fake.selectedMarkers()).toEqual([mk]);
    const card = $(w, 'main .store-card');
    expect(flat(card.textContent)).toContain(store.street);
    expect(flat(card.textContent)).toContain(store.postalCode);
    const call = scrolled.find((s) => s.el === card);
    expect(call, 'scrollIntoView on .store-card').toBeTruthy();
    expect(call.arg?.behavior).toBe('smooth');
    expect(w.document.activeElement).toBe(before);
  });

  it('shows the chosen store in the specialist bar as "Gekozen winkel: <naam>"', async () => {
    const { w, fake } = await open();
    const mk = markerOf(fake, 'aalst');
    mk.fire('click');
    mk.popupElement().querySelector('button.store-pick').click();
    expect(flat($(w, '.specialist-store').textContent)).toBe(`Gekozen winkel: ${stores.find((s) => s.id === 'aalst').name}`);
  });
});

describe('TC-04.5.c: the specialist bar offers another store', () => {
  it('shows "Gekozen winkel" and the button "Andere winkel kiezen"', async () => {
    const { w } = await open();
    expect(flat($(w, '.specialists .specialist-store').textContent)).toMatch(/^Gekozen winkel: \S/);
    expect(flat($(w, '.specialists button.specialist-change')?.textContent)).toBe('Andere winkel kiezen');
  });

  it('scrolls to the map and puts the focus on the search field', async () => {
    const { w, scrolled } = await open();
    scrolled.length = 0;
    $(w, 'button.specialist-change').click();
    expect(w.document.activeElement).toBe($(w, '#store-search'));
    const toMap = scrolled.find((s) => s.el === $(w, '#kluspartners') || s.el === $(w, '#store-map-leaflet') || s.el.contains($(w, '#store-map-leaflet')));
    expect(toMap, 'scrollIntoView on the map or its section').toBeTruthy();
  });

  it('keeps vakgebied, "Alleen in mijn winkel" and the chosen store together in .specialist-filters', async () => {
    const { w } = await open();
    const bar = $(w, '.specialist-filters');
    expect(bar, '.specialist-filters').not.toBeNull();
    expect(bar.querySelector('select#specialist-trade')).not.toBeNull();
    expect(bar.querySelector('input#specialist-mine')).not.toBeNull();
    expect(bar.querySelector('.specialist-store')).not.toBeNull();
  });
});
