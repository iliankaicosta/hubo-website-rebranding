// Feedback 21 dec (5): a cart page like a web shop: everything you are going to buy, recommended tools, one order button.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { savedOrder } from './helpers/saved-order.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const plan = { project: 'muur-schilderen', width: 400, height: 300, answer3: '', answer4: '', level: 'Beginner' };

async function open({ withPlan = true, cart = [] } = {}) {
  const w = new JSDOM(read('winkelmandje.html'), { url: 'http://localhost/winkelmandje.html' }).window;
  if (withPlan) w.localStorage.setItem('hubo-plan:gast', JSON.stringify(plan));
  w.localStorage.setItem('hubo-kar:gast', JSON.stringify({ ids: cart, total: 0 }));
  await (await load('winkelmandje.js')).initCartPage({ document: w.document, data, storage: w.localStorage, stores });
  return w;
}
const lines = (w) => $$(w, '.cart-line').map((li) => flat(li.textContent));
const total = (w) => flat($(w, '.cart-total strong').textContent);

describe('the cart page', () => {
  it('lists the materials and the tools in the cart with their prices, and one total', async () => {
    const w = await open({ cart: ['tool:verfroller'] });
    expect(lines(w)).toHaveLength(6);
    expect(lines(w)[0]).toContain('Muurverf mat wit 10 L');
    expect(lines(w)[5]).toContain('Verfroller met rolsteel');
    expect(total(w)).toBe('€ 128,65');
    expect(flat($(w, '.cart-store').textContent)).toContain('HUBO Wilrijk');
  });
  it('recommends the tools of this job that are not in the cart yet, and adds them', async () => {
    const w = await open({ cart: ['tool:verfroller'] });
    const tips = () => $$(w, '.cart-tip').map((li) => flat(li.textContent));
    expect(tips().join(' ')).toContain('Hoekkwast');
    expect(tips().join(' ')).not.toContain('Verfroller met rolsteel');
    const tip = $$(w, '.cart-tip').find((li) => flat(li.textContent).includes('Hoekkwast'));
    tip.querySelector('button.cart-add').click();
    expect(lines(w).join(' ')).toContain('Hoekkwast');
    expect(tips().join(' ')).not.toContain('Hoekkwast');
    expect(total(w)).toBe('€ 133,60');
  });
  it('does not recommend a tool you already have', async () => {
    const w = new JSDOM(read('winkelmandje.html'), { url: 'http://localhost/winkelmandje.html' }).window;
    w.localStorage.setItem('hubo-plan:gast', JSON.stringify(plan));
    w.localStorage.setItem('hubo-tools:gast:muur-schilderen', JSON.stringify(['hoekkwast']));
    await (await load('winkelmandje.js')).initCartPage({ document: w.document, data, storage: w.localStorage, stores });
    expect($$(w, '.cart-tip').map((li) => flat(li.textContent)).join(' ')).not.toContain('Hoekkwast');
  });
  it('a tool can be removed again', async () => {
    const w = await open({ cart: ['tool:verfroller'] });
    $(w, '.cart-group-buy button.cart-remove').click();
    expect(lines(w)).toHaveLength(5);
    expect(total(w)).toBe('€ 121,70');
  });
  it('keeps the keyboard focus in the list after removing or adding', async () => {
    const w = await open({ cart: ['tool:verfroller'] });
    $(w, '.cart-group-buy button.cart-remove').click();
    expect(w.document.activeElement.textContent).toBe('Dit ga je kopen');
    $(w, '.cart-tip button.cart-add').click();
    expect(w.document.activeElement.textContent).toBe('Dit ga je kopen');
  });
  it('shows materials, tools to buy and tools to rent as separate groups', async () => {
    const w = await open({ cart: ['tool:verfroller', 'tool:schuurmachine:rent'] });
    expect($$(w, '.cart-group h3').map((h) => flat(h.textContent))).toEqual(['Materiaal voor je klus', 'Gereedschap dat je koopt', 'Gereedschap dat je huurt']);
    const rent = $(w, '.cart-group-rent');
    expect(flat(rent.textContent)).toContain('Excentrische schuurmachine');
    expect(flat(rent.querySelector('.cart-rent-badge').textContent)).toBe('Huur');
    expect(flat(rent.textContent)).toMatch(/terugbrengen/i);
    const sums = $$(w, '.cart-sum').map((li) => flat(li.textContent));
    expect(sums).toEqual(['Materiaal € 121,70', 'Gereedschap kopen € 6,95', 'Huren € 5,50']);
    expect(total(w)).toBe('€ 134,15');
  });
  it('every tool line and tip has a photo', async () => {
    const w = await open({ cart: ['tool:verfroller'] });
    expect($(w, '.cart-group-buy .cart-line img').getAttribute('src')).toBe('assets/images/tools/verfroller.jpg');
    for (const tip of $$(w, '.cart-tip')) expect(tip.querySelector('img')).not.toBeNull();
  });
  it('a big tool can be rented straight from the tips', async () => {
    const w = await open();
    const tip = $$(w, '.cart-tip').find((li) => flat(li.textContent).includes('schuurmachine'));
    const button = tip.querySelector('button.cart-add-rent');
    expect(flat(button.textContent)).toBe('Huur € 5,50 per dag');
    button.click();
    expect(flat($(w, '.cart-group-rent').textContent)).toContain('Excentrische schuurmachine');
  });
  it('the order button keeps the order for the chosen store', async () => {
    const w = await open();
    $(w, 'button.cart-order').click();
    $(w, '.check-anyway').click(); // essential tools are missing in this cart: order anyway
    expect(savedOrder(w.localStorage).storeId).toBe('wilrijk');
  });
  it('without a plan and tools it says the cart is empty and points to the planner', async () => {
    const w = await open({ withPlan: false });
    expect(flat($(w, 'main').textContent)).toContain('Je winkelmandje is leeg');
    expect($(w, 'main a[href="klusplanner.html"]')).not.toBeNull();
    expect($(w, 'button.cart-order')).toBeNull();
  });
});

describe('the cart panel leads to the cart page', () => {
  it('has a clear button "Bekijk winkelmandje" above the other links', async () => {
    const w = new JSDOM(read('index.html'), { url: 'http://localhost/index.html' }).window;
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data, stores);
    $(w, '.store-toggle').click();
    const link = $(w, '#store-panel a.store-cart-link');
    expect(link.getAttribute('href')).toBe('winkelmandje.html');
    expect(flat(link.textContent)).toBe('Bekijk winkelmandje');
    expect(link.compareDocumentPosition($(w, '#store-panel a.store-link-live')) & 4).toBeTruthy();
  });
});

describe('in the store: the way to your products (feedback Ilian, 25 Dec)', () => {
  it('says above the list what it does for you, with one button, next to the main button for ordering', async () => {
    const w = await open();
    const block = $(w, 'main .cart-live');
    expect(flat(block.querySelector('h2').textContent)).toBe('Sta je in de winkel?');
    expect(flat(block.querySelector('p').textContent)).toBe('Wij tonen je de kortste weg langs al je producten. Scan wat je pakt en het staat meteen in je mandje.');
    const button = block.querySelector('a');
    expect(flat(button.textContent)).toBe('Vind je producten');
    expect(button.getAttribute('href')).toBe('in-de-winkel.html#route');
    expect(button.className).not.toContain('btn-primary');
    expect(block.compareDocumentPosition($(w, 'main .cart-lines')) & 4).toBeTruthy();
  });
  it('is not there when the cart is empty', async () => {
    expect($(await open({ withPlan: false }), '.cart-live')).toBeNull();
  });
});
