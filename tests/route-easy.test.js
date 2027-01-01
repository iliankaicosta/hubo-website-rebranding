// Feedback Ilian, 25 Dec: the route and "Scan een product" for someone who knows neither the products nor the scanner.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { allTools } from '../src/js/tools-list.js';
import { createStoreView } from '../src/js/store-view.js';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
afterEach(() => vi.resetModules());

// Emma paints a wall: five products, all in aisle 3.
async function store({ hash = '#route', profile = 'emma', cart } = {}) {
  const w = new JSDOM(read('in-de-winkel.html'), { url: `http://localhost/in-de-winkel.html${hash}` }).window;
  w.localStorage.setItem('hubo-profile', profile);
  if (cart) w.localStorage.setItem(`hubo-kar:${profile}`, JSON.stringify(cart));
  const reader = vi.fn(() => () => {});
  const { initInStorePage } = await import('../src/js/in-de-winkel.js');
  await initInStorePage({ document: w.document, data, storage: w.localStorage, reader });
  const all = (sel) => [...w.document.querySelectorAll(`main ${sel}`)].filter((node) => !node.closest('[hidden]'));
  const button = (text) => all('button').find((b) => flat(b.textContent) === text);
  return { w, all, button, text: (sel) => flat(all(sel)[0]?.textContent), sees: (id) => reader.mock.lastCall[1].onCode(data.products.find((p) => p.id === id).barcode) };
}

describe('the route says everything in plain words', () => {
  it('puts the list per aisle, with how many things stand there', async () => {
    const s = await store();
    expect(s.all('.route-aisle h3').map((h) => flat(h.textContent))).toEqual(['Gang 3 5 producten']);
    expect(s.all('.route-list li')).toHaveLength(5);
    expect(s.text('.route-list li small')).toBe('Rek C4');
  });

  it('says on which hand it is, and how much more there is in the same aisle', async () => {
    const s = await store();
    expect(s.text('.way-side')).toBe('Het ligt aan je rechterkant.');
    expect(s.text('.way-more')).toBe('Hierna nog 4 producten in deze gang.');
    for (let i = 0; i < 3; i += 1) s.button('Volgend product').click();
    expect(s.text('.way-more')).toBe('Hierna nog 1 product in deze gang.');
    s.button('Volgend product').click();
    expect(s.all('.way-more')).toHaveLength(0);
  });

  it('tells what the product is for', async () => {
    const s = await store();
    expect(s.text('.way-product')).toContain(data.products.find((p) => p.id === 'p03').why);
    for (const item of [...data.products, ...allTools()]) expect(item.why, item.id).toMatch(/^[A-Z].{15,110}\.$/);
  });

  it('explains the three steps until the first product is in the cart', async () => {
    const s = await store();
    expect(s.all('.route-how li').map((li) => flat(li.textContent))).toEqual(['Loop erheen', 'Pak het', 'Scan het']);
    expect((await store({ cart: { ids: ['p03'], total: 5 } })).all('.route-how')).toHaveLength(0);
  });

  it('says what went into the cart, until you go on', async () => {
    const s = await store();
    s.button('Scan dit product').click();
    s.sees('p03');
    expect(s.text('.route-added p')).toBe('Klopt! Verfroller 18 cm met beugel ligt in je mandje. Neem er 3.');
    s.button('Volgend product').click();
    expect(s.all('.route-added')).toHaveLength(0);
  });
});

describe('starting again and other screens', () => {
  it('forgets what you put in the cart last when you begin again', async () => {
    const s = await store({ cart: { ids: ['p01', 'p16', 'p04', 'p05'], total: 5 } });
    s.button('Scan dit product').click();
    s.sees('p03');
    s.button('Begin opnieuw').click();
    expect(s.text('.route-progress')).toBe('0 van 5 in je mandje');
    expect(s.all('.route-added')).toHaveLength(0);
  });

  it('without a list it says how to get one', async () => {
    const s = await store({ profile: 'niemand' });
    expect(s.text('h1')).toBe('Vind je producten');
    expect(s.text('p')).toBe('Je hebt nog geen lijst. Maak een klusplan of kies producten, dan tonen wij je de weg.');
    expect(s.all('a').map((a) => a.getAttribute('href'))).toEqual(['klusplanner.html', 'producten.html']);
  });

  it('reads out what went into the cart', async () => {
    const s = await store();
    s.button('Scan dit product').click();
    s.sees('p03');
    expect(s.all('[data-scan="open"]')[0].getAttribute('aria-describedby')).toBe(s.all('.route-added p')[0].id);
  });
});

describe('the scan page explains itself', () => {
  it('shows what to take, where it is and where the barcode is', async () => {
    const s = await store({ hash: '#scan' });
    expect(s.text('.scan-target')).toContain('Verfroller 18 cm met beugel');
    expect(s.text('.scan-target')).toContain('Gang 3, rek C4');
    const steps = s.all('.scan-steps li').map((li) => flat(li.textContent));
    expect(steps).toHaveLength(2);
    expect(steps[0]).toMatch(/streepjes.*achterkant of onderkant/);
    expect(steps[1]).toMatch(/vanzelf/);
  });

  it('says that every other product of the list may be scanned too', async () => {
    expect((await store({ hash: '#scan' })).text('.scan-panel')).toContain('Heb je iets anders van je lijst vast? Dat mag je ook scannen.');
    const last = await store({ hash: '#scan', cart: { ids: ['p01', 'p16', 'p04', 'p05'], total: 5 } });
    expect(last.text('.scan-panel')).not.toContain('iets anders van je lijst');
  });

  it('tells after a scan what to do with the product in your hand', async () => {
    const s = await store({ hash: '#scan' });
    s.sees('p06');
    expect(s.text('.scan-result')).toContain('Dit staat niet op je plan. Leg het terug.');
    expect(s.text('.scan-result')).toContain('Gang 3, rek C4');
  });
});

describe('the moving 3D store', () => {
  const stops = [{ id: 'p03', aisle: '3', shelf: 'C4' }, { id: 'p04', aisle: '3', shelf: 'C2' }];
  const state = { stops, done: 0, current: 0, from: null };
  const setup = (options = {}) => {
    const { document } = new JSDOM('<main></main>').window;
    const scene = { show: vi.fn(), look: vi.fn() };
    const load = vi.fn(async () => ({ createStoreScene: () => scene }));
    const view = createStoreView(document, { load, hasWebgl: () => true, ...options });
    document.querySelector('main').append(view.node);
    return { document, scene, load, view };
  };

  it('draws the flat map at once and the 3D store as soon as it is there, one time', async () => {
    const { scene, load, view } = setup();
    view.show(state);
    expect(view.node.querySelector('svg.store-map')).not.toBeNull();
    expect(view.node.querySelector('.store-looks').hidden).toBe(true);
    await vi.waitFor(() => expect(scene.show).toHaveBeenCalledWith(state));
    expect(view.node.dataset.view).toBe('3d');
    view.show({ ...state, current: 1, from: stops[0] });
    expect(scene.show).toHaveBeenCalledTimes(2);
    expect(load).toHaveBeenCalledTimes(1);
    expect(view.node.querySelectorAll('svg.store-map')).toHaveLength(1);
  });

  it('does not walk again when the same place is shown again', async () => {
    const { scene, view } = setup();
    view.show(state);
    await vi.waitFor(() => expect(scene.show).toHaveBeenCalled());
    view.show({ ...state });
    expect(scene.show).toHaveBeenCalledTimes(1);
  });

  it('has a button for the way, the shelf and the whole store, and marks the one you see', async () => {
    const { scene, view } = setup();
    view.show(state);
    await vi.waitFor(() => expect(view.node.dataset.view).toBe('3d'));
    const buttons = [...view.node.querySelectorAll('.store-looks button')];
    const pressed = () => buttons.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent);
    expect(buttons.map((b) => b.textContent)).toEqual(['De weg', 'Het rek', 'Hele winkel']);
    expect(pressed()).toEqual(['De weg']);
    buttons[1].click();
    expect(scene.look).toHaveBeenLastCalledWith('shelf');
    expect(pressed()).toEqual(['Het rek']);
    view.show({ ...state, current: 1, from: stops[0] });
    expect(pressed()).toEqual(['De weg']);
  });

  it('keeps the flat map without WebGL and when the 3D store does not load', async () => {
    const without = setup({ hasWebgl: () => false });
    without.view.show(state);
    expect(without.load).not.toHaveBeenCalled();
    const load = vi.fn(async () => { throw new Error('offline'); });
    const broken = setup({ load });
    broken.view.show(state);
    await vi.waitFor(() => expect(load).toHaveBeenCalled());
    await new Promise((done) => setTimeout(done));
    expect(broken.view.node.dataset.view).toBeUndefined();
    expect(broken.view.node.querySelector('.store-looks').hidden).toBe(true);
  });

  it('goes back to the flat map while the 3D picture is lost', async () => {
    let options;
    const { view } = setup({ load: async () => ({ createStoreScene: (given) => { options = given; return { show() {}, look() {} }; } }) });
    view.show(state);
    await vi.waitFor(() => expect(view.node.dataset.view).toBe('3d'));
    options.onLost(true);
    expect(view.node.dataset.view).toBeUndefined();
    expect(view.node.querySelector('.store-looks').hidden).toBe(true);
    options.onLost(false);
    expect(view.node.dataset.view).toBe('3d');
    expect(view.node.querySelector('.store-looks').hidden).toBe(false);
  });

  it('knows which products are already in the cart', async () => {
    const { w } = await store({ cart: { ids: ['p01'], total: 5 } });
    expect(w.document.querySelectorAll('.map-stop.is-done')).toHaveLength(1);
  });

  it('at the end of the route, or with an unknown aisle, there is only the store to see', async () => {
    const { view } = setup();
    view.show({ stops, done: 2, current: -1, from: stops[1] });
    await vi.waitFor(() => expect(view.node.dataset.view).toBe('3d'));
    expect(view.node.querySelector('.store-looks').hidden).toBe(true);
  });

  it('the page knows where three.js is', () => {
    expect(read('in-de-winkel.html')).toContain('"three": "./vendor/three/three.module.js"');
  });
});
