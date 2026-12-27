// Ronde 6, story 1 (US-05.4): check the product in my hands with a simulated scan on the route screen.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));

const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const visible = (w, sel) => [...w.document.querySelectorAll(sel)].filter((el) => !el.closest('[hidden]'));
const one = (w, sel) => visible(w, `main ${sel}`)[0];
const text = (w, sel) => flat(one(w, sel)?.textContent);
const click = (w, action) => {
  const node = one(w, `[data-scan="${action}"]`);
  expect(node, `[data-scan="${action}"] is visible`).toBeDefined();
  node.click();
};
const example = (w, kind) => { click(w, kind); click(w, 'example'); }; // the switch, then the one button
const scan = (w, kind) => { click(w, 'open'); example(w, kind); };

function go(w, hash) {
  w.history.replaceState(null, '', `${w.location.pathname}${hash}`);
  w.dispatchEvent(new w.Event('hashchange'));
}

// Jeroen's laminate job in a fixed walking order: p07 first, then p06, then p08.
function mockdata(changes = {}) {
  const copy = structuredClone(data);
  const aisles = { p06: '5', p07: '2', p08: '9' };
  for (const p of copy.products) Object.assign(p, aisles[p.id] && { aisle: aisles[p.id] }, changes[p.id]);
  return copy;
}
const product = (id) => data.products.find((p) => p.id === id);
const P = product('p07');

async function route(products = mockdata()) {
  const w = new JSDOM(read('in-de-winkel.html'), { url: 'http://localhost/in-de-winkel.html#route' }).window;
  w.localStorage.setItem('hubo-profile', 'jeroen');
  (await load('profile-menu.js')).initProfileMenu(w.document, w.localStorage, products);
  const { initInStorePage } = await load('in-de-winkel.js');
  await initInStorePage({ document: w.document, data: products, storage: w.localStorage });
  return w;
}

afterEach(() => {
  vi.resetModules();
});

describe('US-05.4: opening the scanner', () => {
  it('offers "Scan dit product" under the next product, next to "Volgend product"', async () => {
    const w = await route();
    expect(text(w, '[data-scan="open"]')).toBe('Scan dit product');
    expect(visible(w, 'main button').map((b) => flat(b.textContent))).toContain('Volgend product');
  });

  it('replaces the product card and its buttons with a viewfinder and one example scan with a switch', async () => {
    const w = await route();
    click(w, 'open');
    expect(one(w, '.scan-panel .scan-viewfinder')).toBeDefined();
    expect(text(w, '[data-scan="example"]')).toBe('Voorbeeldscan');
    expect(['right', 'wrong'].map((kind) => flat(one(w, `[data-scan="${kind}"]`).closest('label').textContent))).toEqual(['Juist', 'Fout']);
    expect(one(w, '[data-scan="right"]').checked).toBe(true);
    expect(one(w, '.route-next')).toBeUndefined();
    expect(one(w, '[data-scan="open"]')).toBeUndefined();
    expect(visible(w, 'main button').map((b) => flat(b.textContent))).not.toContain('Volgend product');
  });

  it('"Annuleer" brings back the product card without checking anything off', async () => {
    const w = await route();
    click(w, 'open');
    expect(text(w, '[data-scan="cancel"]')).toBe('Annuleer');
    click(w, 'cancel');
    expect(one(w, '.scan-panel')).toBeUndefined();
    expect(text(w, '.route-next')).toContain(P.name);
    expect(visible(w, 'main .route-list li.is-done')).toHaveLength(0);
  });
});

// 25 Dec (Ilian): a right scan goes straight into the cart, without a question.
describe('US-05.4: scanning the right product', () => {
  it('puts it in the cart at once, says so with its photo, and shows the next one', async () => {
    const w = await route();
    scan(w, 'right');
    expect(one(w, '.scan-panel')).toBeUndefined();
    expect(text(w, '.route-added')).toContain(`Klopt! ${P.name} ligt in je mandje.`);
    expect(one(w, '.route-added img[src="assets/images/products/p07.jpg"]')).toBeDefined();
    const done = visible(w, 'main .route-list li.is-done');
    expect(done).toHaveLength(1);
    expect(done[0].textContent).toContain(P.name);
    expect(text(w, '.route-next')).toContain(product('p06').name);
    expect(JSON.parse(w.localStorage.getItem('hubo-kar:jeroen')).ids).toEqual(['p07']);
  });

  it('TC-05.4.a: compares on barcode, so a product without a valid barcode is never a match', async () => {
    const w = await route(mockdata({ p07: { barcode: '123' } }));
    scan(w, 'right');
    expect(text(w, '.scan-result')).toContain('niet herkend');
    expect(w.localStorage.getItem('hubo-kar:jeroen')).toBeNull();
  });

  it('"Haal er weer uit" takes it out again and goes back to it', async () => {
    const w = await route();
    scan(w, 'right');
    expect(text(w, '[data-scan="undo"]')).toBe('Haal er weer uit');
    click(w, 'undo');
    expect(JSON.parse(w.localStorage.getItem('hubo-kar:jeroen')).ids).toEqual([]);
    expect(text(w, '.route-next')).toContain(P.name);
    expect(one(w, '.route-added')).toBeUndefined();
    expect(text(w, '.route-progress')).toBe('0 van 3 in je mandje');
    expect(one(w, '.route-place').textContent).toContain('Gang 2');
  });

  it('says it on the last screen too, where you can still take it out', async () => {
    const w = await route();
    for (let i = 0; i < 3; i += 1) scan(w, 'right');
    expect(text(w, '.route-done')).toBe('Je lijst is klaar');
    expect(text(w, '.route-added')).toContain(product('p08').name);
    click(w, 'undo');
    expect(text(w, '.route-next')).toContain(product('p08').name);
  });
});

describe('US-05.4: scanning the wrong product', () => {
  it('TC-05.4.b: says "Klopt niet", names the scanned product and the right one with aisle and shelf', async () => {
    const w = await route();
    scan(w, 'wrong');
    const result = text(w, '.scan-result[data-result="wrong"]');
    expect(result).toContain('Klopt niet');
    expect(data.products.some((p) => p.id !== 'p07' && result.includes(p.name))).toBe(true);
    for (const part of [P.name, 'Gang 2', `rek ${P.shelf}`]) expect(result).toContain(part);
  });

  it('offers to scan again but not to put it in the cart', async () => {
    const w = await route();
    scan(w, 'wrong');
    expect(one(w, '[data-scan="again"]')).toBeDefined();
    expect(one(w, '[data-scan="confirm"]')).toBeUndefined();
    expect(visible(w, 'main .route-list li.is-done')).toHaveLength(0);
  });
});

describe('US-05.4: help and state', () => {
  it.each([
    ['in the viewfinder', null],
    ['after a wrong scan', 'wrong'],
  ])('shows "Twijfel? Vraag de expert" %s', async (_, kind) => {
    const w = await route();
    click(w, 'open');
    if (kind) example(w, kind);
    const link = visible(w, 'main .scan-panel a').find((a) => flat(a.textContent) === 'Twijfel? Vraag de expert');
    expect(link?.getAttribute('href')).toBe('winkel.html?klus=laminaat-leggen');
  });

  it('announces the result of a wrong scan (live region or focus)', async () => {
    const w = await route();
    scan(w, 'wrong');
    const result = one(w, '.scan-result');
    expect(result).not.toBeUndefined();
    const live = result.closest('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"]')
      || result.querySelector('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"]');
    expect(Boolean(live) || result.contains(w.document.activeElement)).toBe(true);
  });

  it('switching profile closes the scanner', async () => {
    const w = await route();
    click(w, 'open');
    w.document.querySelector('header button[data-profile="karim"]').click();
    expect(one(w, '.scan-panel')).toBeUndefined();
    expect(one(w, '[data-scan="open"]')).toBeDefined();
  });

  it('leaving the route and coming back closes the scanner', async () => {
    const w = await route();
    scan(w, 'wrong');
    go(w, '');
    go(w, '#route');
    expect(one(w, '.scan-panel')).toBeUndefined();
    expect(one(w, '[data-scan="open"]')).toBeDefined();
  });
});
