// Ronde 6 (T5), US-04.6: a specialist card is clickable and opens a panel with the stores.
// Agreed form: the card stays an <article class="specialist-card"> that holds a native <button class="specialist-open">
// (keyboard works by itself). The panel .specialist-stores-panel sits between .specialist-filters and .specialist-grid.
// Per store: .specialist-store-option with name, address, today's hours, button.store-pick and a.btn-route.
// A button.specialist-panel-close closes the panel.
import { describe, it, expect } from 'vitest';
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
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const storeOf = (id) => stores.find((s) => s.id === id);

function fakeMap() {
  const views = [];
  const c = () => { const o = { addLayer: () => o, removeLayer: () => o, addTo: (t) => { t.addLayer?.(o); return o; }, remove: () => o }; return o; };
  const L = {
    map() { const m = c(); for (const n of ['panTo', 'fitBounds', 'invalidateSize', 'on']) m[n] = () => m; for (const n of ['setView', 'flyTo']) m[n] = (ll) => { views.push({ lat: ll[0] ?? ll.lat, lon: ll[1] ?? ll.lon }); return m; }; return m; },
    tileLayer: () => c(), divIcon: (o) => o, icon: (o) => o, layerGroup: () => c(),
    marker: () => { const m = c(); for (const n of ['on', 'bindTooltip', 'bindPopup', 'setIcon', 'openPopup', 'closePopup']) m[n] = () => m; m.getElement = () => null; return m; },
  };
  return { L, views };
}

async function open() {
  const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
  w.Element.prototype.scrollIntoView = () => {};
  w.localStorage.setItem('hubo-profile', 'emma');
  const fake = fakeMap();
  w.L = fake.L;
  const { initWinkelPage } = await load('winkel-page.js');
  await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners, specialists, L: fake.L });
  return { w, fake };
}
const multi = specialists.find((s) => s.storeIds.length >= 2);
const cardOf = (w, sp) => $$(w, '.specialist-card').find((a) => flat(a.textContent).includes(sp.name));

describe('TC-04.6.d: a specialist card opens a panel with the stores', () => {
  it('has no panel at first and a button.specialist-open in every card', async () => {
    const { w } = await open();
    expect($(w, '.specialist-stores-panel')).toBeNull();
    const cards = $$(w, '.specialist-card');
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) expect(card.querySelector('button.specialist-open'), flat(card.textContent)).not.toBeNull();
  });

  it('shows "<naam> is te vinden in" between the filters and the grid, with one block per store', async () => {
    const { w } = await open();
    cardOf(w, multi).querySelector('button.specialist-open').click();
    const panel = $(w, '.specialist-stores-panel');
    expect(panel, 'panel').not.toBeNull();
    expect(flat(panel.textContent)).toContain(`${multi.name} is te vinden in`);
    expect(panel.previousElementSibling.classList.contains('specialist-filters')).toBe(true);
    expect(panel.nextElementSibling.classList.contains('specialist-grid')).toBe(true);
    const options = [...panel.querySelectorAll('.specialist-store-option')];
    expect(options).toHaveLength(multi.storeIds.length);
    multi.storeIds.forEach((id, i) => {
      const store = storeOf(id);
      const text = flat(options[i].textContent);
      expect(text).toContain(store.name);
      expect(text).toContain(store.street);
      expect(text).toMatch(/\d{1,2}[:u.]\d{2}|\d{1,2}u|Gesloten/);
      expect(flat(options[i].querySelector('button.store-pick')?.textContent)).toBe('Kies deze winkel');
      const route = options[i].querySelector('a.btn-route');
      expect(route, 'route button').not.toBeNull();
      expect(route.querySelector('svg')).not.toBeNull();
    });
  });

  it('choosing a store selects it: card, bar, saved choice and map', async () => {
    const { w, fake } = await open();
    cardOf(w, multi).querySelector('button.specialist-open').click();
    const id = multi.storeIds[multi.storeIds.length - 1];
    const store = storeOf(id);
    $$(w, '.specialist-store-option')[multi.storeIds.length - 1].querySelector('button.store-pick').click();
    expect(flat($(w, 'main .store-card').textContent)).toContain(store.street);
    expect(flat($(w, '.specialist-store').textContent)).toBe(`Gekozen winkel: ${store.name}`);
    expect(w.localStorage.getItem('hubo-winkel:emma')).toBe(id);
    expect(fake.views[fake.views.length - 1]).toMatchObject({ lat: store.lat, lon: store.lon });
  });

  it('a close button removes the panel', async () => {
    const { w } = await open();
    cardOf(w, multi).querySelector('button.specialist-open').click();
    const close = $(w, '.specialist-stores-panel button.specialist-panel-close');
    expect(close?.getAttribute('aria-label') || flat(close?.textContent)).toMatch(/sluit/i);
    close.click();
    expect($(w, '.specialist-stores-panel')).toBeNull();
  });

  it('Escape closes the panel and returns the focus to the card button', async () => {
    const { w } = await open();
    const button = cardOf(w, multi).querySelector('button.specialist-open');
    button.click();
    expect($(w, '.specialist-stores-panel')).not.toBeNull();
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect($(w, '.specialist-stores-panel')).toBeNull();
    expect(w.document.activeElement).toBe(button);
  });

  it('Escape without an open panel does nothing', async () => {
    const { w } = await open();
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect($(w, '.specialist-stores-panel')).toBeNull();
  });

  it('Escape with the appointment window open closes only the window; the panel stays', async () => {
    const { w } = await open();
    cardOf(w, multi).querySelector('button.specialist-open').click();
    [...$$(w, 'button')].find((b) => flat(b.textContent) === 'Maak een afspraak').click();
    expect(w.document.body.classList.contains('has-appointment')).toBe(true);
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(w.document.body.classList.contains('has-appointment')).toBe(false);
    expect($(w, '.specialist-stores-panel')).not.toBeNull();
  });

  it('after a profile switch Escape still closes the (new) panel and the old one is not kept', async () => {
    const { w } = await open();
    w.document.querySelector('header button[data-profile]')?.click();
    w.document.querySelector('header button[data-profile]')?.click();
    const sp = specialists.find((s) => s.storeIds.length >= 2);
    cardOf(w, sp)?.querySelector('button.specialist-open').click();
    expect($$(w, '.specialist-stores-panel')).toHaveLength(1);
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect($$(w, '.specialist-stores-panel')).toHaveLength(0);
  });

  it('opening another specialist replaces the panel (only one panel)', async () => {
    const { w } = await open();
    const other = specialists.find((s) => s.id !== multi.id);
    cardOf(w, multi).querySelector('button.specialist-open').click();
    cardOf(w, other).querySelector('button.specialist-open').click();
    expect($$(w, '.specialist-stores-panel')).toHaveLength(1);
    expect(flat($(w, '.specialist-stores-panel').textContent)).toContain(`${other.name} is te vinden in`);
  });
});

describe('TC-04.6.e: the stores of one specialist are neighbours', () => {
  const km = (a, b) => {
    const r = (d) => (d * Math.PI) / 180;
    const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };
  it('has 1 to 3 stores per specialist, all within 40 km of each other', () => {
    for (const sp of specialists) {
      expect(sp.storeIds.length, sp.id).toBeGreaterThanOrEqual(1);
      expect(sp.storeIds.length, sp.id).toBeLessThanOrEqual(3);
      for (const a of sp.storeIds) for (const b of sp.storeIds) {
        expect(km(storeOf(a), storeOf(b)), `${sp.id}: ${a} - ${b}`).toBeLessThanOrEqual(40);
      }
    }
  });
});
