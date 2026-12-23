// 23 Dec: the way to the next product, in the style of Find My and Maps.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const data = JSON.parse(readFileSync(resolve(src, 'data/mockdata.json'), 'utf8'));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
afterEach(() => vi.resetModules());

const at = (aisle, shelf) => ({ aisle, shelf });

describe('the way from one place to the next', () => {
  it('walks through the aisles, never through a shelf', async () => {
    const { walk, entrance, locate } = await load('store-map.js');
    for (const [from, to] of [[null, at('6', 'F2')], [null, at('1', 'A1')], [at('5', 'A1'), at('9', 'B2')], [at('5', 'F1'), at('2', 'F5')], [at('6', 'F2'), at('6', 'F5')]]) {
      const points = walk(from, to);
      expect(points[0]).toEqual(from ? locate(from.aisle, from.shelf) : entrance());
      expect(points.at(-1)).toEqual(locate(to.aisle, to.shelf));
      points.slice(1).forEach((p, i) => {
        const q = points[i];
        expect(p.x === q.x || p.y === q.y).toBe(true); // straight along an aisle or a corridor
        if (p.x !== q.x) expect(p.y < 34 || p.y > 504).toBe(true); // sideways only outside the shelves
      });
    }
  });

  it('takes the corridor that is closest', async () => {
    const { walk } = await load('store-map.js');
    expect(Math.min(...walk(at('5', 'A1'), at('9', 'A2')).map((p) => p.y))).toBeLessThan(34); // round the back
    expect(Math.max(...walk(at('5', 'F4'), at('9', 'F2')).map((p) => p.y))).toBeGreaterThan(504); // along the entrance
  });

  it.each([
    [null, at('6', 'F2'), 'straight', 'Loop rechtdoor naar gang 6.'],
    [null, at('9', 'B2'), 'right', 'Ga na de ingang naar rechts, tot gang 9.'],
    [null, at('2', 'A3'), 'left', 'Ga na de ingang naar links, tot gang 2.'],
    [at('5', 'A1'), at('6', 'B2'), 'right', 'Ga naar de volgende gang: gang 6.'],
    [at('5', 'A1'), at('9', 'B2'), 'right', 'Ga naar gang 9, 4 gangen verder.'],
    [at('6', 'F2'), at('3', 'B2'), 'left', 'Ga naar gang 3, 3 gangen terug.'],
    [at('6', 'F2'), at('6', 'F5'), 'back', 'Blijf in gang 6, loop richting de ingang.'],
    [at('6', 'F5'), at('6', 'B2'), 'straight', 'Blijf in gang 6, loop verder de winkel in.'],
    [at('6', 'F5'), at('6', 'F5'), 'here', 'Je bent er al: het ligt in hetzelfde rek.'],
    [null, at('99', 'F5'), 'here', 'Vraag een medewerker waar dit product ligt.'],
  ])('from %j to %j: %s', async (from, to, turn, text) => {
    const { directions } = await load('store-map.js');
    expect(directions(from, to)).toMatchObject({ turn, text });
  });

  it('estimates the distance in metres', async () => {
    const { directions } = await load('store-map.js');
    const near = directions(null, at('6', 'F2')).metres;
    expect(near).toBeGreaterThan(5);
    expect(directions(null, at('9', 'A1')).metres).toBeGreaterThan(near * 2);
    expect(directions(at('6', 'F5'), at('6', 'F5')).metres).toBe(0);
  });
});

describe('the card with the next product', () => {
  async function route(cart, products = data) {
    const w = new JSDOM(readFileSync(resolve(src, 'in-de-winkel.html'), 'utf8'), { url: 'http://localhost/in-de-winkel.html#route' }).window;
    w.localStorage.setItem('hubo-profile', 'jeroen');
    if (cart) w.localStorage.setItem('hubo-kar:jeroen', JSON.stringify(cart));
    await (await load('in-de-winkel.js')).initInStorePage({ document: w.document, data: products, storage: w.localStorage });
    return w;
  }
  const q = (w, sel) => w.document.querySelector(`main .route-next ${sel}`);

  it('says in one glance where to go: arrow, aisle, shelf and distance', async () => {
    const w = await route();
    expect(q(w, '.way-arrow').dataset.turn).toMatch(/straight|left|right/);
    expect(q(w, '.way-arrow').getAttribute('aria-hidden')).toBe('true');
    expect(flat(q(w, '.route-place').textContent)).toMatch(/^Gang \d+, rek [A-F]\d$/);
    expect(flat(q(w, '.way-text').textContent)).toMatch(/gang/);
    expect(flat(q(w, '.way-distance').textContent)).toMatch(/^± \d+ m$/);
  });

  it('shows the map in the same card, with only the way to this product', async () => {
    const w = await route();
    expect(q(w, 'svg.store-map .map-path')).not.toBeNull();
    expect(w.document.querySelectorAll('.map-path')).toHaveLength(1);
    expect(w.document.querySelectorAll('.map-pin')).toHaveLength(1);
    expect(w.document.querySelectorAll('.map-aisle.is-current')).toHaveLength(1);
  });

  it('starts from the product you had before', async () => {
    const lines = data.products.filter((p) => ['p06', 'p07', 'p08'].includes(p.id));
    const w = await route({ ids: ['p06'], total: 3 });
    expect(flat(q(w, '.way-text').textContent)).toMatch(/^Blijf in gang 5/);
    expect(lines.every((p) => p.aisle === '5')).toBe(true);
  });

  it('starts where you really were last, also when you scan in another order', async () => {
    const products = structuredClone(data); // walking order: p07 (aisle 3), p06 (5), p08 (9)
    for (const [id, aisle, shelf] of [['p07', '3', 'B1'], ['p06', '5', 'A1'], ['p08', '9', 'C1']]) Object.assign(products.products.find((p) => p.id === id), { aisle, shelf });
    const w = await route(undefined, products);
    const button = (text) => [...w.document.querySelectorAll('main button')].find((b) => flat(b.textContent) === text);
    const take = (id) => {
      button('Scan dit product').click();
      w.document.querySelector('.scan-type input').value = products.products.find((p) => p.id === id).barcode;
      w.document.querySelector('.scan-type').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
      button('Ja, in mijn kar').click();
    };
    const you = () => ({ x: Number(q(w, '.map-you').dataset.x), y: Number(q(w, '.map-you').dataset.y) });
    const { locate } = await load('store-map.js');
    take('p06');
    expect(flat(q(w, '.way-text').textContent)).toBe('Ga naar gang 3, 2 gangen terug.');
    expect(you()).toEqual(locate('5', 'A1'));
    take('p07');
    expect(flat(q(w, '.way-text').textContent)).toBe('Ga naar gang 9, 6 gangen verder.');
    expect(you()).toEqual(locate('3', 'B1'));

    const again = await route(JSON.parse(w.localStorage.getItem('hubo-kar:jeroen')), products); // the page loaded again
    expect(flat(q(again, '.way-text').textContent)).toBe('Ga naar gang 9, 6 gangen verder.');
  });

  it('draws no way and no distance to an unknown aisle', async () => {
    const { directions, renderStoreMap } = await load('store-map.js');
    expect(directions(at('6', 'F2'), at('99', 'A1')).metres).toBe(0);
    const map = renderStoreMap(new JSDOM('').window.document, { stops: [at('99', 'A1')], done: 0, current: 0, from: at('6', 'F2') });
    expect(map.querySelector('.map-path')).toBeNull();
  });
});
