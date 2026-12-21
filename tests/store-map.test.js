// Ronde 6, story US-05.7: a floor plan of the store on "Jouw route" with the products and "Jij".
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

// Jeroen's first project has three products: p07 (gang 2), p06 (gang 5), p08 (gang 9) in walking order.
const places = { p06: { aisle: '5', shelf: 'A1' }, p07: { aisle: '2', shelf: 'A3' }, p08: { aisle: '9', shelf: 'B2' } };
const mockdata = structuredClone(data);
for (const product of mockdata.products) Object.assign(product, places[product.id]);

async function route(cart) {
  const w = new JSDOM(read('in-de-winkel.html'), { url: 'http://localhost/in-de-winkel.html#route' }).window;
  w.localStorage.setItem('hubo-profile', 'jeroen');
  if (cart) w.localStorage.setItem('hubo-kar:jeroen', JSON.stringify(cart));
  const { initInStorePage } = await load('in-de-winkel.js');
  await initInStorePage({ document: w.document, data: mockdata, storage: w.localStorage });
  return w;
}
const q = (w, sel) => w.document.querySelector(`main .instore ${sel}`);
const all = (w, sel) => [...w.document.querySelectorAll(`main .instore ${sel}`)];
const xy = (node) => ({ x: Number(node.dataset.x), y: Number(node.dataset.y) });

afterEach(() => vi.resetModules());

describe('src/js/store-map.js: from aisle and shelf to a place on the plan', () => {
  it('gives the same fixed place for the same aisle and shelf', async () => {
    const { locate } = await load('store-map.js');
    const a = locate('5', 'A3');
    expect(a).toEqual(locate('5', 'A3'));
    expect(Number.isFinite(a.x) && Number.isFinite(a.y)).toBe(true);
  });

  it('puts higher aisles further to the right, on the same height for the same shelf', async () => {
    const { locate } = await load('store-map.js');
    expect(locate('2', 'A1').x).toBeLessThan(locate('5', 'A1').x);
    expect(locate('5', 'A1').x).toBeLessThan(locate('9', 'A1').x);
    expect(locate('2', 'A3').y).toBe(locate('9', 'A3').y);
  });

  it('puts shelves A1, A3, A5 from top to bottom within one aisle', async () => {
    const { locate } = await load('store-map.js');
    expect(locate('5', 'A1').y).toBeLessThan(locate('5', 'A3').y);
    expect(locate('5', 'A3').y).toBeLessThan(locate('5', 'A5').y);
    expect(locate('5', 'A1').x).toBe(locate('5', 'A5').x);
  });

  it('falls back to the entrance for an unknown aisle', async () => {
    const { locate, entrance } = await load('store-map.js');
    expect(locate('99', 'A1')).toEqual(entrance());
    expect(locate(undefined, undefined)).toEqual(entrance());
  });
});

describe('the store map on Jouw route', () => {
  it('TC-05.7.a: shows an SVG map above the route list with aisles and the numbered products on their place', async () => {
    const { locate } = await load('store-map.js');
    const w = await route();
    const map = q(w, 'svg.store-map');
    expect(map).not.toBeNull();
    expect(q(w, 'svg.store-map ~ .route-list') ?? map.compareDocumentPosition(q(w, '.route-list')) & w.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(all(w, '.map-aisle').length).toBeGreaterThanOrEqual(3);
    const stops = all(w, '.map-stop');
    expect(stops).toHaveLength(3);
    expect(stops.map((s) => s.dataset.index)).toEqual(['1', '2', '3']);
    expect(stops.map((s) => flat(s.textContent))).toEqual(['1', '2', '3']);
    expect(xy(stops[0])).toEqual(locate('2', 'A3'));
    expect(xy(stops[1])).toEqual(locate('5', 'A1'));
    expect(xy(stops[2])).toEqual(locate('9', 'B2'));
  });

  it('TC-05.7.a: draws a line between the products in route order', async () => {
    const w = await route();
    expect(all(w, '.map-path').length).toBeGreaterThanOrEqual(1);
  });

  it('TC-05.7.b: with nothing confirmed, "Jij" stands at the entrance and product 1 is the current one', async () => {
    const { entrance } = await load('store-map.js');
    const w = await route();
    expect(all(w, '.map-you')).toHaveLength(1);
    expect(xy(q(w, '.map-you'))).toEqual(entrance());
    expect(xy(q(w, '.map-entrance'))).toEqual(entrance());
    expect(flat(q(w, '.map-you').textContent + (q(w, '.map-you').getAttribute('aria-label') ?? ''))).toContain('Jij');
    const current = all(w, '.map-stop[aria-current="step"]');
    expect(current).toHaveLength(1);
    expect(current[0].dataset.index).toBe('1');
  });

  it('TC-05.7.b: after one product is confirmed, "Jij" stands at product 1 and product 2 is current', async () => {
    const w = await route({ ids: ['p07'], total: 10 });
    expect(xy(q(w, '.map-you'))).toEqual(xy(q(w, '.map-stop[data-index="1"]')));
    expect(q(w, '.map-stop[aria-current="step"]').dataset.index).toBe('2');
  });

  it('TC-05.7.b: the map refreshes after "Volgend product"', async () => {
    const w = await route();
    [...w.document.querySelectorAll('main button')].find((b) => flat(b.textContent) === 'Volgend product').click();
    expect(q(w, '.map-stop[aria-current="step"]').dataset.index).toBe('2');
  });

  it('TC-05.7.c: has a text alternative that names the current product place', async () => {
    const w = await route();
    const map = q(w, 'svg.store-map');
    expect(map.getAttribute('role')).toBe('img');
    expect(flat(map.querySelector('title')?.textContent)).toContain('Plattegrond: ga naar gang 2, rek A3');
    expect(map.getAttribute('aria-label') ?? '').toContain('Plattegrond: ga naar gang 2, rek A3');
  });

  it('TC-05.7.c: says the map is finished when all products are in the cart', async () => {
    const w = await route({ ids: ['p06', 'p07', 'p08'], total: 30 });
    const text = flat(q(w, 'svg.store-map').querySelector('title')?.textContent);
    expect(text).toMatch(/^Plattegrond:/);
    expect(text).not.toContain('ga naar gang');
    expect(all(w, '.map-stop[aria-current="step"]')).toHaveLength(0);
  });

  it('TC-05.7.c: says near the map that it does not follow your real place', async () => {
    const w = await route();
    const notice = [...w.document.querySelectorAll('main .instore p, main .instore small')].find((n) => /niet waar je echt staat/i.test(n.textContent) && !n.closest('[hidden]'));
    expect(notice).toBeDefined();
    expect(notice.closest('svg')).toBeNull();
  });
});
