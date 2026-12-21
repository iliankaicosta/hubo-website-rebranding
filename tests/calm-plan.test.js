// Round 2 (21 Dec) on "Mijn klusplan": C3 product lines like the cart, B7 one clear tool button, B2 the plan first.
import { describe, it, expect } from 'vitest';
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
const floor = { project: 'laminaat-leggen', width: 400, height: 300, answer3: '', answer4: '', level: 'Gemiddeld' };
const grout = { project: 'badkamer-betegelen', width: 300, height: 240, answer3: '', answer4: '', level: 'Beginner' };

async function open({ plan = floor, cart = [], extra = {}, search = '' } = {}) {
  const w = new JSDOM(read('klusplan.html'), { url: `http://localhost/klusplan.html${search}` }).window;
  if (plan) w.localStorage.setItem('hubo-plan:gast', JSON.stringify(plan));
  w.localStorage.setItem('hubo-kar:gast', JSON.stringify({ ids: cart, total: 0 }));
  for (const [k, v] of Object.entries(extra)) w.localStorage.setItem(k, v);
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage, stores, search });
  return w;
}
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const text = (w, sel) => flat($(w, sel)?.textContent);

describe('C3: a product line reads like the cart: photo, name, amount, price', () => {
  it('has three columns; the stock stands under the name, the aisle waits for the walking route', async () => {
    const w = await open();
    expect($$(w, '.plan-materials thead th').map((th) => flat(th.textContent))).toEqual(['Product', 'Aantal', 'Prijs']);
    const row = $(w, '.plan-materials tbody tr');
    expect(row.children).toHaveLength(3);
    const product = row.children[0].querySelector('.plan-product');
    expect(product.children[0].matches('img.product-photo')).toBe(true);
    expect(product.querySelector('.plan-product-name')).not.toBeNull();
    expect(flat(product.querySelector('.plan-stock').textContent)).toMatch(/^\d+ op voorraad$/);
    expect(text(w, '.plan-materials')).not.toMatch(/Gang/);
  });
  it('says it in words when a product is sold out', async () => {
    const row = $$(await open({ plan: grout }), '.plan-materials tbody tr').find((tr) => tr.textContent.includes('Voegmortel'));
    expect(flat(row.querySelector('.plan-stock').textContent)).toBe('Niet op voorraad');
  });
  it('uses the photo size of the cart and no text under 14 px', () => {
    expect(css).toMatch(/\.plan-materials \.product-photo \{[^}]*width: 72px; height: 54px/);
    expect(css).toMatch(/\.plan-stock \{[^}]*font-size: 0\.875rem/);
  });
});

describe('B7: one button with words per tool, and a quiet "Heb ik al"', () => {
  const item = (w, name) => $$(w, 'li.tool-item').find((li) => flat(li.textContent).includes(name));
  it('a small tool has the button "In mandje" and the text link "Heb ik al", no cross', async () => {
    const w = await open();
    for (const li of $$(w, 'li.tool-item:not(.is-big)')) {
      const name = flat(li.querySelector('.tool-name').textContent);
      const [cart, have, ...rest] = li.querySelectorAll('.tool-actions > button');
      expect(rest).toEqual([]);
      expect(flat(cart.textContent)).toBe('In mandje');
      expect(cart.getAttribute('aria-label')).toBe(`In mandje: ${name}`);
      expect(flat(have.textContent)).toBe('Heb ik al');
      expect(have.getAttribute('aria-label')).toBe(`Heb ik al: ${name}`);
      expect(have.innerHTML).not.toContain('M6 6l12 12');
    }
  });
  it('the button says so when the tool is in the cart', async () => {
    const w = await open();
    const cart = $(w, 'li.tool-item:not(.is-big) .tool-cart');
    cart.click();
    expect(flat(cart.textContent)).toBe('Zit in mandje');
    expect(cart.getAttribute('aria-label')).toMatch(/^Zit in mandje: /);
    cart.click();
    expect(flat(cart.textContent)).toBe('In mandje');
  });
  it('a big tool says what the button does: rent (first) or buy', async () => {
    const w = await open({ plan: { ...floor, project: 'muur-schilderen' } });
    const li = item(w, 'Excentrische schuurmachine');
    const labels = () => [...li.querySelectorAll('.tool-actions > button')].map((b) => flat(b.textContent));
    expect(labels()).toEqual(['Huur in mandje', 'Koop in mandje', 'Heb ik al']);
    li.querySelector('.tool-cart-rent').click();
    expect(labels()).toEqual(['Huur zit in mandje', 'Koop in mandje', 'Heb ik al']);
    for (const a of li.querySelectorAll('.tool-buttons a')) expect(a.classList.contains('btn-secondary')).toBe(false);
  });
  it('the text above no longer speaks of a cross', async () => {
    expect(text(await open(), '.plan-tools')).not.toMatch(/kruisje/);
  });
  it('"Heb ik al" is a text link that you can tap easily', () => {
    expect(css).toMatch(/\.tool-have \{[^}]*min-height: 44px[^}]*text-decoration: underline/);
  });
});
