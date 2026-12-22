// Reviewer points on the cart round (21 dec).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { savedTotal } from './helpers/saved-order.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const paint = { project: 'muur-schilderen', width: 400, height: 300, answer3: '', answer4: '', level: 'Beginner' };
const PAINT_ID = 'p01';

async function cart({ plan = paint, ids = [], extra = {} } = {}) {
  const w = new JSDOM(read('winkelmandje.html'), { url: 'http://localhost/winkelmandje.html' }).window;
  w.localStorage.setItem('hubo-plan:gast', JSON.stringify(plan));
  w.localStorage.setItem('hubo-kar:gast', JSON.stringify({ ids, total: 0 }));
  for (const [k, v] of Object.entries(extra)) w.localStorage.setItem(k, v);
  await (await load('winkelmandje.js')).initCartPage({ document: w.document, data, storage: w.localStorage, stores });
  const li = (id) => w.document.querySelector(`.cart-line[data-id="${id}"]`);
  return { w, doc: w.document, li };
}

describe('an example project on Mijn klusplan', () => {
  it('orders the amount of the plan on the screen, not of another plan', async () => {
    const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html?voorbeeld=rek-ophangen' }).window;
    w.localStorage.setItem('hubo-profile', 'emma');
    await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage, stores, search: '?voorbeeld=rek-ophangen' });
    const total = flat(w.document.querySelector('.plan-total td').textContent);
    const button = w.document.querySelector('.plan-order');
    expect(w.document.querySelector('.plan-order-note')).toBeNull();
    expect(button.disabled).toBe(false);
    button.click();
    w.document.querySelector('.check-anyway').click();
    expect(savedTotal(w.localStorage)).toBe(total);
  });
});

describe('focus around the amount buttons', () => {
  it('a tap that does not focus the button (Safari) never opens the number field', async () => {
    const { doc, li } = await cart();
    li(PAINT_ID).querySelector('.amount-plus').click();
    li(PAINT_ID).querySelector('.amount-minus').click();
    expect(doc.activeElement).toBe(doc.body);
  });
  it('a typed amount leaves the focus alone', async () => {
    const { w, doc, li } = await cart();
    const input = li(PAINT_ID).querySelector('.amount-input');
    input.value = '5';
    input.dispatchEvent(new w.Event('change', { bubbles: true }));
    expect(doc.activeElement).toBe(doc.body);
  });
  it('with the keyboard, the last minus keeps the focus, so holding Enter never turns around', async () => {
    const { doc, li } = await cart();
    li(PAINT_ID).querySelector('.amount-plus').click();
    const minus = li(PAINT_ID).querySelector('.amount-minus');
    minus.focus();
    minus.click();
    minus.click();
    expect(doc.activeElement).toBe(minus);
  });
  it('"Zet terug naar plan" hands the focus to plus, not to the number field', async () => {
    const { doc, li } = await cart();
    li(PAINT_ID).querySelector('.amount-plus').click();
    li(PAINT_ID).querySelector('.cart-reset').click();
    expect(doc.activeElement).toBe(li(PAINT_ID).querySelector('.amount-plus'));
  });
});

describe('amounts at the edges', () => {
  it('a job that needs more than 99 can still go one up or down', async () => {
    const { doc } = await cart({ plan: { ...paint, project: 'laminaat-leggen', width: 2000, height: 1500 } });
    const first = doc.querySelector('.cart-line');
    const value = () => Number(first.querySelector('.amount-input').value);
    const need = value();
    expect(need).toBeGreaterThan(99);
    first.querySelector('.amount-minus').click();
    expect(value()).toBe(need - 1);
    first.querySelector('.amount-plus').click();
    first.querySelector('.amount-plus').click();
    expect(value()).toBe(need + 1);
  });
  it('damaged storage does not break the buttons', async () => {
    for (const bad of ['{"materials":"x","tools":"y"}', '[]', 'null', '{{']) {
      const { li } = await cart({ extra: { 'hubo-aantallen:gast': bad } });
      li(PAINT_ID).querySelector('.amount-plus').click();
      expect(li(PAINT_ID).querySelector('.amount-input').value, bad).toBe('2');
    }
  });
  it('everything taken out: the walking route is empty too', async () => {
    const { w, doc } = await cart();
    for (const b of [...doc.querySelectorAll('.cart-remove')]) b.click();
    const s = new JSDOM(read('in-de-winkel.html'), { url: 'http://localhost/in-de-winkel.html#route' }).window;
    for (const key of ['hubo-plan:gast', 'hubo-aantallen:gast']) s.localStorage.setItem(key, w.localStorage.getItem(key));
    await (await load('in-de-winkel.js')).initInStorePage({ document: s.document, data, storage: s.localStorage });
    const main = s.document.querySelector('#inhoud');
    expect(flat(main.textContent)).toContain('Je hebt geen materiaal in je bestelling');
    expect(main.querySelector('a[href="winkelmandje.html"]')).not.toBeNull();
  });
});

describe('what the page tells', () => {
  it('one status line reads the new amount and the total, also for a tool', async () => {
    const { doc, li } = await cart({ ids: ['tool:verfroller'] });
    const said = () => flat(doc.querySelector('.cart-announce[role="status"]').textContent);
    li(PAINT_ID).querySelector('.amount-plus').click();
    expect(said()).toMatch(/Muurverf mat wit 10 L: 2, 1 meer dan nodig\. Totaal € /);
    doc.querySelector('.cart-group-buy .amount-plus').click();
    expect(said()).toMatch(/Verfroller met rolsteel: 2\. Totaal € /);
    expect(doc.querySelector('.cart-need[aria-live]')).toBeNull();
  });
  it('another profile does not see the confirmation of the first', async () => {
    const { w, doc } = await cart({ extra: { 'hubo-plan:emma': JSON.stringify(paint) } });
    doc.querySelector('.cart-order').click();
    w.localStorage.setItem('hubo-profile', 'emma');
    doc.dispatchEvent(new w.CustomEvent('hubo-cart-changed'));
    expect(flat(doc.querySelector('.cart-order').textContent)).toBe('Ik ga bestellen');
  });
});
