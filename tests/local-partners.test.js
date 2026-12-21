// Feedback 21 dec (6): a legend that tells HUBO stores and local businesses apart, and local handymen with their expertise.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const partners = JSON.parse(read('data/partners.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

function fakeMap() {
  const popups = [];
  const c = () => { const o = { addLayer: () => o, removeLayer: () => o, addTo: (t) => { t.addLayer?.(o); return o; }, remove: () => o }; return o; };
  const L = {
    map() { const m = c(); for (const n of ['panTo', 'fitBounds', 'invalidateSize', 'on', 'setView', 'flyTo']) m[n] = () => m; return m; },
    tileLayer: () => c(), divIcon: (o) => o, icon: (o) => o, layerGroup: () => c(),
    marker: (ll, options) => {
      const m = c();
      for (const n of ['on', 'bindTooltip', 'setIcon', 'openPopup', 'closePopup']) m[n] = () => m;
      m.bindPopup = (content) => { popups.push({ kind: options?.icon?.className, content }); return m; };
      m.getElement = () => null;
      return m;
    },
  };
  return { L, popups };
}

async function open() {
  const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
  w.Element.prototype.scrollIntoView = () => {};
  const fake = fakeMap();
  w.L = fake.L;
  await (await load('winkel-page.js')).initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners, L: fake.L });
  return { w, fake };
}

describe('the map legend', () => {
  it('names the three kinds of marker', async () => {
    const { w } = await open();
    const items = [...w.document.querySelectorAll('.map-legend li')].map((li) => flat(li.textContent));
    expect(items).toEqual(['HUBO-winkel', 'Jouw gekozen winkel', 'Lokale kluspartner (voorbeeld): advies, materiaal, uitlenen of uitvoeren']);
  });
});

describe('local partners', () => {
  it('every partner says what you can get there', () => {
    for (const p of partners) {
      expect(p.offers?.length, p.name).toBeGreaterThan(0);
      for (const offer of p.offers) expect(['Advies', 'Materiaal', 'Uitlenen', 'Uitvoeren']).toContain(offer);
    }
  });
  it('partner markers can be reached with the keyboard', () => {
    expect(read('js/store-locator-view.js')).toMatch(/icon\('partner', false\), keyboard: true/);
  });
  it('a click on a partner marker shows the expertise and what you can get there', async () => {
    const { w, fake } = await open();
    const popup = fake.popups.find((p) => String(p.kind).includes('partner'));
    expect(popup).toBeTruthy();
    const box = w.document.createElement('div');
    box.append(typeof popup.content === 'function' ? popup.content() : popup.content);
    expect(flat(box.textContent)).toContain(partners[0].name);
    expect(flat(box.textContent)).toContain(partners[0].trade);
    expect(flat(box.textContent)).toContain(partners[0].offers[0]);
  });
});

describe('local handymen under the HUBO experts', () => {
  it('shows each with city and expertise', async () => {
    const { w } = await open();
    expect(flat(w.document.querySelector('.winkel-pros h2').textContent)).toBe('Lokale klussers in de buurt');
    const cards = [...w.document.querySelectorAll('.winkel-pros .pro-list > li')];
    expect(cards).toHaveLength(6);
    cards.forEach((card, i) => {
      expect(flat(card.textContent)).toContain(data.professionals[i].city);
      expect(card.querySelectorAll('.pro-skills li').length).toBeGreaterThan(1);
    });
  });
});

const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 70);
const near = (lat, lon, radius) => partners.filter((p) => km(p, { lat, lon }) <= radius);

describe('many local partners, above all in the cities (feedback 21 dec)', () => {
  it('there are at least 100, each with its own id and name, marked as example', () => {
    expect(partners.length).toBeGreaterThanOrEqual(100);
    expect(new Set(partners.map((p) => p.id)).size).toBe(partners.length);
    expect(new Set(partners.map((p) => p.name)).size).toBe(partners.length);
    expect(partners.every((p) => p.example === true)).toBe(true);
  });
  it('every name says it is an example, so none passes for a real business', () => {
    for (const p of partners) expect(p.name).toMatch(/\(voorbeeld\)$/);
  });
  it('the big cities have several close by', () => {
    for (const [name, lat, lon] of [['Antwerpen', 51.2194, 4.4025], ['Brussel', 50.8503, 4.3517], ['Gent', 51.0543, 3.7174], ['Luik', 50.6326, 5.5797], ['Charleroi', 50.4108, 4.4446]]) {
      expect(near(lat, lon, 6).length, name).toBeGreaterThanOrEqual(6);
    }
  });
  it('the marker on the map is a diamond, exactly like in the legend', () => {
    const css = read('css/styles.css');
    expect(css).toMatch(/\.partner-marker::before\s*\{[^}]*rotate\(45deg\)/);
    expect(css).not.toMatch(/\.partner-marker\s*\{[^}]*rotate\(/);
  });
});

describe('a website for every local business', () => {
  const site = async (id) => {
    const w = new JSDOM(read('klusser.html'), { url: `http://localhost/klusser.html?id=${id}` }).window;
    await (await load('klusser.js')).initKlusserPage({ document: w.document, data, partners, search: w.location.search });
    return flat(w.document.querySelector('main').textContent);
  };
  it('each handyman in the list links to its own page', async () => {
    const { w } = await open();
    const links = [...w.document.querySelectorAll('.winkel-pros .pro-list > li a.pro-site')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(data.professionals.map((p) => `klusser.html?id=${p.id}`));
  });
  it('the page shows the business and says it is a fictitious example', async () => {
    const text = await site('v1');
    expect(text).toContain(data.professionals[0].name);
    expect(text).toContain(data.professionals[0].skills[0]);
    expect(text).toMatch(/verzonnen/i);
    expect(await site(partners[20].id)).toContain(partners[20].name);
    expect(await site('nope')).toContain('niet gevonden');
  });
});
