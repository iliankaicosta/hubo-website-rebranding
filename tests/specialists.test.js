// Ronde 6, story US-04.4: specialists per store.
// Agreed interface (not built yet):
//   src/data/specialists.json: array of { id, name, trade, storeIds[], photo?, example: true }
//     trade is one of: verf, vloeren, tegels, hout, elektriciteit, sanitair, tuin, gereedschap
//   src/js/specialists.js exports:
//     filterSpecialists(list, { trade, storeId }) -> only matching entries (empty/undefined option = no filter)
//     orderSpecialists(list, { recommendedTrade, storeId }) -> new array, store and trade matches first, stable otherwise
//   initWinkelPage({ ..., specialists }) renders in section "Jouw adviseurs":
//     select labelled "Vakgebied" (first option = all), checkbox labelled "Alleen in mijn winkel",
//     cards .specialist-card with name, trade and "Te vinden in: <store names>".
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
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
const TRADES = ['verf', 'vloeren', 'tegels', 'hout', 'elektriciteit', 'sanitair', 'tuin', 'gereedschap'];
const specialistsFile = () => JSON.parse(read('data/specialists.json'));

describe('TC-04.4.a: the specialist data', () => {
  it('has at least 12 example specialists with a known trade and real stores', () => {
    expect(existsSync(resolve(src, 'data/specialists.json'))).toBe(true);
    const list = specialistsFile();
    expect(list.length).toBeGreaterThanOrEqual(12);
    const ids = new Set(stores.map((s) => s.id));
    for (const s of list) {
      expect(s.id && s.name, s.id).toBeTruthy();
      expect(TRADES, s.id).toContain(s.trade);
      expect(s.storeIds.length, s.id).toBeGreaterThan(0);
      s.storeIds.forEach((id) => expect(ids.has(id), `${s.id} -> ${id}`).toBe(true));
      expect(s.example, s.id).toBe(true);
    }
  });
  it('covers every trade at least once', () => {
    const trades = new Set(specialistsFile().map((s) => s.trade));
    TRADES.forEach((t) => expect(trades.has(t), t).toBe(true));
  });
});

const sample = [
  { id: 'a', trade: 'verf', storeIds: ['mechelen'] },
  { id: 'b', trade: 'tegels', storeIds: ['aalst', 'mechelen'] },
  { id: 'c', trade: 'verf', storeIds: ['aalst'] },
  { id: 'd', trade: 'hout', storeIds: ['gent-dampoort'] },
];

describe('TC-04.4.b: filtering', () => {
  it('keeps only the specialists of the chosen trade', async () => {
    const { filterSpecialists } = await load('specialists.js');
    expect(filterSpecialists(sample, { trade: 'verf' }).map((s) => s.id)).toEqual(['a', 'c']);
  });
  it('keeps only the specialists of the chosen store', async () => {
    const { filterSpecialists } = await load('specialists.js');
    expect(filterSpecialists(sample, { storeId: 'mechelen' }).map((s) => s.id)).toEqual(['a', 'b']);
  });
  it('combines trade and store, and gives everything without options', async () => {
    const { filterSpecialists } = await load('specialists.js');
    expect(filterSpecialists(sample, { trade: 'verf', storeId: 'aalst' }).map((s) => s.id)).toEqual(['c']);
    expect(filterSpecialists(sample, {})).toHaveLength(4);
  });
});

describe('TC-04.4.c: ordering', () => {
  it('puts specialists of the chosen store first', async () => {
    const { orderSpecialists } = await load('specialists.js');
    const ids = orderSpecialists(sample, { storeId: 'aalst' }).map((s) => s.id);
    expect(ids.slice(0, 2).sort()).toEqual(['b', 'c']);
    expect(ids).toHaveLength(4);
  });
  it('puts the recommended trade first and does not change the original list', async () => {
    const { orderSpecialists } = await load('specialists.js');
    const copy = JSON.stringify(sample);
    expect(orderSpecialists(sample, { recommendedTrade: 'hout' })[0].id).toBe('d');
    expect(JSON.stringify(sample)).toBe(copy);
  });
  it('puts store and trade matches before store-only matches', async () => {
    const { orderSpecialists } = await load('specialists.js');
    expect(orderSpecialists(sample, { recommendedTrade: 'tegels', storeId: 'mechelen' })[0].id).toBe('b');
  });
});

async function open() {
  const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
  const { initWinkelPage } = await load('winkel-page.js');
  const L = new Proxy({}, { get: () => () => new Proxy(function () {}, { get: () => () => ({}), apply: () => ({}) }) });
  await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners: [], specialists: specialistsFile(), L });
  return w;
}
const cards = (w) => $$(w, '.specialist-card');
const tradeSelect = (w) => $$(w, 'main select').find((s) => /vakgebied/i.test(flat(s.labels[0]?.textContent)));
const onlyMine = (w) => $$(w, 'main input[type="checkbox"]').find((c) => /alleen in mijn winkel/i.test(flat(c.labels[0]?.textContent)));
const change = (w, node) => node.dispatchEvent(new w.Event('change', { bubbles: true }));

describe('the specialists on the store page', () => {
  it('shows cards with name, trade and where to find them', async () => {
    const w = await open();
    expect(cards(w).length).toBeGreaterThanOrEqual(12);
    const first = cards(w)[0];
    expect(flat(first.textContent)).toMatch(/Te vinden in: \S+/);
    expect(first.querySelector('h3, h4')).not.toBeNull();
    // Changed 21 Dec (optimalisaties, ronde 1): the footer says once that people are examples.
    expect(flat($(w, '.footer-note').textContent)).toMatch(/personen.*voorbeelden/i);
  });
  it('filters on trade with a labelled select', async () => {
    const w = await open();
    const select = tradeSelect(w);
    expect(select).toBeDefined();
    const option = [...select.options].find((o) => /tegels/i.test(o.textContent));
    select.value = option.value;
    change(w, select);
    const shown = cards(w);
    const expected = specialistsFile().filter((s) => s.trade === 'tegels').length;
    expect(shown).toHaveLength(expected);
    shown.forEach((c) => expect(flat(c.textContent)).toMatch(/tegels/i));
  });
  it('can limit to the chosen store with "Alleen in mijn winkel"', async () => {
    const w = await open();
    const box = onlyMine(w);
    expect(box).toBeDefined();
    const all = cards(w).length;
    box.checked = true;
    change(w, box);
    const shown = cards(w);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.length).toBeLessThan(all);
  });
  it('keeps "Maak een afspraak" working next to the specialists', async () => {
    const w = await open();
    const button = $$(w, 'main button').find((b) => flat(b.textContent) === 'Maak een afspraak');
    expect(button).toBeDefined();
    button.click();
    expect($(w, '[role="dialog"], dialog')).not.toBeNull();
  });
});
