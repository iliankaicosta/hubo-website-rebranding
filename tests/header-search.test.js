// Feedback 22 Dec: search from the header on every page.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (f) => readFileSync(resolve(src, f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const pages = readdirSync(src).filter((f) => f.endsWith('.html'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));

async function open(page = 'winkel.html') {
  const w = new JSDOM(read(page), { url: `http://localhost/${page}`, pretendToBeVisual: true }).window;
  const d = w.document;
  const form = (await load('header-search.js')).initHeaderSearch(d);
  (await load('site-search.js')).initSiteSearch({ document: d, form, data, stores });
  const toggle = d.querySelector('.search-toggle');
  const panel = d.getElementById(toggle.getAttribute('aria-controls'));
  const input = form.querySelector('input');
  const type = (value) => { input.value = value; input.dispatchEvent(new w.Event('input', { bubbles: true })); };
  return { w, d, form, toggle, panel, input, type, isOpen: () => panel.classList.contains('is-open') };
}

describe('search in the header', () => {
  it.each(pages)('%s has one search button in the header, with a name', (page) => {
    const buttons = new JSDOM(read(page)).window.document.querySelectorAll('.site-header .search-toggle');
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute('aria-label')).toBe('Zoeken');
    expect(buttons[0].getAttribute('aria-expanded')).toBe('false');
  });
  it('opens the search bar and puts the cursor in it', async () => {
    const s = await open();
    expect(s.isOpen()).toBe(false);
    s.toggle.click();
    expect(s.isOpen()).toBe(true);
    expect(s.toggle.getAttribute('aria-expanded')).toBe('true');
    expect(s.d.activeElement).toBe(s.input);
    expect(s.form.querySelector(`label[for="${s.input.id}"]`).textContent).toBe('Zoek in HUBO');
  });
  it('finds products, jobs and stores', async () => {
    const s = await open();
    s.toggle.click();
    s.type('laminaat');
    const hrefs = [...s.panel.querySelectorAll('.search-results a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('klusplanner.html?project=laminaat-leggen');
    s.type('wilrijk');
    expect(s.panel.querySelector('a[href="winkel.html?winkel=wilrijk"]')).not.toBeNull();
  });
  it('closes with Escape and gives the focus back to the button', async () => {
    const s = await open();
    s.toggle.click();
    s.type('verf');
    s.input.dispatchEvent(new s.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(s.isOpen()).toBe(false);
    expect(s.d.activeElement).toBe(s.toggle);
  });
  it('closes with the button, with a click next to it and after choosing a result', async () => {
    const s = await open('producten.html');
    s.toggle.click();
    s.toggle.click();
    expect(s.isOpen()).toBe(false);
    s.toggle.click();
    s.d.querySelector('main').dispatchEvent(new s.w.MouseEvent('click', { bubbles: true }));
    expect(s.isOpen()).toBe(false);
    s.toggle.click();
    s.type('muurverf');
    s.panel.querySelector('a[href^="producten.html#"]').click();
    expect(s.isOpen()).toBe(false);
  });
  it('starts empty when you open it again', async () => {
    const s = await open();
    s.toggle.click();
    s.type('verf');
    s.toggle.click();
    s.toggle.click();
    expect(s.input.value).toBe('');
    expect(s.panel.querySelector('.search-status').textContent).toBe('');
    expect(s.panel.querySelector('.search-results').hidden).toBe(true);
  });
  it('closes when the keyboard walks out of it, not while it stays inside', async () => {
    const s = await open();
    s.toggle.click();
    s.input.dispatchEvent(new s.w.FocusEvent('focusout', { bubbles: true, relatedTarget: s.form.querySelector('button') }));
    expect(s.isOpen()).toBe(true);
    s.input.dispatchEvent(new s.w.FocusEvent('focusout', { bubbles: true, relatedTarget: s.d.querySelector('.store-toggle') }));
    expect(s.isOpen()).toBe(false);
    expect(s.d.querySelector('.popup-scrim')).toBeNull();
  });
  it('closes the open phone menu first', async () => {
    const s = await open();
    const menuButton = s.d.querySelector('.menu-toggle');
    menuButton.addEventListener('click', () => menuButton.setAttribute('aria-expanded', 'false'));
    menuButton.setAttribute('aria-expanded', 'true');
    s.toggle.click();
    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(s.isOpen()).toBe(true);
  });
  it('works on the home page next to the search bar there, without double ids', async () => {
    const s = await open('index.html');
    const ids = [...s.d.querySelectorAll('[id]')].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    s.toggle.click();
    s.type('verf');
    expect(s.panel.querySelectorAll('.search-results a').length).toBeGreaterThan(0);
    expect(s.d.querySelector('main form.search .search-results, body > form.search .search-results')).toBeNull();
  });
  it('is started by main.js, and only shown when scripts work', () => {
    expect(read('js/main.js')).toContain('./header-search.js');
    expect(css).toMatch(/(^|\})\s*\.search-toggle \{[^}]*display: none/);
    expect(css).toMatch(/\.js \.search-toggle \{[^}]*display: grid[^}]*width: 48px[^}]*height: 48px/);
  });
});

describe('search in the header of the planner', () => {
  it('comes before the cart and opens as wide as on the other pages', () => {
    expect(css).toMatch(/\.js \.planner-app:has\(\.planner\) \.search-menu\.search-menu \{ order: 0; \}/);
    expect(css).toMatch(/\.js \.planner-app:has\(\.planner\) \.search-panel \{[^}]*width: min\(30rem, calc\(100vw - 32px\)\)/);
  });
});

describe('a header panel in the planner on a phone', () => {
  it('the adviser button drops its text before it can touch the profile button', () => {
    const limit = Number(css.match(/@media \(max-width: (\d+)px\) \{\s*\.planner-app \.advisor-fab-label \{[^}]*clip: rect/)?.[1]);
    expect(limit).toBeGreaterThanOrEqual(385);
  });
  it('has the same space on the left and the right', () => {
    expect(css).toMatch(/\.js \.planner-app:has\(\.planner\) \.search-panel \{ left: 8px; width: min\(30rem, calc\(100vw - 16px\)\); \}/); // Changed 22 Dec: the cart is as wide as on the other pages
  });
  it('lies above the dimmed layer, so you can tap what is in it', () => {
    const scrim = Number(css.match(/\.popup-scrim \{[^}]*z-index: (\d+)/)[1]);
    const open = css.match(/\.planner-app:has\(\.planner\) \.site-header\.site-header:has\(\[aria-expanded="true"\]\) \{ z-index: (\d+); \}/);
    expect(Number(open?.[1])).toBeGreaterThan(scrim);
  });
});

describe('the menu beside the search button', () => {
  it('moves out of the way of the buttons when a window is too narrow for the middle', () => {
    const moved = [...css.matchAll(/@media \(min-width: (\d+)em\) and \(max-width: ([\d.]+)em\) \{[^@]*?\.site-header nav \{ left: min\(50%, calc\(100% - [\d.]+rem\)\)/g)];
    expect(moved.map((m) => [m[1], m[2]])).toEqual([['64', '71.99'], ['72', '87.99']]);
  });
});

describe('a product found while you are on Producten', () => {
  it('goes to that product, also when the filter hid it', async () => {
    const w = new JSDOM(read('producten.html'), { url: 'http://localhost/producten.html' }).window;
    const scroll = vi.fn();
    w.Element.prototype.scrollIntoView = scroll;
    await (await load('producten-page.js')).initProductenPage({ document: w.document, data });
    w.document.querySelector('.product-filters [data-project="badkamer-betegelen"]').click();
    const card = w.document.getElementById('p01');
    expect(card.hidden).toBe(true);
    w.location.hash = '#p01';
    w.dispatchEvent(new w.Event('hashchange'));
    expect(card.hidden).toBe(false);
    expect(w.document.activeElement).toBe(card);
    expect(scroll.mock.contexts.at(-1)).toBe(card);
    // The same product again: the address does not change, so there is no hashchange.
    w.document.querySelector('.product-filters [data-project="badkamer-betegelen"]').click();
    const again = w.document.createElement('a');
    again.setAttribute('href', 'producten.html#p01');
    w.document.body.append(again);
    again.click();
    expect(card.hidden).toBe(false);
    expect(w.document.activeElement).toBe(card);
    // Other links on the page, like "Naar de inhoud", keep working.
    w.location.hash = '#inhoud';
    const skip = w.document.querySelector('.skip-link');
    const click = new w.MouseEvent('click', { bubbles: true, cancelable: true });
    skip.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
    w.location.hash = '#p03';
    w.dispatchEvent(new w.Event('hashchange'));
    expect([...w.document.querySelectorAll('.is-found')].map((c) => c.id)).toEqual(['p03']);
  });
});
