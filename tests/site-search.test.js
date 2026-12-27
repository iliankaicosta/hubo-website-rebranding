// Round 2, A1 (21 Dec): the search bar on the home page really searches our products, jobs and stores.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const find = async (query) => (await load('site-search.js')).searchSite({ data, stores }, query);

async function home({ typed = '', before = () => {} } = {}) {
  const w = new JSDOM(read('index.html'), { url: 'http://localhost/index.html' }).window;
  if (typed) w.document.querySelector('form.search input').value = typed;
  before(w);
  (await load('site-search.js')).initSiteSearch({ document: w.document, data, stores });
  const form = w.document.querySelector('form.search');
  const input = form.querySelector('input');
  const type = (value) => { input.value = value; input.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const hrefs = () => [...form.querySelectorAll('.search-results a')].map((a) => a.getAttribute('href'));
  return { w, form, input, type, hrefs, box: () => form.querySelector('.search-results'), status: () => flat(form.querySelector('.search-status').textContent) };
}

describe('searchSite', () => {
  it('finds a job, products and stores', async () => {
    expect((await find('laminaat')).jobs.map((x) => x.id)).toEqual(['laminaat-leggen']);
    expect((await find('muurverf')).products.map((x) => x.id)).toContain('p01');
    expect((await find('wilrijk')).stores.map((x) => x.id)).toContain('wilrijk');
  });
  it('finds a job by its other words, ignoring capitals and accents', async () => {
    expect((await find('VERVÉN')).jobs.map((x) => x.id)).toEqual(['muur-schilderen']);
  });
  it('finds a store by postcode and with the word HUBO in front', async () => {
    expect((await find('9300')).stores.map((x) => x.id)).toContain('aalst');
    expect((await find('hubo wilrijk')).stores[0].id).toBe('wilrijk');
  });
  it('puts a store whose name starts with the word first', async () => {
    const { stores: found } = await find('aal');
    expect(found[0].name.toLowerCase().startsWith('aal')).toBe(true);
  });
  it('finds nothing for one letter, for empty text and for nonsense', async () => {
    for (const q of ['', '  ', 'a', 'xqzy']) expect(await find(q)).toEqual({ jobs: [], products: [], stores: [] });
  });
});

describe('the search bar on the home page', () => {
  it('shows results while you type, each with a page of its own', async () => {
    const s = await home();
    s.type('laminaat');
    expect(s.hrefs()).toContain('klusplanner.html?project=laminaat-leggen');
    expect(s.hrefs().some((h) => /^producten\.html#p\d\d$/.test(h))).toBe(true);
    expect([...s.box().querySelectorAll('h2')].map((h) => flat(h.textContent))).toEqual(['Klussen', 'Producten']);
    s.type('wilrijk');
    expect(s.hrefs()).toContain('winkel.html?winkel=wilrijk');
  });
  it('shows the price of a product and the address of a store', async () => {
    const s = await home();
    s.type('muurverf');
    expect(flat(s.box().textContent)).toContain('€ 54,95');
    s.type('wilrijk');
    expect(flat(s.box().textContent)).toContain(stores.find((x) => x.id === 'wilrijk').street);
  });
  it('says how many results there are, and what to try when there are none', async () => {
    const s = await home();
    s.type('muurverf');
    expect(s.status()).toMatch(/^\d+ (resultaat|resultaten)$/);
    s.type('xqzy');
    expect(s.hrefs()).toEqual([]);
    expect(s.status()).toBe('Niets gevonden voor “xqzy”. Probeer verf, laminaat of de naam van je gemeente.');
    s.type('');
    expect(s.status()).toBe('');
    expect(s.box().hidden).toBe(true);
  });
  it('shows five stores at most and links to all of them', async () => {
    const s = await home();
    s.type('laan');
    const storeLinks = s.hrefs().filter((h) => h.startsWith('winkel.html?winkel='));
    expect(storeLinks).toHaveLength(5);
    const all = [...s.box().querySelectorAll('a')].find((a) => a.getAttribute('href') === 'winkel.html?zoek=laan');
    expect(flat(all.textContent)).toMatch(/^Alle \d+ winkels$/);
  });
  it('"Alle winkels" finds the same stores when you type HUBO in front', async () => {
    const s = await home();
    s.type('hubo laan');
    const all = [...s.box().querySelectorAll('a.search-more')][0];
    const { searchStores } = await load('store-locator.js');
    const query = new URL(all.getAttribute('href'), 'http://localhost/').searchParams.get('zoek');
    expect(flat(all.textContent)).toBe(`Alle ${searchStores(stores, query).length} winkels`);
    expect(searchStores(stores, query).length).toBe(searchStores(stores, 'laan').length);
  });
  it('"hubo" alone shows the stores, not an empty answer', async () => {
    const s = await home();
    s.type('hubo');
    expect(flat(s.box().querySelector('.search-more').textContent)).toBe(`Alle ${stores.length} winkels`);
    expect([...s.box().querySelectorAll('h2')].map((h) => flat(h.textContent))).toEqual(['Winkels']);
  });
  it('shows the results of a search from before the data was there', async () => {
    const s = await home({ typed: 'muurverf', before: (w) => { w.document.querySelector('form.search').dataset.asked = ''; } });
    expect(s.box().hidden).toBe(false);
    expect(read('js/main.js')).toContain("search.dataset.asked = ''");
  });
  it('closes when the keyboard leaves the search bar', async () => {
    const s = await home();
    s.type('muurverf');
    s.input.dispatchEvent(new s.w.FocusEvent('focusout', { bubbles: true, relatedTarget: s.w.document.querySelector('.hero textarea') }));
    expect(s.box().hidden).toBe(true);
  });
  it('never builds HTML from what you type', async () => {
    const s = await home();
    s.type('<img src=x>');
    expect(s.form.querySelector('img[src="x"]')).toBeNull();
  });
  it('closes with Escape and opens again with Enter, without leaving the page', async () => {
    const s = await home();
    s.type('muurverf');
    s.input.dispatchEvent(new s.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(s.box().hidden).toBe(true);
    const submit = new s.w.Event('submit', { bubbles: true, cancelable: true });
    s.form.dispatchEvent(submit);
    expect(submit.defaultPrevented).toBe(true);
    expect(s.box().hidden).toBe(false);
  });
  it('closes when you click next to it', async () => {
    const s = await home();
    s.type('muurverf');
    s.w.document.querySelector('.hero').dispatchEvent(new s.w.MouseEvent('click', { bubbles: true }));
    expect(s.box().hidden).toBe(true);
  });
  it('lies over the page, so nothing jumps', () => {
    expect(css).toMatch(/\.search-results \{[^}]*position: absolute/);
  });
  it('is started by main.js, and says so honestly when it cannot load', () => {
    const main = read('js/main.js');
    expect(main).toContain('./site-search.js');
    expect(main).not.toMatch(/Zoeken is nog een voorbeeld/);
  });
});

describe('where a result leads', () => {
  it('a product has its own place on Producten', async () => {
    const w = new JSDOM(read('producten.html'), { url: 'http://localhost/producten.html#p03' }).window;
    const scroll = vi.fn();
    w.Element.prototype.scrollIntoView = scroll;
    await (await load('producten-page.js')).initProductenPage({ document: w.document, data });
    const card = w.document.getElementById('p03');
    expect(card.dataset.product).toBe('p03');
    expect(scroll.mock.contexts[0]).toBe(card);
    expect(w.document.activeElement).toBe(card);
  });
  const winkel = async (search) => {
    const w = new JSDOM(read('winkel.html'), { url: `http://localhost/winkel.html${search}` }).window;
    await (await load('winkel-page.js')).initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, search });
    return w;
  };
  it('a store opens on Winkels en advies, without changing your own store', async () => {
    const w = await winkel('?winkel=aalst');
    expect(flat(w.document.querySelector('.store-card').textContent)).toContain('Albrechtlaan 50');
    expect(w.localStorage.getItem('hubo-winkel:gast')).toBeNull();
  });
  it('an unknown store shows your own store as before', async () => {
    const w = await winkel('?winkel=nergens');
    expect(flat(w.document.querySelector('.store-card').textContent)).toContain('Wilrijk');
  });
  it('"Alle winkels" fills in the search field there', async () => {
    const w = await winkel('?zoek=aalst');
    expect(w.document.getElementById('store-search').value).toBe('aalst');
    const shown = w.document.querySelectorAll('.store-item');
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.length).toBeLessThan(10);
  });
});
