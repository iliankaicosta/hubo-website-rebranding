// Feedback 22 dec: the cart on Mijn klusplan opens with a swipe and holds the order button; logo and menu in the middle; no QR code.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const floor = { project: 'laminaat-leggen', width: 400, height: 300, answer3: 'Beton', answer4: 'Eik', level: 'Gemiddeld' };

async function open({ cart = [], profile, search = '', plan = floor } = {}) {
  const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html', pretendToBeVisual: true }).window;
  const who = profile ?? 'gast';
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  if (plan) w.localStorage.setItem(`hubo-plan:${who}`, JSON.stringify(plan));
  w.localStorage.setItem(`hubo-kar:${who}`, JSON.stringify({ ids: cart, total: 0 }));
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage, stores, search, navigate: () => {} });
  return w;
}
const sheet = (w) => $(w, '.plan-cart-tools');
const grip = (w) => $(w, '.tray-grip');
const isOpen = (w) => sheet(w).classList.contains('is-open') && grip(w).getAttribute('aria-expanded') === 'true';
// jsdom has no layout: closed the list is 50 px high, open 400 px.
function layout(w) {
  Object.defineProperty(w.HTMLElement.prototype, 'offsetHeight', { configurable: true, get() {
    if (!this.classList.contains('plan-tool-tiles')) return 0;
    return this.style.height ? parseFloat(this.style.height) : this.closest('.is-open') ? 400 : 50;
  } });
}
function pointer(w, type, y, { x = 100, at = 0, target = $(w, '.plan-tray-head') } = {}) {
  const event = new w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  Object.defineProperty(event, 'timeStamp', { value: at });
  target.dispatchEvent(event);
}
function swipe(w, from, to, { ms = 100, target } = {}) {
  pointer(w, 'pointerdown', from, { at: 1, target });
  for (let i = 1; i <= 5; i++) pointer(w, 'pointermove', from + ((to - from) * i) / 5, { at: 1 + (ms * i) / 5, target });
  pointer(w, 'pointerup', to, { at: 1 + ms, target });
}
const settled = () => new Promise((r) => setTimeout(r, 450));

describe('the cart opens with a swipe up', () => {
  it('has a pill that tells it opens, and works with a click and the keyboard', async () => {
    const w = await open();
    expect(grip(w).tagName).toBe('BUTTON');
    expect(grip(w).getAttribute('aria-label')).toBe('Toon heel je winkelmandje');
    expect(isOpen(w)).toBe(false);
    grip(w).click();
    expect(isOpen(w)).toBe(true);
    expect(grip(w).getAttribute('aria-label')).toBe('Maak je winkelmandje kleiner');
    grip(w).dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settled();
    expect(isOpen(w)).toBe(false);
  });
  it('follows the finger, then opens or falls back', async () => {
    const w = await open();
    layout(w);
    pointer(w, 'pointerdown', 700, { at: 1 });
    pointer(w, 'pointermove', 600, { at: 400 });
    expect($(w, '.plan-tool-tiles').style.height).toBe('150px');
    pointer(w, 'pointermove', 600, { at: 700 });
    pointer(w, 'pointerup', 600, { at: 900 });
    await settled();
    expect(isOpen(w)).toBe(false); // slow and not halfway
    swipe(w, 700, 640);
    await settled();
    expect(isOpen(w)).toBe(true); // a short, quick swipe is enough
    swipe(w, 300, 360);
    await settled();
    expect(isOpen(w)).toBe(false);
  });
  it('a sideways swipe over the cards and scrolling in the open list are left alone', async () => {
    const w = await open();
    layout(w);
    const list = $(w, '.plan-tool-tiles');
    pointer(w, 'pointerdown', 700, { at: 1, x: 300, target: list });
    pointer(w, 'pointermove', 690, { at: 50, x: 200, target: list });
    pointer(w, 'pointermove', 500, { at: 80, x: 200, target: list });
    pointer(w, 'pointerup', 500, { at: 90, x: 200, target: list });
    expect(isOpen(w)).toBe(false);
    grip(w).click();
    await settled();
    Object.defineProperty(list, 'scrollHeight', { configurable: true, value: 900 });
    Object.defineProperty(list, 'clientHeight', { configurable: true, value: 400 });
    swipe(w, 300, 500, { target: list });
    expect(isOpen(w)).toBe(true);
  });
  it('when every card fits there is nothing to scroll, so a swipe down on the cards closes it', async () => {
    const w = await open();
    layout(w);
    const list = $(w, '.plan-tool-tiles');
    grip(w).click();
    await settled();
    expect(list.classList.contains('is-fit')).toBe(true);
    expect(css).toMatch(/\.is-open \.plan-tool-tiles\.is-fit \{ touch-action: none; \}/);
    swipe(w, 300, 500, { target: list });
    expect(isOpen(w)).toBe(false);
  });
  it('a swipe that ends on a button does not press it', async () => {
    const w = await open();
    layout(w);
    const button = $(w, '.plan-order');
    swipe(w, 700, 600, { target: button });
    button.click();
    expect($(w, 'dialog.order-check')).toBeNull();
    await settled();
    button.click();
    expect($(w, 'dialog.order-check')).not.toBeNull();
  });
  it('lies over the contents bar when it is open', () => {
    const layer = (sel) => Number(css.match(new RegExp(`${sel} \\{[^}]*z-index: (\\d+)`))[1]);
    expect(layer('\\.plan-tray\\.is-raised')).toBeGreaterThan(layer('\\.plan-toc'));
  });
  it('stays open when you take a tool out', async () => {
    const w = await open({ cart: ['tool:meetlint', 'tool:hobbymes'] });
    grip(w).click();
    $(w, '.plan-tool-remove').click();
    expect(isOpen(w)).toBe(true);
    expect(sheet(w).contains(w.document.activeElement)).toBe(true);
  });
});

describe('review of the sheet', () => {
  const noMaterials = async (w) => {
    const { cartContents } = await load('cart-contents.js');
    const { setMaterialAmount } = await load('cart-amounts.js');
    for (const m of cartContents(w.localStorage, data, floor).materials) setMaterialAmount(w.localStorage, floor.project, m.id, 0, m.need);
    w.document.dispatchEvent(new w.CustomEvent('hubo-cart-changed'));
  };
  it('the last tool out of an open cart: the keyboard goes to the tools, and a new cart starts closed', async () => {
    const w = await open({ cart: ['tool:meetlint'] });
    await noMaterials(w);
    grip(w).click();
    $(w, '.plan-tool-remove').click();
    expect(flat(w.document.activeElement.textContent)).toBe('Gereedschap en werkmateriaal');
    $(w, '.tool-cart').click();
    expect(isOpen(w)).toBe(false);
  });
  it('another profile starts with a closed cart', async () => {
    const w = await open();
    grip(w).click();
    w.localStorage.setItem('hubo-plan:emma', JSON.stringify(floor));
    w.localStorage.setItem('hubo-profile', 'emma');
    const button = w.document.createElement('button');
    button.dataset.profile = 'emma';
    w.document.body.append(button);
    button.click();
    expect(isOpen(w)).toBe(false);
  });
  it('can be caught on the cards while it is still opening', async () => {
    const w = await open();
    layout(w);
    const list = $(w, '.plan-tool-tiles');
    Object.defineProperty(list, 'scrollHeight', { configurable: true, value: 400 });
    Object.defineProperty(list, 'clientHeight', { configurable: true, value: 200 });
    grip(w).click();
    swipe(w, 300, 500, { target: list });
    expect(isOpen(w)).toBe(false);
  });
  it('a swipe the browser takes over leaves the cart as it was', async () => {
    const w = await open();
    layout(w);
    pointer(w, 'pointerdown', 700, { at: 1 });
    pointer(w, 'pointermove', 400, { at: 50 });
    pointer(w, 'pointercancel', 400, { at: 60 });
    await settled();
    expect(isOpen(w)).toBe(false);
    expect($(w, '.plan-tool-tiles').style.height).toBe('');
  });
  it('a cart rebuilt during a swipe ignores the rest of that swipe', async () => {
    const w = await open();
    layout(w);
    pointer(w, 'pointerdown', 700, { at: 1 });
    pointer(w, 'pointermove', 400, { at: 50 });
    w.document.dispatchEvent(new w.CustomEvent('hubo-cart-changed'));
    pointer(w, 'pointerup', 400, { at: 60 });
    w.document.dispatchEvent(new w.CustomEvent('hubo-cart-changed'));
    expect(isOpen(w)).toBe(false);
  });
  it('the empty message stays in the page, so a screen reader hears the order', () => {
    expect(css).not.toMatch(/\.plan-order-status:empty \{ display: none/);
  });
});

describe('the order button travels with the cart', () => {
  it('stands in the tray, once, under the cards', async () => {
    const w = await open();
    expect($$(w, '.plan-order')).toHaveLength(1);
    expect($(w, '.plan-tray .plan-order')).not.toBeNull();
    expect($(w, '.plan-tool-tiles').compareDocumentPosition($(w, '.plan-order')) & 4).toBeTruthy();
  });
  it('the tray sticks along the materials and the tools', async () => {
    const w = await open();
    const parent = $(w, '.plan-tray').parentElement;
    expect([...parent.children].map((n) => n.id || n.className.split(' ')[0])).toEqual(['materiaal', 'gereedschap', 'plan-tray']);
  });
});

describe('an example project is one order too', () => {
  const example = { profile: 'karim', search: '?voorbeeld=muur-schilderen' };
  it('the tray shows the materials of the page, not of your own plan, with one total everywhere', async () => {
    const w = await open(example);
    const total = flat($(w, '.plan-total td').textContent);
    expect(flat($(w, '.plan-tray-count').textContent)).toContain(total);
    expect(flat($(w, '.plan-tool-tiles').textContent)).toContain('Muurverf');
    expect(flat($(w, '.plan-tool-tiles').textContent)).not.toContain('Laminaat');
    expect($(w, '.plan-tray-link')).toBeNull(); // the cart page shows your own plan
  });
  it('counts the tools you pick for this job, also on Mijn projecten, and checks the essentials', async () => {
    const w = await open({ profile: 'jeroen', search: '?voorbeeld=laminaat-leggen', plan: null });
    const before = flat($(w, '.plan-total td').textContent);
    $(w, '.tool-essentials .tool-cart').click();
    const total = flat($(w, '.plan-total td').textContent);
    expect(total).not.toBe(before);
    expect(flat($(w, '.plan-tray-count').textContent)).toContain(total);
    expect(flat($(w, '.essentials-count').textContent)).toMatch(/^1 van/);
    const { totalCost, loadProjects } = await load('project-state.js');
    expect(totalCost(loadProjects(data, w.localStorage).find((p) => p.projectId === 'laminaat-leggen'), data, w.localStorage)).toBe(total);
    $(w, '.plan-order').click();
    expect($(w, 'dialog.order-check')).not.toBeNull();
  });
});

describe('the cost of a finished job stays as it was', () => {
  async function projects({ profile, plan, cart = [] }) {
    const w = new JSDOM(read('mijn-projecten.html'), { url: 'http://localhost/mijn-projecten.html' }).window;
    const who = profile ?? 'gast';
    if (profile) w.localStorage.setItem('hubo-profile', profile);
    if (plan) w.localStorage.setItem(`hubo-plan:${who}`, JSON.stringify(plan));
    const { totalCost, loadProjects } = await load('project-state.js');
    const setCart = (ids) => w.localStorage.setItem(`hubo-kar:${who}`, JSON.stringify({ ids, total: 0 }));
    setCart(cart);
    const cost = (id) => totalCost(loadProjects(data, w.localStorage).find((p) => p.projectId === id), data, w.localStorage);
    return { w, setCart, cost };
  }
  it('an example that is finished does not count tools you pick now', async () => {
    const { setCart, cost } = await projects({ profile: 'karim' });
    const before = cost('muur-schilderen');
    setCart(['tool:verfroller']);
    expect(cost('muur-schilderen')).toBe(before);
  });
  it('your own job keeps the cost it had when you finished it, and follows the cart again when you reopen it', async () => {
    const { w, setCart, cost } = await projects({ plan: floor, cart: ['tool:meetlint'] });
    (await load('projects-page.js')).initProjectsPage({ document: w.document, data, storage: w.localStorage });
    const before = cost(floor.project);
    $(w, '.project-finish').click();
    setCart(['tool:meetlint', 'tool:hobbymes']);
    expect(cost(floor.project)).toBe(before);
    $(w, '.project-reopen').click();
    expect(cost(floor.project)).not.toBe(before);
    expect(flat($(w, '.project-cost').textContent)).toContain(cost(floor.project));
  });
});

describe('a new plan for a job you finished', () => {
  const laminate = { ...floor, answer3: 'Kale betonvloer', answer4: 'Recht, evenwijdig aan de muur' };
  async function planAgain(draft) {
    const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html', pretendToBeVisual: true }).window;
    w.localStorage.setItem('hubo-plan:gast', JSON.stringify(laminate));
    w.localStorage.setItem('hubo-draft:gast', JSON.stringify({ ...laminate, ...draft, step: 4 }));
    const { saveChange, loadProjects, totalCost } = await load('project-state.js');
    saveChange(w.localStorage, floor.project, { status: 'afgerond', progress: 100, finalCost: 10 });
    await (await load('planner.js')).initPlanner({ document: w.document, data, storage: w.localStorage, search: `?hervat=${floor.project}` });
    for (let i = 0; i < 3; i++) $$(w, 'button').find((b) => flat(b.textContent) === 'Volgende')?.click();
    const link = $$(w, 'a[href="klusplan.html"]').find((a) => flat(a.textContent) === 'Bekijk mijn klusplan');
    link.addEventListener('click', (event) => event.preventDefault());
    link.click();
    const item = loadProjects(data, w.localStorage).find((p) => p.projectId === floor.project);
    return { item, cost: totalCost(item, data, w.localStorage) };
  }
  it('starts as a running job with its own cost', async () => {
    const { item, cost } = await planAgain({ width: 800 });
    expect(item.plan.width).toBe(800);
    expect(item.status).toBe('lopend');
    expect(cost).not.toBe('€ 10,00');
  });
  it('looking at the same plan again changes nothing', async () => {
    const { item, cost } = await planAgain({});
    expect(item.status).toBe('afgerond');
    expect(cost).toBe('€ 10,00');
  });
});

describe('short and clear above the materials', () => {
  it('says only that it is calculated on your sizes, without a QR code', async () => {
    const w = await open();
    expect(flat($(w, '.plan-reason').textContent)).toBe('Berekend op jouw maten.');
    expect($(w, 'main img[src*="qr-"]')).toBeNull();
    expect(css).not.toContain('.plan-qr');
  });
});

describe('logo and menu in the middle of the screen', () => {
  it('phone: as much room left as right of the logo', () => {
    expect(css).toMatch(/\.js \.site-header \{[^}]*grid-template-columns: 48px 48px 1fr 48px 48px;[^}]*grid-template-areas: "toggle search logo store profile"/);
  });
  it('desktop: the menu is placed on the middle of the header, whatever stands beside it', () => {
    expect(css).toMatch(/@media \(min-width: 64em\) \{[^@]*\.site-header nav \{[^}]*position: absolute; left: 50%; translate: -50% 0; width: max-content/);
  });
  it('desktop: the buttons beside it stay small until there is room for both', () => {
    expect(css).toMatch(/@media \(min-width: 64em\) and \(max-width: 99\.99em\) \{\s*\.js \.profile-toggle \{[^}]*font-size: 0/);
    expect(css).toMatch(/@media \(min-width: 64em\) and \(max-width: 71\.99em\) \{\s*\.menu, \.js \.menu \{ gap: 12px; font-size: 0\.875rem; \}/);
  });
});
