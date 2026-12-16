// US-01.2 Menu, sticky projectknop en footer
//
// Testable conventions (the build must follow these):
// - Menu: <nav aria-label="Hoofdmenu"> with links Home, Mijn project,
//   Inspiratie en uitleg, Producten, Winkels en advies.
// - Project button: <a class="btn-start"> with text "Start een project" in <header>.
// - Menu toggle: <button class="menu-toggle" aria-expanded="false" aria-controls="<menu id>">.
//   It is a native button, so click and Enter/Space both activate it.
// - The element with that id (inside the nav) gets class "is-open" when opened
//   and aria-expanded becomes "true". Closed state: no "is-open", aria-expanded="false".
// - Footer: <footer class="site-footer"> on every src/*.html page.
// - CSS: a rule for .btn-start or .site-header (or the header) has position: sticky or fixed.
// - JS: src/js/main.js is loaded by each page and wires up the toggle.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const htmlFiles = readdirSync(src).filter((f) => f.endsWith('.html'));
const mainJs = readFileSync(resolve(src, 'js/main.js'), 'utf8');
const css = readFileSync(resolve(src, 'css/styles.css'), 'utf8');

// Changed: US-03.8: the menu item is called "Mijn projecten".
const MENU_ITEMS = ['Home', 'Mijn projecten', 'Inspiratie en uitleg', 'Producten', 'Winkels en advies'];

function load(file) {
  const html = readFileSync(resolve(src, file), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  dom.window.eval(mainJs);
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  return dom.window;
}

describe('US-01.2 menu, sticky knop en footer', () => {
  it('has at least one html page to test', () => {
    expect(htmlFiles).toContain('index.html');
  });

  it.each(htmlFiles)('TC-01.2.a: %s has a main nav with the five menu items', (file) => {
    const { document } = load(file);
    const nav = document.querySelector('nav[aria-label="Hoofdmenu"]');
    expect(nav).not.toBeNull();
    const labels = [...nav.querySelectorAll('a')].map((a) => a.textContent.trim());
    for (const item of MENU_ITEMS) expect(labels, `missing ${item}`).toContain(item);
  });

  it('TC-01.2.a: the "Start een project" button is in the header', () => {
    const { document } = load('index.html');
    const btn = document.querySelector('header a.btn-start');
    expect(btn).not.toBeNull();
    expect(btn.textContent.trim()).toBe('Start een project');
  });

  it('TC-01.2.b: the project button or header stays in view with position sticky or fixed', () => {
    const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+){([^}]*)}/g)];
    const sticky = rules.some(
      ([, sel, body]) =>
        /\.btn-start|\.site-header/.test(sel) && /position\s*:\s*(sticky|fixed)/.test(body)
    );
    expect(sticky).toBe(true);
  });

  it('TC-01.2.c: the menu button starts closed and points to the menu', () => {
    const { document } = load('index.html');
    const toggle = document.querySelector('button.menu-toggle');
    expect(toggle).not.toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    const menu = document.getElementById(toggle.getAttribute('aria-controls'));
    expect(menu).not.toBeNull();
    expect(document.querySelector('nav[aria-label="Hoofdmenu"]').contains(menu)).toBe(true);
    expect(menu.classList.contains('is-open')).toBe(false);
  });

  it('TC-01.2.c: a click on the menu button opens the menu and sets aria-expanded to true', () => {
    const window = load('index.html');
    const { document } = window;
    const toggle = document.querySelector('button.menu-toggle');
    const menu = document.getElementById(toggle.getAttribute('aria-controls'));
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(menu.classList.contains('is-open')).toBe(true);
  });

  it('TC-01.2.c: a second click closes the menu again', () => {
    const { document } = load('index.html');
    const toggle = document.querySelector('button.menu-toggle');
    const menu = document.getElementById(toggle.getAttribute('aria-controls'));
    toggle.click();
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(menu.classList.contains('is-open')).toBe(false);
  });

  it('TC-01.2.c: the menu button is a native button so Enter and Space work with the keyboard', () => {
    const { document } = load('index.html');
    const toggle = document.querySelector('button.menu-toggle');
    expect(toggle).not.toBeNull();
    expect(toggle.tagName).toBe('BUTTON');
    expect(toggle.getAttribute('type')).toBe('button');
    expect(toggle.hasAttribute('tabindex') && toggle.tabIndex < 0).toBe(false);
  });

  it.each(htmlFiles)('TC-01.2.d: %s has a footer', (file) => {
    const { document } = load(file);
    const footer = document.body.querySelector('footer.site-footer');
    expect(footer).not.toBeNull();
    expect(footer.textContent.trim().length).toBeGreaterThan(0);
  });
});
