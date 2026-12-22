// Feedback 22 Dec: the four panels under the header (menu, search, cart, profile) look and behave the same.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const data = JSON.parse(read('data/mockdata.json'));
const BUTTONS = ['.menu-toggle', '.search-toggle', '.store-toggle', '.profile-toggle'];

async function page() {
  const w = new JSDOM(read('producten.html'), { url: 'http://localhost/producten.html' }).window;
  const d = w.document;
  (await load('header-search.js')).initHeaderSearch(d);
  (await load('store-menu.js')).initStoreMenu(d, w.localStorage, data, []);
  (await load('profile-menu.js')).initProfileMenu(d, w.localStorage, data);
  (await load('menu-panel.js')).initMenuPanel(d);
  const panelOf = (button) => d.getElementById(d.querySelector(button).getAttribute('aria-controls'));
  return { w, d, panelOf, isOpen: (button) => panelOf(button).classList.contains('is-open') && d.querySelector(button).getAttribute('aria-expanded') === 'true' };
}

describe.each(BUTTONS)('the panel of %s', (button) => {
  it('dims the page, and a tap on the grey closes it', async () => {
    const { d, isOpen } = await page();
    d.querySelector(button).click();
    expect(isOpen(button)).toBe(true);
    expect(d.querySelectorAll('.popup-scrim')).toHaveLength(1);
    d.querySelector('.popup-scrim').click();
    expect(isOpen(button)).toBe(false);
    expect(d.querySelector('.popup-scrim')).toBeNull();
  });
  it('closes with the button itself and with Escape, which gives the focus back', async () => {
    const { w, d, isOpen } = await page();
    const toggle = d.querySelector(button);
    toggle.click();
    toggle.click();
    expect(isOpen(button)).toBe(false);
    toggle.click();
    d.body.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(isOpen(button)).toBe(false);
    expect(d.querySelector('.popup-scrim')).toBeNull();
    expect(d.activeElement).toBe(toggle);
  });
  it('gives way to each other panel, with one grey layer', async () => {
    const { d, isOpen } = await page();
    for (const other of BUTTONS.filter((b) => b !== button)) {
      d.querySelector(button).click();
      d.querySelector(other).click();
      expect(BUTTONS.filter(isOpen), other).toEqual([other]);
      expect(d.querySelectorAll('.popup-scrim')).toHaveLength(1);
      d.querySelector(other).click();
    }
  });
  it('closes when the keyboard leaves it, and after a tap on a link in it', async () => {
    const { w, d, panelOf, isOpen } = await page();
    const panel = panelOf(button);
    d.querySelector(button).click();
    panel.dispatchEvent(new w.FocusEvent('focusout', { bubbles: true, relatedTarget: d.querySelector('main a, main button') }));
    expect(isOpen(button)).toBe(false);
    d.querySelector(button).click();
    const link = d.createElement('a');
    link.href = '#x';
    panel.append(link);
    link.click();
    expect(isOpen(button)).toBe(false);
  });
});

describe('the phone menu', () => {
  it('main.js loads the shared behaviour', () => {
    expect(read('js/main.js')).toContain("import('./menu-panel.js')");
  });
  it('main.js and the shared behaviour do not get in each other\'s way', async () => {
    const w = new JSDOM(read('producten.html'), { runScripts: 'outside-only', url: 'http://localhost/producten.html' }).window;
    w.eval(read('js/main.js'));
    w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
    (await load('menu-panel.js')).initMenuPanel(w.document);
    const toggle = w.document.querySelector('.menu-toggle');
    const state = () => [toggle.getAttribute('aria-expanded'), w.document.getElementById('main-menu').classList.contains('is-open'), w.document.querySelectorAll('.popup-scrim').length];
    for (let i = 0; i < 2; i += 1) {
      toggle.click();
      expect(state()).toEqual(['true', true, 1]);
      toggle.click();
      expect(state()).toEqual(['false', false, 0]);
      toggle.click();
      w.document.querySelector('.popup-scrim').click();
      expect(state()).toEqual(['false', false, 0]);
    }
  });
  it('is a floating tile like the other panels', () => {
    const rule = css.match(/\.js \.menu, \.js \.menu\.is-open \{([^}]*var\(--layer-bg\)[^}]*)\}/)[1];
    expect(rule).toMatch(/border-radius: var\(--card-radius\)/);
    expect(rule).toMatch(/box-shadow: var\(--layer-edge\), 0 12px 32px/);
    expect(css).toMatch(/\.js \.site-header nav \{ top: calc\(100% \+ 1px \+ var\(--panel-gap\)\); left: var\(--panel-gap\); right: auto; width: min\(20rem, calc\(100% - 2 \* var\(--panel-gap\)\)\); \}/);
  });
  it.each(readdirSync(resolve(root, 'src')).filter((f) => f.endsWith('.html')))('%s says in a few words what is behind each link, and each has an icon', (file) => {
    const links = [...new JSDOM(read(file)).window.document.querySelectorAll('#main-menu a')];
    expect(links).toHaveLength(5);
    for (const link of links) {
      expect(link.dataset.hint?.length, link.textContent).toBeGreaterThan(8);
      expect(css).toContain(`.js .menu a[href="${link.getAttribute('href')}"]::before`);
    }
  });
});

describe('the page you are on', () => {
  it('is light in the menu, so only "Start een project" is solid blue', () => {
    expect(css).toMatch(/\.js \.menu li a\[aria-current="page"\] \{ background: var\(--color-blue-10\); box-shadow: inset 0 0 0 2px var\(--color-blue\)/);
  });
});

describe('the planner on a phone', () => {
  it('the profile panel keeps its distance from the edge, like search and cart', () => {
    expect(css).toMatch(/@media \(max-width: 899px\) \{ \.js \.planner-app:has\(\.planner\) \:is\(\.store-panel, \.profile-menu\.is-ready \.profile-panel\) \{ left: 8px; width: min\(20rem, calc\(100vw - 16px\)\); \} \}/);
  });
});

describe('low screens', () => {
  it('the menu, cart and profile scroll inside themselves', () => {
    expect(css).toMatch(/\.js \.site-header :is\(\.store-panel, \.profile-panel\) \{ max-height: calc\(100dvh - 96px\); overflow-y: auto; \}/);
    expect(css).toMatch(/\.js \.menu\.is-open \{ display: grid; gap: 8px; justify-content: stretch; max-height: calc\(100dvh - 96px\); \}/);
  });
  it('the menu row on a wide screen does not cut off its focus ring', () => {
    const outside = css.slice(0, css.indexOf('@media (max-width: 63.99em) {')) + css.slice(css.indexOf('.js .site-header :is(.search-panel, .store-panel)')).split('@media (max-width: 63.99em) {')[0];
    for (const [, selector, body] of outside.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/\.menu\b(?!-)/.test(selector)) expect(body, selector).not.toMatch(/overflow/);
  });
});
