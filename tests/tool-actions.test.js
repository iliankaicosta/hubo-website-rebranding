// Ronde 6 (T5), US-03.26: icon buttons per tool on "Mijn klusplan".
// Changed: round 2, B7: words instead of icons. button.tool-have (aria-pressed, text "Heb ik al") and button.tool-cart
// (text "In mandje", after adding "Staat op je lijst"). Cart ids for tools: `tool:<id>` in the cart of cart-store.js.
// "Heb ik al" keeps its storage (hubo-tools:<profile>:<job>). The old checkbox is gone.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(htmlOf('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const plan = { project: 'badkamer-betegelen', width: 300, height: 240, answer3: 'Alleen de wand', answer4: 'Grijs', level: 'Beginner' };

async function open(w) {
  if (!w) {
    w = new JSDOM(htmlOf('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
    w.localStorage.setItem('hubo-profile', 'karim');
    (await load('plan-store.js')).savePlan(w.localStorage, plan);
  }
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage });
  return w;
}
const firstTool = async (w) => {
  const { toolsFor } = await load('tools-list.js');
  const t = toolsFor(plan.project, plan.level)[0];
  const li = $$(w, 'li.tool-item').find((x) => flat(x.textContent).includes(t.name));
  return { t, li };
};

describe('TC-03.26.a: every tool has two buttons', () => {
  it('has button.tool-have (aria-pressed) and button.tool-cart, each with an svg and an aria-label, and no checkbox', async () => {
    const w = await open();
    const items = $$(w, 'li.tool-item');
    expect(items.length).toBeGreaterThan(0);
    for (const li of items) {
      const have = li.querySelector('button.tool-have');
      const cart = li.querySelector('button.tool-cart');
      expect(have, 'tool-have').not.toBeNull();
      expect(cart, 'tool-cart').not.toBeNull();
      expect(have.getAttribute('aria-pressed')).toBe('false');
      for (const b of [have, cart]) {
        expect(b.querySelector('svg'), 'svg').not.toBeNull();
        expect(b.getAttribute('aria-label')?.length).toBeGreaterThan(3);
        expect(b.getAttribute('aria-label').startsWith(flat(b.textContent)), 'the label starts with the words you see').toBe(true);
      }
      expect(have.getAttribute('aria-label')).toContain('Heb ik al');
      expect(cart.getAttribute('aria-label')).toMatch(/^(Op mijn lijst|Koop): /);
      expect(li.querySelector('input[type="checkbox"]')).toBeNull();
    }
  });

  it('"Heb ik al" toggles aria-pressed and keeps using hubo-tools:<profile>:<job>', async () => {
    const w = await open();
    const { li } = await firstTool(w);
    li.querySelector('button.tool-have').click();
    expect(li.querySelector('button.tool-have').getAttribute('aria-pressed')).toBe('true');
    expect(w.localStorage.getItem('hubo-tools:karim:badkamer-betegelen')).toBeTruthy();
    li.querySelector('button.tool-have').click();
    expect(li.querySelector('button.tool-have').getAttribute('aria-pressed')).toBe('false');
  });

  it('big tools keep their rent and borrow buttons', async () => {
    const w = await open();
    expect($$(w, 'li.tool-item a.tool-rent').length).toBeGreaterThan(0);
    expect($$(w, 'li.tool-item a.tool-borrow').length).toBeGreaterThan(0);
  });
});

describe('TC-03.26.b: "Voeg toe aan winkelmandje" puts the tool in the cart', () => {
  it('adds "tool:<id>" to the cart, changes to "Staat op je lijst", and stays after a reload', async () => {
    const { loadCart } = await load('cart-store.js');
    const w = await open();
    const { t, li } = await firstTool(w);
    li.querySelector('button.tool-cart').click();
    expect(loadCart(w.localStorage).ids).toContain(`tool:${t.id}`);
    expect(li.querySelector('button.tool-cart').getAttribute('aria-label')).toContain('Staat op je lijst');
    expect(li.querySelector('button.tool-cart').getAttribute('aria-pressed')).toBe('true');
    await open(w);
    const again = (await firstTool(w)).li.querySelector('button.tool-cart');
    expect(again.getAttribute('aria-label')).toContain('Staat op je lijst');
    expect(loadCart(w.localStorage).ids).toContain(`tool:${t.id}`);
  });

  it('a second tap removes the tool again', async () => {
    const { loadCart } = await load('cart-store.js');
    const w = await open();
    const { t, li } = await firstTool(w);
    li.querySelector('button.tool-cart').click();
    li.querySelector('button.tool-cart').click();
    expect(loadCart(w.localStorage).ids).not.toContain(`tool:${t.id}`);
    expect(li.querySelector('button.tool-cart').getAttribute('aria-label')).not.toContain('Zit');
  });

  it('does not touch the products already in the cart', async () => {
    const { loadCart, saveCart } = await load('cart-store.js');
    const w = new JSDOM(htmlOf('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
    w.localStorage.setItem('hubo-profile', 'karim');
    (await load('plan-store.js')).savePlan(w.localStorage, plan);
    saveCart(w.localStorage, { ids: ['p-voorbeeld'], total: 12 });
    await open(w);
    (await firstTool(w)).li.querySelector('button.tool-cart').click();
    const cart = loadCart(w.localStorage);
    expect(cart.ids).toContain('p-voorbeeld');
    expect(cart.total).toBe(12);
  });
});

describe('TC-03.26.c: "Heb ik al" switches the cart button off', () => {
  it('disables button.tool-cart while "Heb ik al" is on, and enables it again', async () => {
    const w = await open();
    const { li } = await firstTool(w);
    expect(li.querySelector('button.tool-cart').disabled).toBe(false);
    li.querySelector('button.tool-have').click();
    expect(li.querySelector('button.tool-cart').disabled).toBe(true);
    li.querySelector('button.tool-have').click();
    expect(li.querySelector('button.tool-cart').disabled).toBe(false);
  });

  it('is still disabled after a reload', async () => {
    const w = await open();
    (await firstTool(w)).li.querySelector('button.tool-have').click();
    await open(w);
    expect((await firstTool(w)).li.querySelector('button.tool-cart').disabled).toBe(true);
  });
});
