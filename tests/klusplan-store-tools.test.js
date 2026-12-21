// Feedback 20 dec (1, 2, 3): material table with its own stock column and a store choice; tools in the cart join the list with prices.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const emmaPlan = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Beginner' };

async function open({ cart } = {}) {
  const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
  const { savePlan } = await load('plan-store.js');
  savePlan(w.localStorage, emmaPlan);
  if (cart) w.localStorage.setItem('hubo-kar:gast', JSON.stringify({ ids: cart, total: 0 }));
  const { initKlusplan } = await load('klusplan.js');
  await initKlusplan({ document: w.document, data, storage: w.localStorage, stores });
  return w;
}
const table = (w) => $(w, 'table.plan-materials');
const productRows = (w) => $$(w, 'table.plan-materials tbody tr');
// The tray holds the whole cart (feedback 21 dec, round 4); these are its tools.
const toolRows = (w) => $$(w, '.plan-tools .plan-tool-tile').filter((li) => li.dataset.cartId.startsWith('tool:'));
const stockOf = (w, i) => flat(productRows(w)[i].querySelector('.plan-stock').textContent);
const change = (w, sel, value) => { const s = $(w, sel); s.value = value; s.dispatchEvent(new w.Event('change', { bubbles: true })); };

describe('the material table', () => {
  it('the product cell holds the photo, the name and the stock (Changed: round 2, C3: no column for the stock and the aisle)', async () => {
    const w = await open();
    expect($$(w, 'table.plan-materials thead th').map((th) => flat(th.textContent))).toEqual(['Product', 'Aantal', 'Prijs']);
    const cell = productRows(w)[0].children[0];
    expect(cell.querySelector('img.product-photo')).not.toBeNull();
    expect(flat(cell.querySelector('.plan-product-name').textContent)).toBe('Muurverf mat wit 10 L');
    expect(stockOf(w, 0)).toMatch(/^\d+ op voorraad$/);
  });
  it('shows Wilrijk as the store and the stock of the product data there', async () => {
    const w = await open();
    expect($(w, 'select.plan-store-select').value).toBe('wilrijk');
    expect(stockOf(w, 0)).toBe(`${data.products.find((p) => p.id === 'p01').stock} op voorraad`);
  });
  it('choosing another store saves it, changes the stock and the store block, and tells the page', async () => {
    const w = await open();
    let heard = 0;
    w.document.addEventListener('hubo-store-changed', () => { heard += 1; });
    const before = productRows(w).map((_r, i) => stockOf(w, i));
    change(w, 'select.plan-store-select', 'mechelen');
    expect(w.localStorage.getItem('hubo-winkel:gast')).toBe('mechelen');
    expect(heard).toBe(1);
    expect(productRows(w).map((_r, i) => stockOf(w, i))).not.toEqual(before);
    expect(flat($(w, '.plan-store h3').textContent)).toBe('HUBO Mechelen');
    expect($(w, 'select.plan-store-select').value).toBe('mechelen');
  });
  it('the store block shows the chosen store (Wilrijk) with its address', async () => {
    const w = await open();
    const wil = stores.find((s) => s.id === 'wilrijk');
    expect(flat($(w, '.plan-store h3').textContent)).toBe('HUBO Wilrijk');
    expect(flat($(w, '.plan-store').textContent)).toContain(wil.street);
  });
  it('follows a store chosen elsewhere (event from the footer, store page)', async () => {
    const w = await open();
    w.localStorage.setItem('hubo-winkel:gast', 'lier');
    w.document.dispatchEvent(new w.CustomEvent('hubo-store-changed'));
    expect($(w, 'select.plan-store-select').value).toBe('lier');
    expect(flat($(w, '.plan-store h3').textContent)).toBe('HUBO Lier');
  });
});

describe('tools in the cart join the list with their price', () => {
  it('a tool in the cart is a row with price; a rented one says for how many days', async () => {
    const w = await open({ cart: ['tool:verfroller', 'tool:schuurmachine:rent'] });
    expect(toolRows(w)).toHaveLength(2);
    const [buy, rent] = toolRows(w).map((r) => flat(r.textContent));
    expect(buy).toContain('Verfroller met rolsteel');
    expect(buy).toContain('€ 6,95');
    expect(rent).toContain('Excentrische schuurmachine');
    expect(rent).toContain('(huur)1 dag · € 5,50');
  });
  it('the total counts products and tools', async () => {
    const w = await open({ cart: ['tool:verfroller', 'tool:schuurmachine:rent'] });
    const productTotal = 54.95 + 29.95 + 20.85 + 6.98 + 8.97; // see the plan of Emma, 400 x 300
    const shown = flat($(w, 'tr.plan-total td').textContent);
    expect(shown).toBe(`€ ${(productTotal + 6.95 + 5.5).toFixed(2).replace('.', ',')}`);
  });
  it('without tools there are no tool rows and the total is the products total', async () => {
    const w = await open();
    expect(toolRows(w)).toHaveLength(0);
    expect(flat($(w, 'tr.plan-total td').textContent)).toBe('€ 121,70');
  });
  it('adding a tool with its cart button puts it in the table at once, removing takes it out', async () => {
    const w = await open();
    const item = $$(w, 'li.tool-item').find((li) => flat(li.textContent).includes('Hoekkwast'));
    item.querySelector('button.tool-cart').click();
    expect(toolRows(w).map((r) => flat(r.textContent)).join(' ')).toContain('Hoekkwast');
    $$(w, 'li.tool-item').find((li) => flat(li.textContent).includes('Hoekkwast')).querySelector('button.tool-cart').click();
    expect(toolRows(w)).toHaveLength(0);
  });
  it('a big tool has a buy and a rent cart button', async () => {
    const w = await open();
    const item = $$(w, 'li.tool-item.is-big')[0];
    item.querySelector('button.tool-cart-rent').click();
    expect(JSON.parse(w.localStorage.getItem('hubo-kar:gast')).ids).toContain('tool:schuurmachine:rent');
    expect(toolRows(w).map((r) => flat(r.textContent)).join(' ')).toContain('(huur)1 dag · € 5,50');
  });
});

describe('tool prices in the tool list', () => {
  it('a small tool shows its price, a big tool shows buying and renting', async () => {
    const w = await open();
    const small = $$(w, 'li.tool-item').find((li) => flat(li.textContent).includes('Hoekkwast'));
    expect(flat(small.querySelector('.tool-price').textContent)).toBe('€ 4,95');
    const big = flat($(w, 'li.tool-item.is-big .tool-price').textContent);
    expect(big).toContain('Kopen € 89,95');
    expect(big).toContain('Huren € 5,50 per dag');
  });
});

describe('review points: buy or rent, and a clear total', () => {
  it('buying and renting the same tool exclude each other', async () => {
    const w = await open();
    const item = () => $$(w, 'li.tool-item.is-big')[0];
    const ids = () => JSON.parse(w.localStorage.getItem('hubo-kar:gast')).ids;
    item().querySelector('button.tool-cart').click();
    item().querySelector('button.tool-cart-rent').click();
    expect(ids()).toEqual(['tool:schuurmachine:rent']);
    expect(item().querySelector('button.tool-cart').getAttribute('aria-pressed')).toBe('false');
    item().querySelector('button.tool-cart').click();
    expect(ids()).toEqual(['tool:schuurmachine']);
    expect(item().querySelector('button.tool-cart-rent').getAttribute('aria-pressed')).toBe('false');
    expect(toolRows(w)).toHaveLength(1);
  });
  it('the total counts every day you rent, so no note is needed (Changed: feedback 21 dec, round 4)', async () => {
    const w = await open({ cart: ['tool:schuurmachine:rent'] });
    const total = () => flat($(w, 'tr.plan-total td').textContent);
    expect(total()).toBe('€ 127,20');
    $(w, '.tool-days .amount-plus').click();
    expect(total()).toBe('€ 132,70');
    expect($(w, '.plan-rent-note')).toBeNull();
  });
  it('the rent button says that it rents (Changed: round 2, B7)', async () => {
    const w = await open();
    expect(flat($$(w, 'li.tool-item.is-big')[0].querySelector('button.tool-cart-rent').textContent)).toBe('Huur in mandje');
  });
});

describe('feedback 20 dec (second round): order button', () => {
  it('"Heb ik al" is a text link, not a cross (Changed: round 2, B7: a cross reads as "remove")', async () => {
    const w = await open();
    expect(flat($(w, 'button.tool-have').textContent)).toBe('Heb ik al');
  });
  it('has a "Ik ga bestellen" button after the tools that confirms the demo order for the chosen store', async () => {
    const w = await open({ cart: ['tool:verfroller'] });
    const button = $$(w, '.plan-order-section button').find((b) => flat(b.textContent) === 'Ik ga bestellen');
    expect(button).toBeTruthy();
    expect(flat($(w, '.plan-order-status').textContent)).toBe(''); // a live region that is still empty
    button.click();
    $(w, '.check-anyway').click();
    const text = flat($(w, '.plan-order-status').textContent);
    expect(text).toContain('HUBO Wilrijk');
    expect(text).toContain('€ 128,65');
    expect(text).toMatch(/demo/i);
    expect($(w, '.plan-order-status').getAttribute('role')).toBe('status');
  });
});

describe('consistent drop-downs and filters (feedback 21 dec)', () => {
  const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
  it('the store drop-down uses the same style as the one on Winkels en advies', () => {
    expect(css).toMatch(/\.specialist-field select,\s*\.select-wrap select\s*\{[^}]*appearance:\s*none/);
  });
  it('the "Alleen in mijn winkel" box lines up with the other filters', () => {
    expect(css).toMatch(/\.specialist-filters \.choice[^{]*\{[^}]*margin-bottom:\s*0/);
  });
});

describe('tools as tiles in their own block (feedback 21 dec)', () => {
  it('the block sits at the bottom of the tools section, and the table holds materials only', async () => {
    const w = await open({ cart: ['tool:verfroller'] });
    const block = $(w, '.plan-cart-tools');
    expect(flat(block.querySelector('h3').textContent)).toBe('Je winkelmandje');
    expect($(w, '.plan-tools').lastElementChild.contains(block)).toBe(true);
    expect(block.querySelector('a[href="winkelmandje.html"]')).not.toBeNull();
    expect(flat(table(w).textContent)).not.toContain('Verfroller met rolsteel');
    expect(flat($(w, 'tr.plan-total th').textContent)).toMatch(/materiaal en gereedschap/i);
  });
  it('a tile has a remove button that takes the tool out of the cart and updates the list button', async () => {
    const w = await open({ cart: ['tool:hoekkwast'] });
    $(w, '.plan-tool-tile button.plan-tool-remove').click();
    expect(toolRows(w)).toHaveLength(0);
    expect(JSON.parse(w.localStorage.getItem('hubo-kar:gast')).ids).toEqual([]);
    const item = $$(w, 'li.tool-item').find((li) => flat(li.textContent).includes('Hoekkwast'));
    expect(item.querySelector('button.tool-cart').getAttribute('aria-pressed')).toBe('false');
  });
  it('keeps the keyboard focus in the block after removing a tile', async () => {
    const w = await open({ cart: ['tool:hoekkwast'] });
    $(w, '.plan-tool-tile button.plan-tool-remove').click();
    expect(flat(w.document.activeElement.textContent)).toBe('Gereedschap en werkmateriaal');
  });
  it('adding does not scroll the page away from where you are', async () => {
    const w = await open();
    let scrolled = 0;
    w.HTMLElement.prototype.scrollIntoView = () => { scrolled += 1; };
    $$(w, 'li.tool-item').find((li) => flat(li.textContent).includes('Hoekkwast')).querySelector('button.tool-cart').click();
    expect(scrolled).toBe(0);
    expect(read('css/styles.css')).toMatch(/\.plan-tray[^{]*\{[^}]*position:\s*sticky/);
  });
  it('scrolls the tray, not the page, so a new tile is in sight', async () => {
    const w = await open({ cart: ['tool:verfroller'] });
    Object.defineProperty(w.HTMLElement.prototype, 'offsetLeft', { configurable: true, get() { return this.classList.contains('plan-tool-tile') ? 500 : 0; } });
    $$(w, 'li.tool-item').find((li) => flat(li.textContent).includes('Hoekkwast')).querySelector('button.tool-cart').click();
    expect($(w, '.plan-tool-tiles').scrollLeft).toBe(500);
  });
  it('adding a tool makes its new tile move there; removing does not animate', async () => {
    const w = await open();
    const moved = [];
    w.HTMLElement.prototype.animate = function animate(frames) { moved.push({ node: this, frames }); return {}; };
    w.HTMLElement.prototype.scrollIntoView = () => {};
    const button = () => $$(w, 'li.tool-item').find((li) => flat(li.textContent).includes('Hoekkwast')).querySelector('button.tool-cart');
    button().click();
    expect(moved).toHaveLength(1);
    expect(moved[0].node.classList.contains('plan-tool-ghost')).toBe(true);
    button().click();
    expect(moved).toHaveLength(1);
  });
});
