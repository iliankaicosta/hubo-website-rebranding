// Round 3, B3, B4 and C10 (22 Dec): your own store first, the rest by distance, more on demand, and easy to tap.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];

async function open({ saved, geolocation, search } = {}) {
  const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
  if (saved) w.localStorage.setItem('hubo-winkel:gast', saved);
  if (geolocation) Object.defineProperty(w.navigator, 'geolocation', { value: geolocation });
  const { initWinkelPage } = await load('winkel-page.js');
  await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, search });
  return w;
}
const ids = (w) => $$(w, '.store-list button').map((b) => b.dataset.store);
const more = (w) => $(w, 'button.store-more');
const locate = (w) => $(w, 'button.store-locate');
const type = (w, text) => {
  $(w, '#store-search').value = text;
  $(w, '#store-search').dispatchEvent(new w.Event('input', { bubbles: true }));
};
const found = (lat, lon) => ({ getCurrentPosition: (ok) => ok({ coords: { latitude: lat, longitude: lon } }) });
const refused = { getCurrentPosition: (_ok, no) => no({ code: 1 }) };

describe('B4: your own store first', () => {
  it('starts with your store and the three closest ones', async () => {
    const w = await open();
    expect(ids(w)).toHaveLength(4);
    expect(ids(w).slice(0, 2)).toEqual(['wilrijk', 'edegem']);
  });
  it('says which store is set when you have not chosen one', async () => {
    const w = await open();
    expect(flat($(w, '.store-list button').textContent)).toContain('Nu ingesteld');
  });
  it('"Toon meer winkels" moves the focus to the first new store, also with a far store in the list', async () => {
    const w = await open({ search: '?winkel=mechelen' });
    const before = ids(w);
    more(w).click();
    expect(w.document.activeElement.dataset.store).toBe(ids(w).find((id) => !before.includes(id)));
  });
  it('follows the store you chose and names it', async () => {
    const w = await open({ saved: 'mechelen' });
    expect(ids(w)[0]).toBe('mechelen');
    expect(flat($(w, '.store-list button').textContent)).toContain('Jouw winkel');
    expect(flat($$(w, '.store-list button')[1].textContent)).toMatch(/\d km/);
  });
  it('choosing another store puts that one first', async () => {
    const w = await open();
    $$(w, '.store-list button')[1].click();
    expect(ids(w)[0]).toBe('wilrijk');
    $(w, '.store-card .store-pick').click();
    expect(ids(w)[0]).toBe('edegem');
  });
  it('a store from a link is in the list too, as the chosen one', async () => {
    const w = await open({ search: '?winkel=aalst' });
    expect($(w, '.store-list button[aria-pressed="true"]').dataset.store).toBe('aalst');
    expect(ids(w)[0]).toBe('wilrijk');
  });
});

describe('B3: the rest behind "Toon meer winkels"', () => {
  it('adds ten at a time and moves the focus to the first new one', async () => {
    const w = await open();
    expect(flat(more(w).textContent)).toBe('Toon meer winkels');
    more(w).click();
    expect(ids(w)).toHaveLength(14);
    expect(w.document.activeElement).toBe($$(w, '.store-list button')[4]);
  });
  it('disappears when everything is there', async () => {
    const w = await open();
    type(w, '2800');
    expect(ids(w)).toEqual(['mechelen']);
    expect(more(w).hidden).toBe(true);
    type(w, '');
    expect(ids(w)).toHaveLength(4);
    expect(more(w).hidden).toBe(false);
    for (let i = 0; i < 16; i += 1) more(w).click();
    expect(new Set(ids(w)).size).toBe(stores.length);
    expect(more(w).hidden).toBe(true);
  });
});

describe('B4: "Gebruik mijn locatie"', () => {
  it('is not there when the browser cannot do it', async () => {
    expect(locate(await open())).toBeNull();
  });
  it('sorts by distance from where you are and shows the closest store, without saving it', async () => {
    const w = await open({ geolocation: found(51.03, 4.48) });
    locate(w).click();
    expect(ids(w)[0]).toBe('mechelen');
    expect(flat($(w, '.store-card h3').textContent)).toBe('HUBO Mechelen');
    expect(flat($(w, '.store-locate-status').textContent)).toMatch(/^Dichtstbij: HUBO Mechelen/);
    expect($(w, '.store-locate-status').getAttribute('role')).toBe('status');
    expect(w.localStorage.getItem('hubo-winkel:gast')).toBeNull();
  });
  it('says what to do when the location stays unknown', async () => {
    const w = await open({ geolocation: refused });
    locate(w).click();
    expect(flat($(w, '.store-locate-status').textContent)).toBe('Je locatie is niet beschikbaar. Zoek op naam of postcode.');
    expect(locate(w).disabled).toBe(false);
    expect(ids(w)[0]).toBe('wilrijk');
  });
});

describe('C10: easy to tap', () => {
  it.each(['.store-phone', '.store-popup-phone', '.locator-side .partner-toggle', '.store-locate', '.store-more', '.winkel-tabs button'])('%s is at least 44 px high', (sel) => {
    const rule = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(([, s, body]) => s.includes(sel) && /min-height: 44px/.test(body));
    expect(rule, sel).toBeDefined();
  });
  it('the zoom buttons of the map are 44 by 44', () => {
    expect(css).toMatch(/\.leaflet-touch \.leaflet-bar a\s*\{[^}]*width: 44px;[^}]*height: 44px;/);
  });
});
