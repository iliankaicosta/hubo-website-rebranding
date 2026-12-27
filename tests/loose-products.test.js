// Round 3, B6 (22 Dec): a product card opens a small detail view and puts the product in the cart, also without a plan.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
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
const plan = { project: 'muur-schilderen', width: 400, height: 300, answer3: '', answer4: '', level: 'Beginner' };
const TILE = data.products.find((p) => p.id === 'p11');
const ROLLER = data.products.find((p) => p.id === 'p03');
const euro = (n) => `€ ${n.toFixed(2).replace('.', ',')}`;

const windowFor = (page, { withPlan, loose, profile } = {}) => {
  const w = new JSDOM(read(`${page}.html`), { url: `http://localhost/${page}.html` }).window;
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  const who = profile ?? 'gast';
  if (withPlan) w.localStorage.setItem(`hubo-plan:${who}`, JSON.stringify(plan));
  if (loose) w.localStorage.setItem(`hubo-los:${who}`, JSON.stringify(loose));
  return w;
};
const products = async (options) => {
  const w = windowFor('producten', options);
  await (await load('producten-page.js')).initProductenPage({ document: w.document, data, storage: w.localStorage });
  return w;
};
const cart = async (options) => {
  const w = windowFor('winkelmandje', options);
  await (await load('winkelmandje.js')).initCartPage({ document: w.document, data, storage: w.localStorage, stores, navigate: () => {} });
  return w;
};
const card = (w, id) => $(w, `.product-card[data-product="${id}"]`);
const add = (w, id) => card(w, id).querySelector('button.product-add');
const looseLine = (w) => $(w, '.cart-group-loose .cart-line');

describe('keeping loose products', () => {
  it('counts per product and per profile, and forgets a product at zero', async () => {
    const { looseAmount, setLoose, looseLines } = await load('loose-products.js');
    const { localStorage: s } = windowFor('producten');
    setLoose(s, 'p11', 3);
    expect(looseAmount(s, 'p11')).toBe(3);
    expect(looseLines(s, data)).toEqual([expect.objectContaining({ id: 'p11', name: TILE.name, quantity: 3, lineTotal: 3 * TILE.price })]);
    s.setItem('hubo-profile', 'emma');
    expect(looseAmount(s, 'p11')).toBe(0);
    s.removeItem('hubo-profile');
    setLoose(s, 'p11', 0);
    expect(looseLines(s, data)).toEqual([]);
  });
  it.each(['nonsense', '[1]', 'null', '{"p11":-2}', '{"p11":1.5}', '{"weg":2}', '{"p11":"3"}'])('survives broken storage: %s', async (raw) => {
    const { looseLines } = await load('loose-products.js');
    const { localStorage: s } = windowFor('producten');
    s.setItem('hubo-los:gast', raw);
    expect(looseLines(s, data)).toEqual([]);
  });
});

describe('the product card', () => {
  it('"Op mijn lijst" adds one, says so on the card and tells the rest of the page', async () => {
    const w = await products();
    let told = 0;
    w.document.addEventListener('hubo-cart-changed', () => { told += 1; });
    expect(flat(add(w, 'p11').textContent)).toBe('Op mijn lijst');
    expect(add(w, 'p11').getAttribute('aria-label')).toBe(`Op mijn lijst: ${TILE.name}`);
    expect(card(w, 'p11').querySelector('.product-in-cart').hidden).toBe(true);
    add(w, 'p11').click();
    add(w, 'p11').click();
    expect(told).toBe(2);
    expect(JSON.parse(w.localStorage.getItem('hubo-los:gast'))).toEqual({ p11: 2 });
    const note = card(w, 'p11').querySelector('.product-in-cart');
    expect(flat(note.textContent)).toBe('2 op je lijst. Bekijk lijst');
    expect(note.querySelector('a').getAttribute('href')).toBe('winkelmandje.html');
    expect(flat($(w, '.product-announce').textContent)).toBe(`${TILE.name}: 2 op je lijst`);
  });
  it('shows what was already in the cart, and follows a profile switch', async () => {
    const w = await products({ loose: { p11: 4 } });
    expect(flat(card(w, 'p11').querySelector('.product-in-cart').textContent)).toMatch(/^4 op je lijst/);
    w.localStorage.setItem('hubo-profile', 'emma');
    $(w, 'header button[data-profile="emma"]').click();
    expect(card(w, 'p11').querySelector('.product-in-cart').hidden).toBe(true);
  });
  it('has no button for a product that is sold out', async () => {
    const w = windowFor('producten');
    const changed = structuredClone(data);
    changed.products[0].stock = 0;
    await (await load('producten-page.js')).initProductenPage({ document: w.document, data: changed, storage: w.localStorage });
    expect(add(w, 'p01').disabled).toBe(true);
  });
});

describe('the detail view', () => {
  it('opens from the name with the photo, price, place and the jobs that need it', async () => {
    const w = await products();
    const opener = card(w, 'p03').querySelector('h2 button.product-open');
    expect(flat(opener.textContent)).toBe(ROLLER.name);
    opener.click();
    const view = $(w, 'dialog.product-detail');
    expect(flat(w.document.getElementById(view.getAttribute('aria-labelledby')).textContent)).toBe(ROLLER.name);
    const text = flat(view.textContent);
    for (const part of [euro(ROLLER.price), `Gang ${ROLLER.aisle}, rek ${ROLLER.shelf}`, 'op voorraad', 'Voor deze klussen']) expect(text).toContain(part);
    expect([...view.querySelectorAll('.product-jobs a')].map((a) => a.getAttribute('href'))).toEqual(['klusplanner.html?project=muur-schilderen']);
    view.querySelector('button.product-add').click();
    expect(flat(view.querySelector('.product-in-cart').textContent)).toMatch(/^1 op je lijst/);
    expect(flat(card(w, 'p03').querySelector('.product-in-cart').textContent)).toMatch(/^1 op je lijst/);
    view.querySelector('button.dialog-close').click();
    expect($(w, 'dialog.product-detail')).toBeNull();
    expect(w.document.activeElement).toBe(opener);
  });
});

describe('loose products in the cart', () => {
  it('stand in their own group, also without a plan, with their own amount', async () => {
    const w = await cart({ loose: { p11: 2 } });
    expect(flat($(w, '.cart-group-loose h3').textContent)).toBe('Losse producten');
    expect(looseLine(w).querySelector('input.amount-input').value).toBe('2');
    looseLine(w).querySelector('.amount-plus').click();
    expect(flat(looseLine(w).querySelector('.cart-price').textContent)).toBe(euro(3 * TILE.price));
    expect(flat($(w, '.cart-total strong').textContent)).toBe(euro(3 * TILE.price));
    expect(flat($(w, '.cart-back').textContent)).toBe('Verder kijken');
    expect($(w, '.cart-back').getAttribute('href')).toBe('producten.html');
    looseLine(w).querySelector('.cart-remove').click();
    expect(flat($(w, 'main').textContent)).toContain('Je winkelmandje is leeg');
  });
  it('come on top of the plan, and into the order', async () => {
    const without = await cart({ withPlan: true });
    const w = await cart({ withPlan: true, loose: { p11: 1 } });
    const number = (win) => Number(flat($(win, '.cart-total strong').textContent).replace(/[^\d,]/g, '').replace(',', '.'));
    expect(number(w)).toBeCloseTo(number(without) + TILE.price, 2);
    expect(flat($(w, '.cart-sums').textContent)).toContain('Losse producten');
    const { orderFrom } = await load('order.js');
    const { cartContents } = await load('cart-contents.js');
    const order = orderFrom({ ...cartContents(w.localStorage, data, plan), store: null, plan });
    expect(order.lines.at(-1)).toMatchObject({ id: 'p11', name: TILE.name, quantity: 1, lineTotal: TILE.price });
    expect(order.lines.at(-1).tool).toBeUndefined();
  });
  it('do not make the job itself more expensive', async () => {
    const { costOf } = await load('project-state.js');
    const item = { projectId: plan.project, status: 'lopend', plan, own: true };
    const cost = (options) => costOf(item, data, windowFor('mijn-projecten', options).localStorage);
    expect(cost({ withPlan: true, loose: { p11: 5 } })).toBe(cost({ withPlan: true }));
  });
  it('are in the list of the header', async () => {
    const w = windowFor('index', { loose: { p11: 2 } });
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data, stores);
    $(w, '.store-toggle').click();
    expect(flat($(w, '.store-list-box').textContent)).toContain(`${TILE.name}2×${euro(2 * TILE.price)}`);
  });
});

describe('loose products on the plan page and the walking route', () => {
  it('the walking route takes them along, next to what the plan needs', async () => {
    const { planToOrder } = await load('cart-contents.js');
    const { localStorage: s } = windowFor('winkelmandje', { withPlan: true, loose: { p11: 2, p03: 1 } });
    const before = planToOrder(windowFor('winkelmandje', { withPlan: true }).localStorage, data, plan);
    const { lines, total } = planToOrder(s, data, plan);
    expect(lines.find((l) => l.id === 'p11')).toMatchObject({ quantity: 2, aisle: TILE.aisle, shelf: TILE.shelf });
    expect(lines.filter((l) => l.id === 'p03')).toHaveLength(1);
    expect(lines.find((l) => l.id === 'p03').quantity).toBe(before.lines.find((l) => l.id === 'p03').quantity + 1);
    expect(total).toBeCloseTo(before.total + 2 * TILE.price + ROLLER.price, 2);
  });
  it('without a plan the route is only the loose products', async () => {
    const w = windowFor('in-de-winkel', { loose: { p11: 2 } });
    await (await load('in-de-winkel.js')).initInStorePage({ document: w.document, data, storage: w.localStorage });
    expect(flat($(w, 'h1').textContent)).toBe('Vind je producten');
    expect($$(w, '.route-list li')).toHaveLength(1);
    expect(flat($(w, '.route-next').textContent)).toContain('2× meenemen');
  });
  // Review of round 3: the route shows the same list as the cart.
  const inStore = async (options, hash = '') => {
    const w = windowFor('in-de-winkel', options);
    if (hash) w.location.hash = hash;
    await (await load('in-de-winkel.js')).initInStorePage({ document: w.document, data, storage: w.localStorage });
    return w;
  };
  it('a profile without an own plan walks only for the loose products, not for the example job', async () => {
    const w = await inStore({ profile: 'emma', loose: { p11: 2 } });
    expect($$(w, '.route-list li')).toHaveLength(1);
    expect(flat($(w, '#inhoud').textContent)).not.toContain('6 producten');
    const example = await inStore({ profile: 'emma' });
    expect(flat($(example, '#inhoud').textContent)).toContain('Een muur schilderen');
  });
  it('without a plan the scanner speaks of your list', async () => {
    const scan = async (options) => {
      const w = await inStore(options, '#scan');
      $(w, '[data-scan="open"]')?.click();
      $(w, '[data-scan="wrong"]').click();
      $(w, '[data-scan="example"]').click();
      return flat($(w, '.scan-result').textContent);
    };
    expect(await scan({ loose: { p11: 1 } })).toContain('niet op je lijst');
    expect(await scan({ withPlan: true })).toContain('niet op je plan');
  });
  it('taking a loose product out also takes it out of "in je mandje", unless the plan needs it', async () => {
    const { loadCart, saveCart } = await load('cart-store.js');
    const { removeLoose } = await load('cart-contents.js');
    const { localStorage: s } = windowFor('winkelmandje', { withPlan: true, loose: { p11: 1, p03: 1 } });
    saveCart(s, { ids: ['p11', 'p03'], total: 6 });
    removeLoose(s, data, 'p11');
    removeLoose(s, data, 'p03');
    expect(loadCart(s)).toEqual({ ids: ['p03'], total: 5 });
  });
  it('the count "in je mandje" follows when a product you did not scan yet is taken out', async () => {
    const { loadCart, saveCart } = await load('cart-store.js');
    const w = await cart({ loose: { p03: 1, p11: 1 } });
    saveCart(w.localStorage, { ids: ['p03'], total: 2 });
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data, stores);
    expect($(w, '.store-progress').textContent).toBe('1 van 2 in je mandje');
    const line = $$(w, '.cart-group-loose .cart-line').find((l) => flat(l.textContent).includes(TILE.name));
    line.querySelector('.cart-remove').click();
    expect(loadCart(w.localStorage)).toEqual({ ids: ['p03'], total: 1 });
    expect($(w, '.store-progress').textContent).toBe('1 van 1 in je mandje');
  });
  it('the count "in je mandje" follows when you add a product after scanning', async () => {
    const { saveCart } = await load('cart-store.js');
    const w = await products({ loose: { p03: 1 } });
    saveCart(w.localStorage, { ids: ['p03'], total: 1 });
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data, stores);
    expect($(w, '.store-progress').textContent).toBe('1 van 1 in je mandje');
    add(w, 'p11').click();
    expect($(w, '.store-progress').textContent).toBe('1 van 2 in je mandje');
  });
  it('the count never includes a scanned product that is not on your list', async () => {
    const { saveCart } = await load('cart-store.js');
    const w = windowFor('producten', { profile: 'emma', loose: { p11: 1 } });
    saveCart(w.localStorage, { ids: ['p01', 'p02', 'p11'], total: 5 });
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data, stores);
    expect($(w, '.store-progress').textContent).toBe('1 van 1 in je mandje');
    expect($(w, '.store-count').textContent).toBe('1/1');
  });
  it('taking the last loose product out keeps the count of the example job', async () => {
    const { saveCart } = await load('cart-store.js');
    const w = await cart({ profile: 'emma', loose: { p11: 1 } });
    saveCart(w.localStorage, { ids: ['p01'], total: 5 });
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data, stores);
    looseLine(w).querySelector('.cart-remove').click();
    expect($(w, '.store-progress').textContent).toBe('1 van 5 in je mandje');
  });
  it('an own plan with every material taken out shows no count', async () => {
    const { saveCart } = await load('cart-store.js');
    const { planMaterials } = await load('cart-contents.js');
    const { setMaterialAmount } = await load('cart-amounts.js');
    const w = windowFor('producten', { withPlan: true });
    saveCart(w.localStorage, { ids: ['p01'], total: 5 });
    for (const line of planMaterials(w.localStorage, data, plan)) setMaterialAmount(w.localStorage, plan.project, line.id, 0, line.need);
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data, stores);
    expect($(w, '.store-progress').hidden).toBe(true);
  });
  it('both cart screens use that removal', async () => {
    const w = await cart({ loose: { p11: 1 } });
    const { loadCart, saveCart } = await load('cart-store.js');
    saveCart(w.localStorage, { ids: ['p11'], total: 1 });
    looseLine(w).querySelector('.cart-remove').click();
    expect(loadCart(w.localStorage).ids).toEqual([]);
    const p = windowFor('klusplan', { withPlan: true, loose: { p11: 1 } });
    saveCart(p.localStorage, { ids: ['p11'], total: 6 });
    await (await load('klusplan.js')).initKlusplan({ document: p.document, data, storage: p.localStorage, stores, search: '' });
    $(p, '.plan-tray [data-cart-id="p11"] .plan-tool-remove').click();
    expect(loadCart(p.localStorage)).toEqual({ ids: [], total: 5 });
  });
  it('the cart panel does not say your list is empty while it shows one', async () => {
    const w = windowFor('producten', { loose: { p11: 1 } });
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data, stores);
    $(w, '.store-toggle').click();
    const text = flat($(w, '.store-list-box').textContent);
    expect(text).toContain('Op je lijst (1)');
    expect(text).not.toContain('nog geen lijst');
    expect(text).toContain('Je hebt nog geen klusplan');
  });
  it('your own plan counts them in the total and the order, an example plan does not', async () => {
    const open = async (options, search = '') => {
      const w = windowFor('klusplan', options);
      await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage, stores, search });
      return w;
    };
    const total = (w) => Number(flat($(w, '.plan-total td').textContent).replace(/[^\d,]/g, '').replace(',', '.'));
    const w = await open({ withPlan: true, loose: { p11: 1 } });
    expect(total(w)).toBeCloseTo(total(await open({ withPlan: true })) + TILE.price, 2);
    expect(flat($(w, '.plan-materials').textContent)).toContain('Losse producten');
    expect(flat($(w, '.plan-tray').textContent)).toContain(TILE.name);
  });
});

describe('C8: one scale for the photos', () => {
  const size = (file) => {
    const b = readFileSync(file);
    for (let i = 2; i < b.length;) {
      const marker = b[i + 1];
      if (marker >= 0xc0 && marker <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
    return null;
  };
  it.each([['products', [600, 450]], ['tools', [800, 600]]])('every photo in %s has the same 4:3 size', (folder, wanted) => {
    const dir = resolve(root, 'src/assets/images', folder);
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.jpg'))) expect(size(resolve(dir, file)), file).toEqual(wanted);
  });
});
