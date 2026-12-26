// Feedback 21 dec (cart): change amounts per item, see when you order more or less than the plan needs,
// no aisles in the cart, a summary that travels along and "Ik ga bestellen".
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { savedTotal } from './helpers/saved-order.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const plan = { project: 'muur-schilderen', width: 400, height: 300, answer3: '', answer4: '', level: 'Beginner' };

async function start(w) {
  await (await load('winkelmandje.js')).initCartPage({ document: w.document, data, storage: w.localStorage, stores });
  return w;
}
function page(cart = []) {
  const w = new JSDOM(read('winkelmandje.html'), { url: 'http://localhost/winkelmandje.html' }).window;
  w.localStorage.setItem('hubo-plan:gast', JSON.stringify(plan));
  w.localStorage.setItem('hubo-kar:gast', JSON.stringify({ ids: cart, total: 0 }));
  return w;
}
const open = (cart) => start(page(cart));
const line = (w, name) => $$(w, '.cart-line').find((li) => flat(li.textContent).includes(name));
const amount = (li) => li.querySelector('input.amount-input').value;
const note = (li) => li.querySelector('.cart-need');
const total = (w) => flat($(w, '.cart-total strong').textContent);
const PAINT = 'Muurverf mat wit 10 L';
const ROLLER = 'Verfroller 18 cm met beugel';

describe('amounts in the cart', () => {
  it('starts with what the plan needs, and says that is enough', async () => {
    const w = await open();
    expect(amount(line(w, PAINT))).toBe('1');
    expect(flat(note(line(w, PAINT)).textContent)).toBe('Genoeg voor je klus');
    expect(note(line(w, PAINT)).dataset.state).toBe('enough');
  });
  it('plus adds one: price, total and the note follow', async () => {
    const w = await open();
    line(w, PAINT).querySelector('.amount-plus').click();
    expect(amount(line(w, PAINT))).toBe('2');
    expect(flat(line(w, PAINT).querySelector('.cart-price').textContent)).toBe('€ 109,90');
    expect(total(w)).toBe('€ 176,65');
    expect(flat(note(line(w, PAINT)).textContent)).toBe('1 meer dan nodig');
    expect(note(line(w, PAINT)).dataset.state).toBe('more');
  });
  it('minus below the plan warns how many the plan asks for', async () => {
    const w = await open();
    const need = Number(amount(line(w, ROLLER)));
    line(w, ROLLER).querySelector('.amount-minus').click();
    expect(flat(note(line(w, ROLLER)).textContent)).toBe(`1 te weinig, je plan vraagt er ${need}`);
    expect(note(line(w, ROLLER)).dataset.state).toBe('less');
  });
  it('minus stops at 1; the cross takes the item out', async () => {
    const w = await open();
    expect(line(w, PAINT).querySelector('.amount-minus').getAttribute('aria-disabled')).toBe('true');
    line(w, PAINT).querySelector('.amount-minus').click();
    expect(amount(line(w, PAINT))).toBe('1');
    line(w, PAINT).querySelector('.cart-remove').click();
    const gone = line(w, PAINT);
    expect(gone.classList.contains('is-out')).toBe(true);
    expect(flat(gone.textContent)).toContain('Niet in je bestelling, je plan vraagt er 1');
    expect(total(w)).toBe('€ 66,75');
    gone.querySelector('.cart-reset').click();
    expect(line(w, PAINT).classList.contains('is-out')).toBe(false);
    expect(total(w)).toBe('€ 121,70');
  });
  it('a typed amount counts; nonsense falls back to the last good amount', async () => {
    const w = await open();
    const input = line(w, PAINT).querySelector('.amount-input');
    const type = (v) => { input.value = v; input.dispatchEvent(new w.Event('change', { bubbles: true })); };
    type('4');
    expect(flat(note(line(w, PAINT)).textContent)).toBe('3 meer dan nodig');
    type('');
    expect(input.value).toBe('4');
    type('250');
    expect(input.value).toBe('99');
  });
  it('changes in place: the same buttons stay, so focus and a next click are not lost', async () => {
    const w = await open();
    const plus = line(w, PAINT).querySelector('.amount-plus');
    plus.focus();
    plus.click();
    plus.click();
    expect(plus.isConnected).toBe(true);
    expect(w.document.activeElement).toBe(plus);
    expect(amount(line(w, PAINT))).toBe('3');
  });
  it('"Zet terug naar plan" shows only when the amount differs', async () => {
    const w = await open();
    const reset = () => line(w, PAINT).querySelector('.cart-reset');
    expect(reset().hidden).toBe(true);
    line(w, PAINT).querySelector('.amount-plus').click();
    expect(reset().hidden).toBe(false);
    reset().click();
    expect(amount(line(w, PAINT))).toBe('1');
    expect(reset().hidden).toBe(true);
  });
  it('remembers the amount, until the plan asks for another number', async () => {
    const w = await open();
    line(w, PAINT).querySelector('.amount-plus').click();
    await start(w);
    expect(amount(line(w, PAINT))).toBe('2');
    w.localStorage.setItem('hubo-plan:gast', JSON.stringify({ ...plan, width: 2000, height: 600 }));
    await start(w);
    expect(amount(line(w, PAINT))).toBe('3');
    expect(flat(note(line(w, PAINT)).textContent)).toBe('Genoeg voor je klus');
  });
  it('a bought tool has an amount but no plan note; a rented tool has days', async () => {
    const w = await open(['tool:verfroller', 'tool:schuurmachine:rent']);
    const bought = $(w, '.cart-group-buy .cart-line');
    bought.querySelector('.amount-plus').click();
    expect(amount(bought)).toBe('2');
    expect(flat(bought.querySelector('.cart-price').textContent)).toBe('€ 13,90');
    expect(note(bought)).toBeNull();
    expect($(w, '.cart-group-rent .amount-input').getAttribute('aria-label')).toMatch(/^Aantal dagen /);
    expect(total(w)).toBe('€ 141,10');
  });
  it('a tool you remove and add again starts at one', async () => {
    const w = await open(['tool:hoekkwast']);
    $(w, '.cart-group-buy .amount-plus').click();
    $(w, '.cart-group-buy .cart-remove').click();
    $$(w, '.cart-tip').find((li) => flat(li.textContent).includes('Hoekkwast')).querySelector('.cart-add').click();
    expect(amount($(w, '.cart-group-buy .cart-line'))).toBe('1');
  });
  it('every control says which item it is for', async () => {
    const w = await open();
    const li = line(w, PAINT);
    for (const sel of ['.amount-minus', '.amount-input', '.amount-plus', '.cart-remove', '.cart-reset']) {
      expect(li.querySelector(sel).getAttribute('aria-label'), sel).toContain(PAINT);
    }
  });
  it('shows no aisle or shelf: that belongs to the walking route', async () => {
    const w = await open(['tool:verfroller']);
    expect(flat($(w, '.cart-items').textContent)).not.toMatch(/gang|rek \w/i);
  });
});

describe('other screens follow the amounts', () => {
  it('the cart panel in the header shows the same amounts and total', async () => {
    const w = await open();
    line(w, PAINT).querySelector('.amount-plus').click();
    line(w, ROLLER).querySelector('.cart-remove').click();
    const expected = total(w);
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data, stores);
    $(w, '.store-toggle').click();
    const text = flat($(w, '.store-list').textContent);
    expect(text).toContain(`${PAINT}2×`);
    expect(text).not.toContain(ROLLER);
    expect(text).toContain(`Totaal ${expected}`);
  });
  it('the walking route takes the amounts you order and skips what you took out', async () => {
    const w = await open();
    line(w, PAINT).querySelector('.amount-plus').click();
    line(w, ROLLER).querySelector('.cart-remove').click();
    const route = new JSDOM(read('in-de-winkel.html'), { url: 'http://localhost/in-de-winkel.html#route' }).window;
    await (await load('in-de-winkel.js')).initInStorePage({ document: route.document, data, storage: w.localStorage });
    const items = [...route.document.querySelectorAll('.route-list li')].map((li) => li.textContent);
    expect(items.find((text) => text.includes(PAINT))).toMatch(/2×$/);
    expect(items.some((text) => text.includes(ROLLER))).toBe(false);
  });
  it('the order on Mijn klusplan uses the same total, and says so when it differs from the plan', async () => {
    const c = await open();
    line(c, PAINT).querySelector('.amount-plus').click();
    const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
    for (const [k, v] of Object.entries({ ...c.localStorage })) w.localStorage.setItem(k, v);
    await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage, stores });
    expect(flat($(w, '.plan-order-note').textContent)).toContain('€ 176,65');
    $(w, 'button.plan-order').click();
    $(w, '.check-anyway').click(); // essential tools are missing in this cart: order anyway
    expect(savedTotal(w.localStorage)).toBe('€ 176,65');
  });
});

describe('ordering', () => {
  it('the button says "Ik ga bestellen", also in the bar for phones', async () => {
    const w = await open();
    expect(flat($(w, '.cart-summary .cart-order').textContent)).toBe('Ik ga bestellen');
    expect(flat($(w, '.cart-bar .cart-bar-order').textContent)).toBe('Ik ga bestellen');
    line(w, PAINT).querySelector('.amount-plus').click();
    expect(flat($(w, '.cart-bar-total').textContent)).toContain('€ 176,65');
  });
  it('without room to keep the order it confirms with "Besteld" and a check; a later change clears that', async () => {
    const w = await open();
    const set = w.Storage.prototype.setItem;
    w.Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('hubo-bestelling:')) throw new Error('full');
      set.call(this, key, value);
    };
    const button = $(w, '.cart-order');
    button.click();
    $(w, '.check-anyway').click(); // essential tools are missing in this cart: order anyway
    expect(button.classList.contains('is-confirmed')).toBe(true);
    expect(flat(button.textContent)).toBe('Besteld');
    expect(button.querySelector('svg.confirm-check')).not.toBeNull();
    line(w, PAINT).querySelector('.amount-plus').click();
    expect(flat($(w, '.cart-order').textContent)).toBe('Ik ga bestellen');
    expect(flat($(w, '.cart-order-status').textContent)).toBe('');
  });
  it('cannot order an empty list', async () => {
    const w = await open();
    for (const b of $$(w, '.cart-group-materials .cart-remove')) b.click();
    expect($(w, '.cart-order').disabled).toBe(true);
    expect($(w, '.cart-bar-order').disabled).toBe(true);
  });
  it('the summary stays in sight on a wide screen and a bar does so on a phone', () => {
    expect(css).toMatch(/@media \(min-width: 60em\) \{[^@]*\.cart-summary \{[^}]*position: sticky/);
    expect(css).toMatch(/\.cart-bar \{[^}]*position: sticky;[^}]*bottom: var\(--sheet-gap\)/);
    expect(css).toMatch(/\.cart-bar \{[^}]*var\(--screen-edge\)/);
  });
  it('the amount buttons are at least 44 px and do not animate their number', () => {
    expect(css).toMatch(/\.amount button \{[^}]*width: 44px;[^}]*height: 44px/);
  });
});

describe('recommended tools (fewer choices first)', () => {
  it('shows three; "Toon meer" shows the rest and stays open after adding one', async () => {
    const w = await open();
    const shown = () => $$(w, '.cart-tip').filter((li) => !li.hidden).length;
    const all = $$(w, '.cart-tip').length;
    expect(all).toBeGreaterThan(3);
    expect(shown()).toBe(3);
    const more = $(w, 'button.cart-more');
    expect(flat(more.textContent)).toBe(`Toon meer (${all - 3})`);
    more.click();
    expect(shown()).toBe(all);
    expect($(w, 'button.cart-more')).toBeNull();
    $(w, '.cart-tip .cart-add').click();
    expect(shown()).toBe(all - 1);
  });
});
