// Ronde 6 (feedback Ilian, 2026-12-17): a shopping-cart button next to the profile icon leads to the in-store screens.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (f) => readFileSync(resolve(src, f), 'utf8');
const htmlFiles = readdirSync(src).filter((f) => f.endsWith('.html'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const storeRules = [...css.matchAll(/([^{}]+){([^}]*)}/g)].filter(([, sel]) => /\.store-(menu|toggle|panel)/.test(sel));

const dom = (file, url = `http://localhost/${file}`) => new JSDOM(read(file), { url }).window;
async function ready(file = 'index.html') {
  const w = dom(file);
  w.localStorage.setItem('hubo-profile', 'jeroen');
  const data = JSON.parse(read('data/mockdata.json'));
  (await load('profile-menu.js')).initProfileMenu(w.document, w.localStorage, data);
  (await load('store-menu.js')).initStoreMenu(w.document);
  return w;
}
afterEach(() => vi.resetModules());

describe('store menu in the header', () => {
  it.each(htmlFiles)('%s has the cart button right before the profile menu', (file) => {
    const d = dom(file).document;
    const menu = d.querySelector('header.site-header > .store-menu');
    expect(menu).not.toBeNull();
    expect(menu.nextElementSibling?.classList.contains('profile-menu')).toBe(true);
    const toggle = menu.querySelector('button.store-toggle');
    expect(toggle.getAttribute('aria-label')).toBe('Mee naar de winkel');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe('store-panel');
    expect(menu.querySelector('div#store-panel.store-panel')).not.toBeNull();
  });

  it('is identical on every page', () => {
    const markup = htmlFiles.map((f) => flat(dom(f).document.querySelector('.store-menu')?.outerHTML));
    expect(markup[0]).not.toBe('');
    expect(new Set(markup).size).toBe(1);
  });

  it('has a title and three links to the in-store screens', () => {
    const panel = dom('index.html').document.getElementById('store-panel');
    expect(flat(panel.textContent)).toContain('Mee naar de winkel');
    const links = [...panel.querySelectorAll('a')].map((a) => [flat(a.textContent), a.getAttribute('href')]);
    expect(links).toEqual([
      ['Scan een product', 'in-de-winkel.html#scan'],
      ['Mijn looproute', 'in-de-winkel.html#route'],
      ['Toon je plan aan een expert', 'in-de-winkel.html'],
    ]);
  });

  it('shows the links as tiles with a short explanation, the scan tile first and as the main action', () => {
    const links = [...dom('index.html').document.querySelectorAll('#store-panel a')];
    links.forEach((a) => {
      expect(a.classList.contains('store-link')).toBe(true);
      expect((a.dataset.hint ?? '').length).toBeGreaterThan(10);
    });
    expect(links[0].classList.contains('store-link-scan')).toBe(true);
    expect(links.slice(1).some((a) => a.classList.contains('store-link-scan'))).toBe(false);
  });

  // Changed 21 Dec (optimalisaties, ronde 1): the footer says it once.
  it('the page says in the footer that it shows examples', () => {
    expect(flat(dom('index.html').document.querySelector('.footer-note').textContent)).toMatch(/voorbeeld/i);
  });
});

describe('store menu behaviour', () => {
  it('marks itself ready once the script has run', async () => {
    const w = await ready();
    expect(w.document.querySelector('.store-menu').classList.contains('is-ready')).toBe(true);
  });

  it('opens and closes the panel with the button, keeping aria-expanded in step', async () => {
    const w = await ready();
    const toggle = w.document.querySelector('.store-toggle');
    const panel = w.document.getElementById('store-panel');
    toggle.click();
    expect(panel.classList.contains('is-open')).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    toggle.click();
    expect(panel.classList.contains('is-open')).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes with Escape and puts the focus back on the button', async () => {
    const w = await ready();
    const toggle = w.document.querySelector('.store-toggle');
    toggle.click();
    w.document.querySelector('#store-panel a').focus();
    w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(w.document.getElementById('store-panel').classList.contains('is-open')).toBe(false);
    expect(w.document.activeElement).toBe(toggle);
  });

  it('closes after a tap on one of its links, so it does not cover a page that only changes its hash', async () => {
    const w = await ready();
    const panel = w.document.getElementById('store-panel');
    const toggle = w.document.querySelector('.store-toggle');
    toggle.click();
    panel.querySelector('a').addEventListener('click', (e) => e.preventDefault());
    panel.querySelector('a').click();
    expect(panel.classList.contains('is-open')).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes when clicking outside, but not when clicking inside the panel', async () => {
    const w = await ready();
    const panel = w.document.getElementById('store-panel');
    w.document.querySelector('.store-toggle').click();
    panel.click();
    expect(panel.classList.contains('is-open')).toBe(true);
    w.document.body.click();
    expect(panel.classList.contains('is-open')).toBe(false);
  });

  it('closes the profile panel when the cart opens, and the other way round', async () => {
    const w = await ready();
    const store = w.document.getElementById('store-panel');
    const profile = w.document.getElementById('profile-panel');
    w.document.querySelector('.profile-toggle').click();
    expect(profile.classList.contains('is-open')).toBe(true);
    w.document.querySelector('.store-toggle').click();
    expect(store.classList.contains('is-open')).toBe(true);
    expect(profile.classList.contains('is-open')).toBe(false);
    w.document.querySelector('.profile-toggle').click();
    expect(profile.classList.contains('is-open')).toBe(true);
    expect(store.classList.contains('is-open')).toBe(false);
  });

  it('is started from main.js', () => {
    expect(read('js/main.js')).toMatch(/store-menu\.js/);
  });
});

describe('#scan on the in-store page', () => {
  async function page(hash) {
    const w = dom('in-de-winkel.html', `http://localhost/in-de-winkel.html${hash}`);
    w.localStorage.setItem('hubo-profile', 'jeroen');
    const data = JSON.parse(read('data/mockdata.json'));
    const { initInStorePage } = await load('in-de-winkel.js');
    await initInStorePage({ document: w.document, data, storage: w.localStorage });
    return w;
  }
  const go = (w, hash) => {
    w.history.replaceState(null, '', `${w.location.pathname}${hash}`);
    w.dispatchEvent(new w.Event('hashchange'));
  };
  const scanOpen = (w) => w.document.querySelector('main .scan-panel') !== null;

  it('opens the route screen with the scanner already open', async () => {
    const w = await page('#scan');
    expect(scanOpen(w)).toBe(true);
    expect(w.document.querySelector('main .scan-viewfinder')).not.toBeNull();
  });

  it('opens the scanner when the hash changes to #scan from another hash', async () => {
    const w = await page('#route');
    expect(scanOpen(w)).toBe(false);
    go(w, '#scan');
    expect(scanOpen(w)).toBe(true);
  });

  it('keeps #route as the plain route screen', async () => {
    const w = await page('#route');
    expect(scanOpen(w)).toBe(false);
    expect(w.document.querySelector('main .route-next')).not.toBeNull();
  });
});

describe('store menu styling', () => {
  it('has a touch target of at least 44x44px', () => {
    const body = storeRules.filter(([, s]) => s.split(',').some((x) => /\.store-toggle$/.test(x.trim()))).map(([, , b]) => b).join(';');
    const size = (prop) => Math.max(0, ...[...body.matchAll(new RegExp(`(?<![-\\w])${prop}:\\s*(\\d+)px`, 'g'))].map((m) => +m[1]));
    expect(size('min-height') || size('height')).toBeGreaterThanOrEqual(44);
    expect(size('min-width') || size('width')).toBeGreaterThanOrEqual(44);
  });

  it('styles the scan tile as the main action with an icon and gives every tile an icon and a hint', () => {
    const has = (sel, re) => storeRules.concat([...css.matchAll(/([^{}]+){([^}]*)}/g)]).some(([, s, b]) => s.includes(sel) && re.test(b));
    expect(has('.store-link-scan', /background(-color)?:\s*var\(--color-blue\)/)).toBe(true);
    expect(has('.store-link::before', /mask:/)).toBe(true);
    expect(has('.store-link::after', /content:\s*attr\(data-hint\)/)).toBe(true);
    expect(has('.store-link', /min-height:\s*(5\d|6\d)px/)).toBe(true);
  });

  it('hides the menu until the script is ready', () => {
    expect(storeRules.some(([, s, b]) => s.includes('.store-menu:not(.is-ready)') && /display:\s*none/.test(b))).toBe(true);
  });

  it('sits left of the profile button in the floating header of the planner, like on the other pages', () => {
    expect(/\.planner-app:has\(\.planner\)[^{}]*\.store-menu[^{}]*{[^}]*order:\s*0/.test(css)).toBe(true);
  });

  it('shows the panel only when open', () => {
    expect(storeRules.some(([, s]) => /\.store-panel\.is-open/.test(s))).toBe(true);
  });

  it('uses design tokens, no hex colours and no http:// in the store rules or the stylesheet', () => {
    expect(storeRules.length).toBeGreaterThan(0);
    expect(storeRules.some(([, , b]) => /#[0-9a-f]{3,8}\b/i.test(b))).toBe(false);
    expect(css).not.toMatch(/http:\/\//);
  });
});
