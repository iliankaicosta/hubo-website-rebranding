// Feedback 20 dec (1, 3): tools in the cart are in the same list as the products, with prices; the panel names the chosen store.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (f) => readFileSync(resolve(src, f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const plan = { project: 'muur-schilderen', width: 400, height: 300, answer3: '', answer4: '', level: 'Beginner' };

async function open({ withPlan = true, cart = [] } = {}) {
  const w = new JSDOM(read('index.html'), { url: 'http://localhost/index.html' }).window;
  if (withPlan) w.localStorage.setItem('hubo-plan:gast', JSON.stringify(plan));
  w.localStorage.setItem('hubo-kar:gast', JSON.stringify({ ids: cart, total: 0 }));
  (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data, stores);
  w.document.querySelector('.store-toggle').click();
  return w;
}
afterEach(() => vi.resetModules());
const items = (w) => [...w.document.querySelectorAll('#store-panel .store-list-item')].map((li) => flat(li.textContent));

describe('the cart panel list with tools', () => {
  it('shows tools as items of the same list, with the price (rent: how many days)', async () => {
    const w = await open({ cart: ['tool:verfroller', 'tool:schuurmachine:rent'] });
    const all = items(w);
    expect(all.some((t) => t.includes('Verfroller met rolsteel') && t.includes('€ 6,95'))).toBe(true);
    expect(all.some((t) => t.includes('Excentrische schuurmachine (huur, 1 dag)') && t.includes('€ 5,50'))).toBe(true);
    expect(w.document.querySelectorAll('#store-panel .store-list-items')).toHaveLength(1);
  });
  it('counts the tools in the total', async () => {
    const w = await open({ cart: ['tool:verfroller', 'tool:schuurmachine:rent'] });
    expect(flat(w.document.querySelector('#store-panel .store-list-total').textContent)).toBe('Totaal € 134,15');
  });
  it('without a plan the tools are still listed', async () => {
    const w = await open({ withPlan: false, cart: ['tool:hoekkwast'] });
    expect(items(w).join(' ')).toContain('Hoekkwast');
  });
  it('a chosen tool counts on the list, not as taken (Changed 27 Dec)', async () => {
    const w = await open({ cart: ['tool:verfroller', 'tool:schuurmachine:rent'] });
    expect(w.document.querySelector('.store-count').classList.contains('is-chosen')).toBe(true);
    expect(w.document.querySelector('.store-progress').hidden).toBe(true);
  });
});

// Changed: feedback 21 dec, round 4: the days are in the total, so the note "counts once" is gone.
describe('review points', () => {
  it('a longer rent shows its days and its full price', async () => {
    const w = await open({ cart: ['tool:schuurmachine:rent'] });
    w.document.querySelector('.store-toggle').click();
    (await load('cart-amounts.js')).setToolAmount(w.localStorage, 'tool:schuurmachine:rent', 3);
    w.document.querySelector('.store-toggle').click();
    expect(items(w).join(' ')).toContain('(huur, 3 dagen)');
    expect(items(w).join(' ')).toContain('€ 16,50');
  });
});

describe('the cart panel names the store', () => {
  it('shows the default store Wilrijk, and the new one after a change', async () => {
    const w = await open();
    const line = () => flat(w.document.querySelector('#store-panel .store-chosen')?.textContent);
    expect(line()).toContain('HUBO Wilrijk');
    const { setMyStore } = await load('my-store.js');
    setMyStore(w.localStorage, 'mechelen', w.document);
    expect(line()).toContain('HUBO Mechelen');
  });
});
