// Feedback Ilian 27 Dec: what is chosen for you is not in your cart yet. It is once you scan it in the store or order it.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const css = read('css/styles.css');
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const wall = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een gladde, gepleisterde muur', answer4: 'Mat', level: 'Beginner' };
const floor = { project: 'laminaat-leggen', width: 400, height: 300, answer3: 'Kale betonvloer', answer4: 'Schuin, in een visgraatpatroon', level: 'Beginner' };

async function page(file, { plan = wall, tools = [], navigate = () => {} } = {}) {
  const w = new JSDOM(read(file), { url: `http://localhost/${file}` }).window;
  const storage = w.localStorage;
  if (plan) (await load('plan-store.js')).savePlan(storage, plan);
  const cart = await load('cart-store.js');
  if (tools.length) cart.saveCart(storage, { ids: tools, total: 0 });
  (await load('store-menu.js')).initStoreMenu(w.document, storage, data, stores);
  if (file === 'klusplan.html') await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage, stores, navigate });
  if (file === 'winkelmandje.html') await (await load('winkelmandje.js')).initCartPage({ document: w.document, data, storage, stores, navigate });
  const changed = () => w.document.dispatchEvent(new w.CustomEvent('hubo-cart-changed'));
  return { w, storage, cart, take: (id) => { cart.takeInStore(storage, id, 0); changed(); }, changed };
}
const badge = (w) => $(w, '.store-count');
const names = (w, group) => $$(w, `#store-panel .store-group-${group} .store-item-name`).map((n) => flat(n.textContent));

describe('the number on the cart button', () => {
  it('is an open circle with what is chosen, and a filled one with what is in the cart', async () => {
    const { w, take } = await page('index.html');
    expect(badge(w).hidden).toBe(false);
    expect(badge(w).textContent).toBe('5');
    expect(badge(w).classList.contains('is-chosen')).toBe(true);
    expect($(w, '.store-toggle').getAttribute('aria-label')).toBe('Mee naar de winkel, 5 op je lijst');
    take('p01');
    expect(badge(w).textContent).toBe('1/5');
    expect(badge(w).classList.contains('is-chosen')).toBe(false);
    expect($(w, '.store-toggle').getAttribute('aria-label')).toBe('Mee naar de winkel, 1 van 5 in je mandje');
  });
  it('without a plan, a tool or a product of your own there is no number', async () => {
    const { w } = await page('index.html', { plan: null });
    expect(badge(w).hidden).toBe(true);
  });
  it('the open circle is white with a blue number', () => {
    expect(css).toMatch(/\.store-count\.is-chosen \{[^}]*color: var\(--color-blue\); background: var\(--color-white\); border-color: var\(--color-blue\)/);
  });
});

describe('the cart panel', () => {
  it('shows what is chosen apart from what is in the cart', async () => {
    const { w, take } = await page('index.html');
    $(w, '.store-toggle').click();
    expect(names(w, 'chosen')).toHaveLength(5);
    expect(names(w, 'taken')).toEqual([]);
    expect($(w, '.store-group-taken')).toBeNull();
    expect(flat($(w, '.store-group-chosen .store-list-title').textContent)).toBe('Op je lijst (5)');
    expect(flat($(w, '.store-group-chosen .store-list-note').textContent)).toBe('Nog niet in je mandje. Scan het in de winkel of bestel het online.');
    take('p01');
    expect(flat($(w, '.store-group-taken .store-list-title').textContent)).toBe('In je mandje (1)');
    expect(names(w, 'taken')).toEqual(['Muurverf mat wit 10 L']);
    expect(names(w, 'chosen')).toHaveLength(4);
  });
  it('the buttons for in the store show on a phone only', () => {
    expect(css).toMatch(/@media \(min-width: 48em\) and \(min-height: 30\.01em\) \{ :is\(\.store-title, \.store-link\) \{ display: none; \} \}/);
  });
});

describe('an online order puts everything in the cart', () => {
  it('from Mijn klusplan, with the tools too', async () => {
    const { w, storage, cart } = await page('klusplan.html', { tools: ['tool:hoekkwast'] });
    $(w, '.plan-order').click();
    [...w.document.querySelectorAll('.check-anyway')].forEach((b) => b.click());
    expect(cart.takenIds(cart.loadCart(storage)).sort()).toEqual(['p01', 'p02', 'p03', 'p04', 'p05', 'tool:hoekkwast']);
  });
  it('a product you scanned for one job is not in the cart for the next job', async () => {
    const { storage, cart, take } = await page('index.html');
    take('p01');
    const { savePlan, openPlan } = await load('plan-store.js');
    savePlan(storage, floor);
    expect(cart.loadCart(storage).ids).toEqual([]);
    openPlan(storage, wall.project);
    expect(cart.loadCart(storage).ids).toEqual(['p01']);
  });
});

describe('what you took stays with its job', () => {
  it('also when you add a tool or scan something for another job', async () => {
    const { storage, cart, take } = await page('index.html');
    const { savePlan, openPlan } = await load('plan-store.js');
    take('p01');
    take('p02');
    savePlan(storage, floor);
    cart.saveCart(storage, { ids: [...cart.loadCart(storage).ids, 'tool:hoekkwast'], total: 0 });
    take('p06');
    expect(cart.takenIds(cart.loadCart(storage))).toEqual(['p06']);
    openPlan(storage, wall.project);
    expect(cart.takenIds(cart.loadCart(storage))).toEqual(['p01', 'p02']);
    expect(cart.loadCart(storage).ids).toContain('tool:hoekkwast');
    cart.putBackInStore(storage, 'p01');
    openPlan(storage, floor.project);
    expect(cart.takenIds(cart.loadCart(storage))).toEqual(['p06']);
    openPlan(storage, wall.project);
    expect(cart.takenIds(cart.loadCart(storage))).toEqual(['p02']);
  });
  it('a loose product belongs to no job: once taken it is in the cart for all, once put back for none', async () => {
    const { storage, cart, take } = await page('index.html');
    const { savePlan, openPlan } = await load('plan-store.js');
    (await load('loose-products.js')).setLoose(storage, 'p09', 1);
    take('p09');
    savePlan(storage, floor);
    expect(cart.takenIds(cart.loadCart(storage))).toEqual(['p09']);
    take('p06');
    cart.putBackInStore(storage, 'p09');
    openPlan(storage, wall.project);
    expect(cart.takenIds(cart.loadCart(storage))).toEqual([]);
  });
  it('ordering an example job leaves your own cart alone', async () => {
    const { storage, cart } = await page('index.html', { plan: null });
    const { placeOrder } = await load('order.js');
    placeOrder({ document: null, storage, order: { lines: [{ id: 'p09', name: 'x', quantity: 1, lineTotal: 1 }], total: 1, example: true }, navigate: () => {} });
    expect(cart.loadCart(storage).ids).toEqual([]);
  });
});

describe('the list at the bottom of Mijn klusplan', () => {
  it('has a title for the material and one for the tools, and the tools have a cross', async () => {
    const { w } = await page('klusplan.html', { tools: ['tool:hoekkwast'] });
    expect(flat($(w, '.plan-tray h3').textContent)).toBe('Jouw lijst');
    expect($$(w, '.plan-tray .plan-tray-group').map((n) => flat(n.textContent))).toEqual(['Materiaal', 'Gereedschap']);
    const tool = $(w, '.plan-tray [data-cart-id="tool:hoekkwast"]');
    expect(tool.classList.contains('is-extra')).toBe(true);
    expect(tool.querySelector('.plan-tool-remove').getAttribute('aria-label')).toMatch(/^Verwijder .* van je lijst$/);
    expect($(w, '.plan-tray [data-cart-id="p01"]').classList.contains('is-extra')).toBe(false);
  });
  it('the tools have a bluer card', () => {
    expect(css).toMatch(/\.plan-tool-tile\.is-extra \{[^}]*background: var\(--color-blue-20\)/);
  });
  it('a card says when it is in the cart', async () => {
    const { w, take } = await page('klusplan.html');
    const card = () => $(w, '.plan-tray [data-cart-id="p01"]');
    expect(card().classList.contains('is-taken')).toBe(false);
    take('p01');
    expect(card().classList.contains('is-taken')).toBe(true);
    expect(flat(card().textContent)).toContain('In je mandje');
  });
});

describe('the page Winkelmandje', () => {
  it('says what is in the cart and what is only chosen', async () => {
    const { w, take } = await page('winkelmandje.html');
    const state = () => flat($(w, '.cart-state').textContent);
    const mark = () => $(w, '.cart-line[data-id="p01"] .cart-taken');
    expect(state()).toBe('Nog niets in je mandje. Deze 5 staan op je lijst. Scan ze in de winkel of bestel ze online.');
    expect(mark().hidden).toBe(true);
    take('p01');
    expect(state()).toBe('1 van 5 in je mandje. De rest staat op je lijst. Scan het in de winkel of bestel het online.');
    expect(mark().hidden).toBe(false);
    expect(flat(mark().textContent)).toBe('In je mandje');
    for (const id of ['p02', 'p03', 'p04', 'p05']) take(id);
    expect(state()).toBe('Alles zit in je mandje.');
  });
});

describe('the finished floor', () => {
  it('shows herringbone when you chose that', async () => {
    const { w } = await page('klusplan.html', { plan: floor });
    expect($(w, '.plan-visual [data-pattern]').getAttribute('data-pattern')).toBe('visgraat');
  });
  it('and straight planks when you did not', async () => {
    const { w } = await page('klusplan.html', { plan: { ...floor, answer4: 'Recht, evenwijdig aan de muur' } });
    expect($(w, '.plan-visual [data-pattern]').getAttribute('data-pattern')).toBe('recht');
  });
});
