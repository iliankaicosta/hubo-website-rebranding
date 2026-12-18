// Ronde 6, story 2 (US-05.5): "in je kar" progress, list-ready screen with a draft checkout, and a counter on the header cart button.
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
const click = (w, sel) => {
  const node = one(w, sel);
  expect(node, `${sel} is visible`).toBeDefined();
  node.click();
};
const skip = (w) => {
  const button = visible(w, 'main button').find((b) => flat(b.textContent) === 'Volgend product');
  expect(button, '"Volgend product" is visible').toBeDefined();
  button.click();
};
const confirmRight = (w) => {
  click(w, '[data-scan="open"]');
  click(w, '[data-scan="right"]');
  click(w, '[data-scan="confirm"]');
};

// A storage that outlives a page, so a "reload" is a new DOM on the same storage.
function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

// Jeroen's laminate job in a fixed walking order: p07 first, then p06, then p08 (3 products).
function mockdata() {
  const copy = structuredClone(data);
  const aisles = { p06: '5', p07: '2', p08: '9' };
  for (const p of copy.products) if (aisles[p.id]) p.aisle = aisles[p.id];
  return copy;
}
const product = (id) => data.products.find((p) => p.id === id);

async function route({ storage = memoryStorage(), profile = 'jeroen', cart } = {}) {
  const products = mockdata();
  if (profile) storage.setItem('hubo-profile', profile);
  if (cart) (await load('cart-store.js')).saveCart(storage, cart);
  const w = new JSDOM(read('in-de-winkel.html'), { url: 'http://localhost/in-de-winkel.html#route' }).window;
  (await load('profile-menu.js')).initProfileMenu(w.document, storage, products);
  const { initInStorePage } = await load('in-de-winkel.js');
  await initInStorePage({ document: w.document, data: products, storage });
  w.storage = storage;
  return w;
}

afterEach(() => {
  vi.resetModules();
});

describe('US-05.5: the cart store', () => {
  it('is empty when nothing was saved', async () => {
    const { loadCart } = await load('cart-store.js');
    expect(loadCart(memoryStorage())).toEqual({ ids: [], total: 0 });
  });

  it('gives back what was saved', async () => {
    const { loadCart, saveCart } = await load('cart-store.js');
    const storage = memoryStorage();
    expect(saveCart(storage, { ids: ['p07', 'p06'], total: 3 })).toBe(true);
    expect(loadCart(storage)).toEqual({ ids: ['p07', 'p06'], total: 3 });
  });

  it('keeps the cart per profile, with a guest slot', async () => {
    const { loadCart, saveCart } = await load('cart-store.js');
    const storage = memoryStorage();
    storage.setItem('hubo-profile', 'emma');
    saveCart(storage, { ids: ['p01'], total: 5 });
    storage.setItem('hubo-profile', 'jeroen');
    expect(loadCart(storage)).toEqual({ ids: [], total: 0 });
    saveCart(storage, { ids: ['p07'], total: 3 });
    storage.setItem('hubo-profile', 'emma');
    expect(loadCart(storage).ids).toEqual(['p01']);
    storage.removeItem('hubo-profile');
    expect(loadCart(storage)).toEqual({ ids: [], total: 0 });
    saveCart(storage, { ids: ['p09'], total: 2 });
    expect(storage.getItem('hubo-kar:gast')).not.toBeNull();
  });

  it('stores the cart under "hubo-kar:<profile>"', async () => {
    const { saveCart } = await load('cart-store.js');
    const storage = memoryStorage();
    storage.setItem('hubo-profile', 'karim');
    saveCart(storage, { ids: ['p11'], total: 4 });
    expect(storage.getItem('hubo-kar:karim')).not.toBeNull();
  });

  it.each([
    ['broken JSON', '{nope'],
    ['a string', '"p07"'],
    ['ids that are not a list', '{"ids":"p07","total":3}'],
    ['ids that are not text', '{"ids":[1,null],"total":3}'],
  ])('falls back to an empty cart on %s', async (_, raw) => {
    const { loadCart } = await load('cart-store.js');
    const storage = memoryStorage();
    storage.setItem('hubo-profile', 'jeroen');
    storage.setItem('hubo-kar:jeroen', raw);
    expect(loadCart(storage)).toEqual({ ids: [], total: 0 });
  });

  it('never lists a product twice', async () => {
    const { loadCart } = await load('cart-store.js');
    const storage = memoryStorage();
    storage.setItem('hubo-kar:gast', '{"ids":["p07","p07","p06"],"total":3}');
    expect(loadCart(storage).ids).toEqual(['p07', 'p06']);
  });

  it('reports false when the storage refuses to save', async () => {
    const { saveCart } = await load('cart-store.js');
    const blocked = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    expect(saveCart(blocked, { ids: ['p07'], total: 3 })).toBe(false);
  });

  it('clears the cart', async () => {
    const { loadCart, saveCart, clearCart } = await load('cart-store.js');
    const storage = memoryStorage();
    saveCart(storage, { ids: ['p07'], total: 3 });
    clearCart(storage);
    expect(loadCart(storage)).toEqual({ ids: [], total: 0 });
  });
});

describe('US-05.5: progress on the route screen', () => {
  it('shows "0 van 3 in je kar" at the start', async () => {
    const w = await route();
    expect(text(w, '.route-progress')).toBe('0 van 3 in je kar');
  });

  it('TC-05.5.a: reads "4 van 5" when 4 of the 5 products of the plan are in the cart', async () => {
    const w = await route({ profile: 'emma', cart: { ids: ['p01', 'p02', 'p03', 'p04'], total: 5 } });
    expect(text(w, '.route-progress')).toBe('4 van 5 in je kar');
  });

  it('"Ja, in mijn kar" adds the product to the saved cart and the counter goes up', async () => {
    const w = await route();
    confirmRight(w);
    expect(text(w, '.route-progress')).toBe('1 van 3 in je kar');
    const { loadCart } = await load('cart-store.js');
    expect(loadCart(w.storage).ids).toEqual(['p07']);
  });

  it('keeps the counter after the page is loaded again, and shows the first product not yet in the cart', async () => {
    const first = await route();
    confirmRight(first);
    const again = await route({ storage: first.storage });
    expect(text(again, '.route-progress')).toBe('1 van 3 in je kar');
    expect(text(again, '.route-next')).toContain(product('p06').name);
    expect(text(again, '.route-next')).not.toContain(product('p07').name);
  });

  it('"Volgend product" skips without adding to the cart', async () => {
    const w = await route();
    skip(w);
    expect(text(w, '.route-next')).toContain(product('p06').name);
    expect(text(w, '.route-progress')).toBe('0 van 3 in je kar');
  });

  it('a wrong scan adds nothing to the cart', async () => {
    const w = await route();
    click(w, '[data-scan="open"]');
    click(w, '[data-scan="wrong"]');
    expect(text(w, '.route-progress')).toBe('0 van 3 in je kar');
  });

  it('makes "Scan dit product" the main button above "Volgend product" as secondary button', async () => {
    const w = await route();
    const scan = one(w, '[data-scan="open"]');
    const skip = visible(w, 'main button').find((b) => flat(b.textContent) === 'Volgend product');
    expect(scan.classList.contains('btn-primary')).toBe(true);
    expect(scan.classList.contains('btn-secondary')).toBe(false);
    expect(skip.classList.contains('btn-secondary')).toBe(true);
    expect(skip.classList.contains('btn-primary')).toBe(false);
    expect(scan.compareDocumentPosition(skip) & 4).toBeTruthy(); // skip follows scan
  });

  it('shows the cart of the profile that is chosen', async () => {
    const w = await route({ cart: { ids: ['p07'], total: 3 } });
    expect(text(w, '.route-progress')).toBe('1 van 3 in je kar');
    w.document.querySelector('header button[data-profile="karim"]').click();
    expect(text(w, '.route-progress')).toBe('0 van 4 in je kar');
    w.document.querySelector('header button[data-profile="jeroen"]').click();
    expect(text(w, '.route-progress')).toBe('1 van 3 in je kar');
  });

  it('announces a change of the cart on the document with "hubo-cart-changed"', async () => {
    const w = await route();
    const seen = vi.fn();
    w.document.addEventListener('hubo-cart-changed', seen);
    confirmRight(w);
    expect(seen).toHaveBeenCalled();
  });
});

describe('US-05.5: the list is ready', () => {
  const all = { ids: ['p07', 'p06', 'p08'], total: 3 };

  it('shows the list-ready screen with "Reken mijn lijst af" when every product is already in the cart', async () => {
    const w = await route({ cart: all });
    expect(text(w, '[data-cart="checkout"]')).toBe('Reken mijn lijst af');
    expect(text(w, '.route-progress')).toBe('3 van 3 in je kar');
    expect(one(w, '.route-next')).toBeUndefined();
  });

  it('TC-05.5.b: after the last product is confirmed, it says the list is ready', async () => {
    const w = await route({ cart: { ids: ['p07', 'p06'], total: 3 } });
    expect(text(w, '.route-next')).toContain(product('p08').name);
    confirmRight(w);
    expect(text(w, '.instore')).toMatch(/lijst is klaar|je lijst klaar|alles in je kar/i);
    expect(text(w, '[data-cart="checkout"]')).toBe('Reken mijn lijst af');
  });

  it('also says the list is ready when the route is walked to the end by skipping', async () => {
    const w = await route();
    for (let i = 0; i < 3; i += 1) skip(w);
    expect(one(w, '.route-next')).toBeUndefined();
    expect(one(w, '[data-cart="reset"]')).toBeDefined();
  });

  it('TC-05.5.c: "Reken mijn lijst af" shows a draft notice and no payment form', async () => {
    const w = await route({ cart: all });
    click(w, '[data-cart="checkout"]');
    const notice = one(w, '[role="status"]:not(:empty)');
    expect(notice, 'a status message').toBeDefined();
    expect(flat(notice.textContent)).toMatch(/concept/i);
    expect(flat(notice.textContent)).toMatch(/niets.*betaald/i);
    expect(visible(w, 'main form, main input, main textarea, main select')).toHaveLength(0);
  });

  it('"Begin opnieuw" empties the cart and starts the route again', async () => {
    const w = await route({ cart: all });
    click(w, '[data-cart="reset"]');
    expect(text(w, '.route-progress')).toBe('0 van 3 in je kar');
    expect(text(w, '.route-next')).toContain(product('p07').name);
    const { loadCart } = await load('cart-store.js');
    expect(loadCart(w.storage).ids).toEqual([]);
  });
});

describe('US-05.5: counter on the header cart button', () => {
  async function header(storage = memoryStorage(), seed) {
    storage.setItem('hubo-profile', 'jeroen');
    if (seed) (await load('cart-store.js')).saveCart(storage, seed);
    const w = new JSDOM(read('index.html'), { url: 'http://localhost/index.html' }).window;
    (await load('profile-menu.js')).initProfileMenu(w.document, storage, data);
    (await load('store-menu.js')).initStoreMenu(w.document, storage);
    w.storage = storage;
    return w;
  }
  const count = (w) => {
    const node = w.document.querySelector('.store-toggle .store-count');
    return node && !node.hidden && !node.closest('[hidden]') ? flat(node.textContent) : null;
  };
  const toggle = (w) => w.document.querySelector('.store-toggle');

  it('shows no counter and keeps the label when the cart is empty', async () => {
    const w = await header();
    expect(count(w)).toBeNull();
    expect(toggle(w).getAttribute('aria-label')).toBe('Mee naar de winkel');
    w.document.querySelector('.store-toggle').click();
    expect(w.document.querySelector('.store-progress')?.hidden ?? true).toBe(true);
  });

  it('shows the number in the cart on load and names the progress in the label', async () => {
    const w = await header(undefined, { ids: ['p07', 'p06'], total: 3 });
    expect(count(w)).toBe('2');
    expect(toggle(w).getAttribute('aria-label')).toBe('Mee naar de winkel, 2 van 3 in je kar');
  });

  it('shows "N van M in je kar" in the open panel', async () => {
    const w = await header(undefined, { ids: ['p07'], total: 3 });
    toggle(w).click();
    const progress = w.document.querySelector('#store-panel .store-progress');
    expect(flat(progress.textContent)).toBe('1 van 3 in je kar');
  });

  it('updates directly on "hubo-cart-changed"', async () => {
    const w = await header();
    (await load('cart-store.js')).saveCart(w.storage, { ids: ['p07'], total: 3 });
    w.document.dispatchEvent(new w.CustomEvent('hubo-cart-changed'));
    expect(count(w)).toBe('1');
    expect(toggle(w).getAttribute('aria-label')).toBe('Mee naar de winkel, 1 van 3 in je kar');
  });

  it('is up to date when the panel is opened', async () => {
    const w = await header();
    (await load('cart-store.js')).saveCart(w.storage, { ids: ['p07', 'p06', 'p08'], total: 3 });
    toggle(w).click();
    expect(count(w)).toBe('3');
    expect(flat(w.document.querySelector('#store-panel .store-progress').textContent)).toBe('3 van 3 in je kar');
  });

  it('goes away again when the cart is emptied', async () => {
    const w = await header(undefined, { ids: ['p07'], total: 3 });
    (await load('cart-store.js')).clearCart(w.storage);
    w.document.dispatchEvent(new w.CustomEvent('hubo-cart-changed'));
    expect(count(w)).toBeNull();
    expect(toggle(w).getAttribute('aria-label')).toBe('Mee naar de winkel');
  });

  it('still starts with only the document as argument', async () => {
    const w = new JSDOM(read('index.html'), { url: 'http://localhost/index.html' }).window;
    expect(() => (load('store-menu.js').then((m) => m.initStoreMenu(w.document)))).not.toThrow();
    await load('store-menu.js');
    expect(w.document.querySelector('.store-menu')).not.toBeNull();
  });
});

describe('US-05.5: styling', () => {
  const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+){([^}]*)}/g)];
  const bodyOf = (sel) => rules.filter(([, s]) => s.split(',').some((x) => x.trim().endsWith(sel))).map(([, , b]) => b).join(';');

  it('gives the cart counter a small round badge of at least 20px with design tokens', () => {
    const body = bodyOf('.store-count');
    expect(body).not.toBe('');
    expect(Number(/min-(?:width|height):\s*(\d+)px/.exec(body)?.[1])).toBeGreaterThanOrEqual(20);
    expect(body).toMatch(/border-radius:/);
    expect(body).toMatch(/background(-color)?:\s*var\(--color-/);
    expect(body).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it('does not put small white text on red in the badge', () => {
    const body = bodyOf('.store-count');
    const red = /background(-color)?:\s*var\(--color-(red|accent)\)/.test(body);
    const size = Number(/font-size:\s*([\d.]+)px/.exec(body)?.[1] ?? 0);
    expect(!red || size >= 18.66).toBe(true);
  });

  it('has a style for the progress line on the route screen', () => {
    expect(bodyOf('.route-progress')).not.toBe('');
  });
});
