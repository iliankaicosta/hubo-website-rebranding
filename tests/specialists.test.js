// Round 3, A4 and B3 (22 Dec): advice per trade and kinds of help, without invented people or businesses, in two tabs.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const json = (file) => JSON.parse(read(`data/${file}.json`));
const data = json('mockdata');
const stores = json('stores');
const partners = json('partners');
const specialists = json('specialists');
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const storeOf = (id) => stores.find((s) => s.id === id);

async function open({ profile, saved } = {}) {
  const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  if (saved) w.localStorage.setItem(`hubo-winkel:${profile ?? 'gast'}`, saved);
  const { initWinkelPage } = await load('winkel-page.js');
  await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners, specialists });
  return w;
}
const tabs = (w) => $$(w, '[role="tab"]');
const panelOf = (w, tab) => w.document.getElementById(tab.getAttribute('aria-controls'));
const trades = (w) => $$(w, '.trade-list > li');
const key = (w, node, name) => node.dispatchEvent(new w.KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));

describe('the data holds no invented people or businesses', () => {
  it('has one entry per trade, with real stores and no names', () => {
    expect(specialists.map((s) => s.trade)).toEqual(['verf', 'vloeren', 'tegels', 'hout', 'elektriciteit', 'sanitair', 'tuin', 'gereedschap']);
    for (const s of specialists) {
      expect(s.name).toBeUndefined();
      expect(s.storeIds.length).toBeGreaterThan(0);
      for (const id of s.storeIds) expect(storeOf(id), id).toBeTruthy();
    }
  });
  it('local partners and kinds of help have a trade, not a name', () => {
    for (const p of [...partners, ...data.professionals]) {
      expect(p.name, p.id).toBeUndefined();
      expect(p.trade, p.id).toBeTruthy();
    }
  });
  it('every kind of help has a partner on the map', () => {
    for (const p of data.professionals) expect(partners.some((x) => x.trade === p.trade), p.trade).toBe(true);
  });
});

describe('the helpers', () => {
  it('finds the closest place and says the distance in Dutch', async () => {
    const { nearest, distanceKm, kmText } = await load('store-locator.js');
    expect(nearest(stores, storeOf('mechelen')).id).toBe('mechelen');
    expect(nearest([storeOf('aalst'), storeOf('gent-dampoort')], storeOf('gent-uz')).id).toBe('gent-dampoort');
    expect(nearest([], storeOf('aalst'))).toBeNull();
    expect(distanceKm(storeOf('aalst'), storeOf('aalst'))).toBe(0);
    expect(distanceKm({ lat: 51.2194, lon: 4.4025 }, { lat: 50.8503, lon: 4.3517 })).toBeCloseTo(41, 0);
    expect(kmText(3.24)).toBe('3,2 km');
    expect(kmText(0.4)).toBe('minder dan 1 km');
    expect(kmText(14.6)).toBe('15 km');
  });
  it('puts the trade of your own job first and keeps the rest in order', async () => {
    const { adviceNear } = await load('specialists.js');
    const list = adviceNear(specialists, stores, storeOf('wilrijk'), 'tegels');
    expect(list.map((t) => t.trade).slice(0, 3)).toEqual(['tegels', 'verf', 'vloeren']);
    expect(list).toHaveLength(8);
    expect(list.find((t) => t.trade === 'elektriciteit').store.id).toBe('wilrijk');
  });
});

describe('B3: advice and help in two tabs', () => {
  it('shows the advice first and hides the help', async () => {
    const w = await open();
    expect(tabs(w).map((t) => flat(t.textContent))).toEqual(['Advies in de winkel', 'Hulp aan huis']);
    expect(tabs(w).map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false']);
    expect(tabs(w).map((t) => panelOf(w, t).hidden)).toEqual([false, true]);
    for (const t of tabs(w)) expect(panelOf(w, t).getAttribute('aria-labelledby')).toBe(t.id);
  });
  it('a click shows the other panel, also after switching profile', async () => {
    const w = await open();
    tabs(w)[1].click();
    expect(tabs(w).map((t) => panelOf(w, t).hidden)).toEqual([true, false]);
    $(w, 'header button[data-profile="karim"]').click();
    expect(tabs(w).map((t) => panelOf(w, t).hidden)).toEqual([true, false]);
  });
  it('works with the arrow keys and is one tab stop', async () => {
    const w = await open();
    expect(tabs(w).map((t) => t.tabIndex)).toEqual([0, -1]);
    key(w, tabs(w)[0], 'ArrowRight');
    expect(w.document.activeElement).toBe(tabs(w)[1]);
    expect(tabs(w).map((t) => t.tabIndex)).toEqual([-1, 0]);
    key(w, tabs(w)[1], 'ArrowRight');
    expect(w.document.activeElement).toBe(tabs(w)[0]);
  });
});

describe('A4: advice per trade', () => {
  it('shows eight trades with what you can ask and the closest store, and no initials', async () => {
    const w = await open();
    expect(trades(w)).toHaveLength(8);
    expect($(w, '.specialist-initials')).toBeNull();
    for (const li of trades(w)) {
      expect(flat(li.querySelector('h4').textContent)).not.toBe('');
      expect(flat(li.querySelector('.trade-help').textContent)).not.toBe('');
      expect(flat(li.querySelector('.trade-where').textContent)).toMatch(/^In HUBO Wilrijk$|^HUBO .+, \d+(,\d)? km$/);
    }
  });
  it('follows the store you choose', async () => {
    const w = await open({ saved: 'mechelen' });
    const paint = trades(w).find((li) => flat(li.querySelector('h4').textContent) === 'Verf');
    expect(flat(paint.querySelector('.trade-where').textContent)).toBe('In HUBO Mechelen');
  });
  it('the closest store opens in the store card, without changing your own store', async () => {
    const w = await open();
    const other = trades(w).map((li) => li.querySelector('button.trade-where')).find(Boolean);
    other.click();
    const name = flat(other.textContent).split(',')[0];
    expect(flat($(w, '.store-card h3').textContent)).toBe(name);
    expect(w.localStorage.getItem('hubo-winkel:gast')).toBeNull();
  });
  it('the job of the profile decides which trade comes first', async () => {
    const w = await open({ profile: 'karim' });
    expect(flat(trades(w)[0].querySelector('h4').textContent)).toBe('Tegels');
  });
});

describe('A4: kinds of help instead of invented businesses', () => {
  it('says "in de buurt", what they do and how far the closest one is', async () => {
    const w = await open();
    const items = $$(w, '.pro-list > li');
    expect(items).toHaveLength(6);
    data.professionals.forEach((pro, i) => {
      expect(flat(items[i].querySelector('h3').textContent)).toBe(`${pro.trade} in de buurt`);
      expect(items[i].querySelectorAll('.pro-skills li').length).toBeGreaterThan(1);
      expect(flat(items[i].querySelector('.pro-distance').textContent)).toMatch(/^Dichtstbij: .+, (\d+(,\d)?|minder dan 1) km$/);
    });
  });
  it('measures from the store you chose', async () => {
    const near = async (saved) => flat($(await open({ saved }), '.pro-distance').textContent);
    expect(await near('gent-uz')).toContain('Sint-Amandsberg');
    expect(await near('wilrijk')).toContain('Antwerpen');
  });
});
