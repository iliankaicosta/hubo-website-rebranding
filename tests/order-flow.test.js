// Feedback 21 dec (round 4): rent per day, essentials first with a check before ordering, the whole cart in the tray, a thank-you page.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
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
const plan = { project: 'laminaat-leggen', width: 400, height: 300, answer3: 'Beton', answer4: 'Eik', level: 'Gemiddeld' };
const ESSENTIAL = ['vloerzaag', 'meetlint', 'afstandhouders', 'aantrekijzer', 'hobbymes'];

async function open(page, { cart = [], owned = [], search = '', profile } = {}) {
  const w = new JSDOM(read(`${page}.html`), { url: `http://localhost/${page}.html` }).window;
  const who = profile ?? 'gast';
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  w.localStorage.setItem(`hubo-plan:${who}`, JSON.stringify(plan));
  w.localStorage.setItem(`hubo-kar:${who}`, JSON.stringify({ ids: cart, total: 0 }));
  w.localStorage.setItem(`hubo-tools:${who}:laminaat-leggen`, JSON.stringify(owned));
  const went = [];
  const options = { document: w.document, data, storage: w.localStorage, stores, navigate: (url) => went.push(url) };
  if (page === 'klusplan') await (await load('klusplan.js')).initKlusplan({ ...options, search });
  else await (await load('winkelmandje.js')).initCartPage(options);
  return { w, went };
}
const saved = (w) => JSON.parse(w.localStorage.getItem('hubo-kar:gast')).ids;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tool = (w, name) => $$(w, 'li.tool-item').find((li) => flat(li.querySelector('.tool-name').textContent) === name);

describe('renting per day', () => {
  it('costs 4 to 7% of the price of the tool per day', async () => {
    const { toolsFor } = await load('tools-list.js');
    const big = data.projects.flatMap((p) => toolsFor(p.id, 'Gevorderd')).filter((t) => t.rent);
    expect(big.length).toBeGreaterThan(3);
    for (const t of big) {
      expect(t.rent.price / t.price, t.name).toBeGreaterThan(0.04);
      expect(t.rent.price / t.price, t.name).toBeLessThan(0.07);
    }
  });
  it('the cart asks for how many days and counts them in the total', async () => {
    const { w } = await open('winkelmandje', { cart: ['tool:vloerzaag:rent'] });
    const line = () => $(w, '.cart-group-rent .cart-line');
    expect(line().querySelector('.amount-input').getAttribute('aria-label')).toBe('Aantal dagen Vloerzaag');
    expect(flat(line().textContent)).toContain('€ 7,95 per dag');
    line().querySelector('.amount-plus').click();
    line().querySelector('.amount-plus').click();
    expect(flat(line().textContent)).toContain('3 dagen');
    expect(flat(line().querySelector('.cart-price').textContent)).toBe('€ 23,85');
    expect($$(w, '.cart-sum').map((li) => flat(li.textContent))).toContain('Huren € 23,85');
  });
  it('the plan has the same choice, only while the tool is rented', async () => {
    const { w } = await open('klusplan');
    const days = () => tool(w, 'Vloerzaag').querySelector('.tool-days');
    expect(days().hidden).toBe(true);
    tool(w, 'Vloerzaag').querySelector('.tool-cart-rent').click();
    expect(days().hidden).toBe(false);
    days().querySelector('.amount-plus').click();
    expect(flat(days().textContent)).toContain('2 dagen');
    expect(flat(days().textContent)).toContain('€ 15,90');
    const { cartTools } = await load('cart-contents.js');
    expect(cartTools(w.localStorage)[0]).toMatchObject({ days: 2, lineTotal: 15.9 });
  });
  it('never rents longer than 14 days', async () => {
    const { rentDays, setToolAmount } = await load('cart-amounts.js');
    const { w } = await open('winkelmandje');
    setToolAmount(w.localStorage, 'tool:vloerzaag:rent', 40);
    expect(rentDays(w.localStorage, 'tool:vloerzaag:rent')).toBe(1);
  });
});

describe('essential tools first', () => {
  it('starts with every essential tool, also the one you rent, then the handy ones', async () => {
    const { w } = await open('klusplan');
    expect($$(w, '.plan-tools h3').map((h) => flat(h.textContent)).slice(0, 2)).toEqual(['Essentieel', 'Handig om te hebben']);
    expect($$(w, '.tool-essentials li.tool-item')).toHaveLength(ESSENTIAL.length);
    expect(tool(w, 'Vloerzaag').closest('.tool-essentials')).not.toBeNull();
  });
  it('counts what is arranged, by the cart or by "Heb ik al"', async () => {
    const { w } = await open('klusplan', { cart: ['tool:meetlint'] });
    const count = () => flat($(w, '.tool-essentials .essentials-count').textContent);
    expect(count()).toBe('1 van 5 geregeld');
    tool(w, 'Hobbymes').querySelector('.tool-have').click();
    expect(count()).toBe('2 van 5 geregeld');
    expect(tool(w, 'Hobbymes').querySelector('.tool-open').hidden).toBe(true);
    expect(tool(w, 'Vloerzaag').querySelector('.tool-open').hidden).toBe(false);
    expect(tool(w, 'Kniebeschermers').querySelector('.tool-open')).toBeNull();
  });
  it('orders after the tools, not before', async () => {
    const { w } = await open('klusplan');
    const order = $(w, '.plan-order');
    expect($(w, '#gereedschap').compareDocumentPosition(order) & 4).toBeTruthy();
    expect($(w, '#stappen').compareDocumentPosition(order) & 2).toBeTruthy();
  });
  it('uses no English "Nice to have" anywhere on the site', () => {
    for (const f of [...readdirSync(resolve(root, 'src')).filter((n) => n.endsWith('.html')), ...readdirSync(resolve(root, 'src/js')).filter((n) => n.endsWith('.js')).map((n) => `js/${n}`)]) {
      expect(read(f), f).not.toMatch(/nice to have|must have/i);
    }
  });
});

describe.each([['klusplan', '.plan-order'], ['winkelmandje', '.cart-order']])('the check before ordering on %s', (page, button) => {
  it('names what is missing instead of ordering', async () => {
    const { w, went } = await open(page, { cart: ['tool:meetlint'] });
    $(w, button).click();
    const check = $(w, 'dialog.order-check');
    expect(flat(check.querySelector('h2').textContent)).toBe('Je mist nog 4 essentiële stukken gereedschap');
    expect(check.querySelectorAll('.check-tool')).toHaveLength(4);
    await wait(900);
    expect(went).toEqual([]);
  });
  it('choose per tool, then order', async () => {
    const { w, went } = await open(page, { cart: ['tool:meetlint', 'tool:afstandhouders', 'tool:aantrekijzer'] });
    $(w, button).click();
    const [saw, knife] = $$(w, '.check-tool');
    expect($(w, '.check-order').hidden).toBe(true);
    saw.querySelector('.check-rent').click();
    knife.querySelector('.check-own').click();
    expect(saved(w)).toContain('tool:vloerzaag:rent');
    expect(JSON.parse(w.localStorage.getItem('hubo-tools:gast:laminaat-leggen'))).toEqual(['hobbymes']);
    expect(flat($(w, '.order-check h2').textContent)).toBe('Je hebt alles wat je nodig hebt');
    $(w, '.check-order').click();
    expect($(w, 'dialog.order-check')).toBeNull();
    await wait(900);
    expect(went).toEqual(['bedankt.html']);
  });
  it('adds all at once: big tools are rented', async () => {
    const { w } = await open(page);
    $(w, button).click();
    $(w, '.check-all').click();
    expect(saved(w)).toEqual(['tool:vloerzaag:rent', 'tool:meetlint', 'tool:afstandhouders', 'tool:aantrekijzer', 'tool:hobbymes']);
  });
  it('lets you order without them, and closing the check orders nothing', async () => {
    const { w, went } = await open(page);
    $(w, button).click();
    $(w, '.dialog-close').click();
    expect($(w, 'dialog.order-check')).toBeNull();
    expect(w.localStorage.getItem('hubo-bestelling:gast')).toBeNull();
    $(w, button).click();
    $(w, '.check-anyway').click();
    await wait(900);
    expect(went).toEqual(['bedankt.html']);
  });
  // Changed 22 Dec (Ilian): no confirmation in between, the thank-you page is the confirmation.
  it('goes straight to the thank-you page when everything essential is arranged', async () => {
    const { w, went } = await open(page, { owned: ESSENTIAL });
    const status = page === 'klusplan' ? '.plan-order-status' : '.cart-order-status';
    $(w, button).click();
    expect(went).toEqual(['bedankt.html']);
    expect($(w, 'dialog.order-check')).toBeNull();
    expect(flat($(w, button).textContent)).toBe('Ik ga bestellen');
    expect(flat($(w, status).textContent)).toBe('');
  });
  it('confirms on this page when the browser cannot keep the order for the next page', async () => {
    const { w, went } = await open(page, { owned: ESSENTIAL });
    const set = w.Storage.prototype.setItem;
    w.Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('hubo-bestelling:')) throw new Error('full');
      set.call(this, key, value);
    };
    $(w, button).click();
    expect(went).toEqual([]);
    expect(flat($(w, button).textContent)).toBe('Besteld');
    expect(flat($(w, page === 'klusplan' ? '.plan-order-status' : '.cart-order-status').textContent)).toMatch(/HUBO Wilrijk.*demo/);
  });
});

describe('the cart page warns early', () => {
  it('shows a notice above the list until the essentials are arranged', async () => {
    const { w, went } = await open('winkelmandje', { cart: ['tool:meetlint'] });
    expect(flat($(w, '.cart-missing').textContent)).toContain('4 essentiële stukken gereedschap');
    $(w, '.cart-missing button').click();
    $(w, '.check-all').click();
    expect(flat($(w, '.check-order').textContent)).toBe('Klaar');
    $(w, '.check-order').click();
    expect($(w, '.cart-missing')).toBeNull();
    await wait(900);
    expect(went).toEqual([]);
  });
});

describe('the tray shows the whole cart', () => {
  it('has the materials and the tools with their amounts, and the total of the cart', async () => {
    const { w } = await open('klusplan', { cart: ['tool:meetlint', 'tool:vloerzaag:rent'] });
    const { cartContents } = await load('cart-contents.js');
    const contents = cartContents(w.localStorage, data, plan);
    expect(flat($(w, '.plan-tray h3').textContent)).toBe('Je winkelmandje');
    expect($$(w, '.plan-tool-tile')).toHaveLength(contents.materials.length + 2);
    expect(flat($(w, '.plan-tray-count').textContent)).toBe(`${contents.materials.length + 2} · € ${contents.total.toFixed(2).replace('.', ',')}`);
    const text = flat($(w, '.plan-tool-tiles').textContent);
    expect(text).toContain(contents.materials[0].name);
    expect(text).toContain('Vloerzaag (huur)1 dag · € 7,95');
    expect(text).not.toMatch(/gang|voorraad|gereedschap:/i);
  });
  it('leaves out a material you took out of the cart', async () => {
    const { w } = await open('klusplan');
    const { cartContents } = await load('cart-contents.js');
    const { setMaterialAmount } = await load('cart-amounts.js');
    const [first] = cartContents(w.localStorage, data, plan).materials;
    const before = $$(w, '.plan-tool-tile').length;
    setMaterialAmount(w.localStorage, plan.project, first.id, 0, first.need);
    w.document.dispatchEvent(new w.CustomEvent('hubo-cart-changed'));
    expect($$(w, '.plan-tool-tile')).toHaveLength(before - 1);
  });
});

describe('the thank-you page', () => {
  async function thanks(order) {
    const w = new JSDOM(read('bedankt.html'), { url: 'http://localhost/bedankt.html' }).window;
    if (order) w.localStorage.setItem('hubo-bestelling:gast', order);
    (await load('bedankt.js')).initThanksPage({ document: w.document, storage: w.localStorage, stores });
    return w;
  }
  it('shows what you ordered, where to pick it up and what is next', async () => {
    expect(existsSync(resolve(root, 'src/bedankt.html'))).toBe(true);
    const { w: shop } = await open('winkelmandje', { cart: ['tool:vloerzaag:rent'], owned: ESSENTIAL });
    const total = flat($(shop, '.cart-total strong').textContent);
    $(shop, '.cart-order').click();
    const w = await thanks(shop.localStorage.getItem('hubo-bestelling:gast'));
    const text = flat($(w, 'main').textContent);
    expect(flat($(w, 'h1').textContent)).toBe('Bedankt voor je bestelling!');
    expect(text).toContain('HUBO Wilrijk');
    expect(text).toContain(total);
    expect(text).toContain('Vloerzaag');
    expect(text).toMatch(/huur, 1 dag/i);
    expect(text).toContain('Dit is een demo');
    expect($(w, 'main a.btn-primary').getAttribute('href')).toBe('klusplan.html#stappen');
  });
  it('without an order, or with a broken one, it leads to the cart', async () => {
    for (const order of [null, 'x', '{}', '{"lines":[{}]}']) {
      const w = await thanks(order);
      expect(flat($(w, 'main').textContent)).toContain('Je hebt nog niets besteld');
      expect($(w, 'main a[href="winkelmandje.html"]')).not.toBeNull();
    }
  });
});

describe('review of round 4', () => {
  const click = (w, node, init = {}) => node.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, ...init }));
  it('the second tap of a double tap does nothing in the check', async () => {
    const { w } = await open('winkelmandje');
    $(w, '.cart-bar-order').click();
    for (const sel of ['.check-anyway', '.check-all', '.check-own', 'dialog.order-check']) click(w, $(w, sel), { detail: 2, clientX: 900 });
    expect($(w, 'dialog.order-check')).not.toBeNull();
    expect(w.localStorage.getItem('hubo-bestelling:gast')).toBeNull();
    expect(saved(w)).toEqual([]);
  });
  it('a click on the edge inside the check keeps it open, a click beside it closes it', async () => {
    const { w } = await open('klusplan');
    $(w, '.plan-order').click();
    const check = $(w, 'dialog.order-check');
    check.getBoundingClientRect = () => ({ left: 100, right: 500, top: 100, bottom: 500 });
    click(w, check, { clientX: 110, clientY: 300 });
    expect($(w, 'dialog.order-check')).not.toBeNull();
    click(w, check, { clientX: 50, clientY: 300 });
    expect($(w, 'dialog.order-check')).toBeNull();
  });
  it('"Heb ik al" takes the tool out of the cart: you do not pay for what you have', async () => {
    const { w } = await open('klusplan', { cart: ['tool:meetlint', 'tool:vloerzaag:rent'] });
    tool(w, 'Vloerzaag').querySelector('.tool-have').click();
    expect(saved(w)).toEqual(['tool:meetlint']);
    expect(tool(w, 'Vloerzaag').querySelector('.tool-days').hidden).toBe(true);
  });
  it('a full storage still confirms on the page', async () => {
    const { w, went } = await open('winkelmandje', { owned: ESSENTIAL });
    w.Storage.prototype.setItem = () => { throw new Error('full'); };
    $(w, '.cart-order').click();
    await wait(900);
    expect(flat($(w, '.cart-order-status').textContent)).toContain('Dit is een demo');
    expect(went).toEqual([]);
  });
});
