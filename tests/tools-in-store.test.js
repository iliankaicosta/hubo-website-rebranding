// 23 Dec: the tools you chose with your plan are on the walking route and in the scanner too.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const JOBS = ['muur-schilderen', 'laminaat-leggen', 'badkamer-betegelen', 'rek-ophangen'];
const PLAN = { project: 'laminaat-leggen', width: 400, height: 300, answer3: 'Kale betonvloer', answer4: 'Recht, evenwijdig aan de muur', level: 'Beginner' };
afterEach(() => vi.resetModules());

async function store(ids = ['tool:hobbymes', 'tool:vloerzaag:rent'], { hash = '#route', plan = PLAN, profile, kept } = {}) {
  const w = new JSDOM(read('in-de-winkel.html'), { url: `http://localhost/in-de-winkel.html${hash}` }).window;
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  if (plan) w.localStorage.setItem('hubo-plan:gast', JSON.stringify(plan));
  w.localStorage.setItem(`hubo-kar:${profile ?? 'gast'}`, JSON.stringify(kept ?? { ids, total: 0 }));
  await (await load('in-de-winkel.js')).initInStorePage({ document: w.document, data, storage: w.localStorage, reader: () => () => {} });
  const all = (sel) => [...w.document.querySelectorAll(`main ${sel}`)];
  const button = (text) => all('button').find((b) => flat(b.textContent) === text);
  const s = { w, all, button, text: (sel) => flat(all(sel)[0]?.textContent), cart: () => JSON.parse(w.localStorage.getItem(`hubo-kar:${profile ?? 'gast'}`)) };
  s.type = (barcode) => {
    button('Scan dit product').click();
    all('.scan-type input')[0].value = barcode;
    all('.scan-type')[0].dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  };
  return s;
}
const codeOf = async (id) => (await load('tools-list.js')).findTool(id).barcode;

describe('every tool has a place and a barcode', () => {
  it('in an aisle of the map, with a valid barcode that no other product has', async () => {
    const { toolsFor } = await load('tools-list.js');
    const { barcodeFrom } = await load('scan-logic.js');
    const { toolPhotoSrc } = await load('product-photo.js');
    const seen = new Map(data.products.map((p) => [p.barcode, p.id]));
    for (const tool of JOBS.flatMap((job) => ['Beginner', 'Gemiddeld', 'Gevorderd'].flatMap((level) => toolsFor(job, level)))) {
      expect(Number(tool.aisle), tool.id).toBeGreaterThanOrEqual(1);
      expect(Number(tool.aisle), tool.id).toBeLessThanOrEqual(10);
      expect(tool.shelf, tool.id).toMatch(/^[A-F]\d$/);
      expect(barcodeFrom(tool.barcode), tool.id).toBe(tool.barcode);
      // The same thing in two jobs (a spirit level) is one product: same picture, same barcode.
      expect(seen.get(tool.barcode) ?? toolPhotoSrc(tool.id), tool.id).toBe(toolPhotoSrc(tool.id));
      seen.set(tool.barcode, toolPhotoSrc(tool.id));
    }
  });
});

describe('tools on the walking route', () => {
  it('stand in the list with the material, bought and rented', async () => {
    const s = await store();
    const list = s.all('.route-list li').map((li) => flat(li.textContent));
    expect(list).toHaveLength(5);
    expect(list.some((text) => text.startsWith('Hobbymes'))).toBe(true);
    expect(list.some((text) => text.startsWith('Vloerzaag (huur, 1 dag)'))).toBe(true);
    expect(s.text('.route-progress')).toBe('0 van 5 in je kar'); // chosen is not yet taken
    expect(s.all('.route-list img[src="assets/images/tools/hobbymes.jpg"]')).toHaveLength(1);
  });

  it('only what you chose: without tools in the cart the route is the material', async () => {
    expect((await store([])).all('.route-list li')).toHaveLength(3);
  });

  it('shows the plan with the tools to the expert, with the total of the cart', async () => {
    const s = await store(undefined, { hash: '' });
    const { cartContents } = await load('cart-contents.js');
    const { total } = cartContents(s.w.localStorage, data, PLAN);
    expect(s.text('.instore-summary')).toBe(`Laminaat leggen in de living, 5 producten, € ${total.toFixed(2).replace('.', ',')}`);
  });

  it('works with only tools, without a plan', async () => {
    const s = await store(['tool:hamer'], { plan: null });
    expect(s.all('.route-list li')).toHaveLength(1);
    expect(s.text('.route-next h2')).toBe('Hamer');
    expect(s.text('.route-next')).not.toMatch(/voorraad|undefined/);
  });

  it('an example job shows only the tools of that job', async () => {
    const s = await store(['tool:hobbymes', 'tool:hamer'], { plan: null, profile: 'jeroen' });
    expect(s.all('.route-list li')).toHaveLength(4);
  });
});

describe('scanning a tool', () => {
  it('puts it in the cart after your yes, and keeps it in the order', async () => {
    const s = await store();
    s.type(await codeOf('hobbymes'));
    expect(s.text('.scan-result[data-result="ok"]')).toContain('Hobbymes');
    expect(s.all('.scan-result img[src="assets/images/tools/hobbymes.jpg"]')).toHaveLength(1);
    expect(s.cart().picked ?? []).toEqual([]);
    s.button('Ja, in mijn kar').click();
    expect(s.text('.route-progress')).toBe('1 van 5 in je kar');
    expect(s.cart()).toMatchObject({ ids: ['tool:hobbymes', 'tool:vloerzaag:rent'], picked: ['tool:hobbymes'] });
    s.type(await codeOf('hobbymes'));
    expect(s.text('.scan-result h2')).toBe('Al in je kar');
  });

  it('knows a rented tool, and names a tool that is not on your list', async () => {
    const s = await store();
    s.type(await codeOf('vloerzaag'));
    expect(s.text('.scan-result[data-result="ok"]')).toContain('Vloerzaag (huur, 1 dag)');
    s.button('Scan opnieuw').click();
    s.button('Annuleer').click();
    s.type(await codeOf('hamer'));
    expect(s.text('.scan-result[data-result="wrong"]')).toContain('Hamer, € 9,95');
  });

  it('the list is ready only when the tools are in the cart too; starting again keeps them on the list', async () => {
    const s = await store(['tool:hobbymes']);
    for (const p of ['p06', 'p07', 'p08']) {
      s.type(data.products.find((item) => item.id === p).barcode);
      s.button('Ja, in mijn kar').click();
    }
    expect(s.text('.route-next h2')).toBe('Hobbymes');
    s.type(await codeOf('hobbymes'));
    s.button('Ja, in mijn kar').click();
    expect(s.text('.route-done')).toBe('Je lijst is klaar');
    s.button('Begin opnieuw').click();
    expect(s.text('.route-progress')).toBe('0 van 4 in je kar');
    expect(s.cart().ids).toEqual(['tool:hobbymes']);
  });
});

describe('what is taken stays right elsewhere', () => {
  it('a tool you remove from the order is no longer taken; other changes keep what you took', async () => {
    const { loadCart, saveCart } = await load('cart-store.js');
    const { w } = await store([], { kept: { ids: ['tool:hamer', 'tool:spons'], total: 0, picked: ['tool:hamer'] } });
    saveCart(w.localStorage, { ids: ['tool:hamer', 'tool:spons', 'p06'], total: 3 });
    expect(loadCart(w.localStorage).picked).toEqual(['tool:hamer']);
    saveCart(w.localStorage, { ids: ['p06'], total: 3 });
    expect(loadCart(w.localStorage).picked ?? []).toEqual([]);
  });

  it('the count at the cart button is that of the route', async () => {
    const s = await store([], { kept: { ids: ['p06', 'tool:hobbymes', 'tool:vloerzaag:rent'], total: 5, picked: ['tool:hobbymes'] } });
    (await load('store-menu.js')).initStoreMenu(s.w.document, s.w.localStorage, data);
    expect(s.text('.route-progress')).toBe('2 van 5 in je kar');
    expect(flat(s.w.document.querySelector('.store-progress').textContent)).toBe('2 van 5 in je kar');
  });

  it.each([['a guest with only tools', { plan: null }], ['an example job', { plan: null, profile: 'jeroen' }]])('the count at the cart button follows a tool you add later: %s', async (_, options) => {
    const s = await store(['tool:hobbymes', 'tool:meetlint'], options);
    s.type(await codeOf('hobbymes'));
    s.button('Ja, in mijn kar').click();
    const { loadCart, saveCart } = await load('cart-store.js');
    const cart = loadCart(s.w.localStorage);
    saveCart(s.w.localStorage, { ids: [...cart.ids, 'tool:vloerzaag:rent'], total: cart.total });
    (await load('store-menu.js')).initStoreMenu(s.w.document, s.w.localStorage, data);
    const again = await store([], { ...options, kept: loadCart(s.w.localStorage) });
    expect(flat(s.w.document.querySelector('.store-progress').textContent)).toBe(again.text('.route-progress'));
  });

  it('buying a tool you already took to rent asks for a new scan', async () => {
    const { loadCart, saveCart, takenIds } = await load('cart-store.js');
    const { w } = await store([], { kept: { ids: ['tool:vloerzaag'], total: 0, picked: ['tool:vloerzaag'] } });
    saveCart(w.localStorage, { ids: ['tool:vloerzaag:rent'], total: 0 });
    expect(takenIds(loadCart(w.localStorage))).toEqual([]);
  });
});

describe('the same tool more than once', () => {
  it('a tool chosen for two jobs can be scanned for both', async () => {
    const s = await store(['tool:waterpas', 'tool:tegelwaterpas'], { plan: null });
    for (const count of ['1 van 2 in je kar', '2 van 2 in je kar']) {
      s.type(await codeOf('waterpas'));
      s.button('Ja, in mijn kar').click();
      expect(s.text('.route-progress')).toBe(count);
    }
    expect(s.text('.route-done')).toBe('Je lijst is klaar');
  });

  it('a barcode you linked to a rented tool still names it when you buy it', async () => {
    const s = await store(['tool:vloerzaag'], { plan: null });
    s.w.localStorage.setItem('hubo-barcodes', JSON.stringify({ '4006381333931': 'tool:vloerzaag:rent' }));
    s.type('4006381333931');
    expect(s.text('.scan-result[data-result="ok"]')).toContain('Vloerzaag');
  });

  it('a rented tool waits at the rental desk, with its own photo', async () => {
    const s = await store(['tool:vloerzaag:rent'], { plan: null });
    expect(s.text('.route-next')).toContain('Gang 10, rek F4');
    expect(s.text('.route-next')).toContain('Haal dit af bij de verhuur.');
    expect(s.all('.way-product img[src="assets/images/tools/vloerzaag.jpg"]')).toHaveLength(1);
    s.button('Scan dit product').click();
    expect(s.all('.scan-target img[src="assets/images/tools/vloerzaag.jpg"]')).toHaveLength(1);
  });
});
