// Compact header, search and hero on phones (feedback Ilian, 2026-12-16).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (f) => readFileSync(resolve(src, f), 'utf8');
const htmlFiles = readdirSync(src).filter((f) => f.endsWith('.html'));

function load(file) {
  const w = new JSDOM(read(file), { runScripts: 'outside-only' }).window;
  w.eval(read('js/main.js'));
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  return w.document;
}

const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
function media(query) {
  let out = '';
  for (let i = css.indexOf(query); i !== -1; i = css.indexOf(query, i + 1)) {
    let j = css.indexOf('{', i) + 1;
    const start = j;
    for (let depth = 1; depth > 0; j++) depth += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0;
    out += css.slice(start, j - 1);
  }
  return out;
}
const phone = media('@media (max-width: 47.99em)');
const has = (block, selector, declaration) =>
  [...block.matchAll(/([^{}]+){([^}]*)}/g)].some(
    ([, sel, body]) => sel.split(',').some((s) => s.trim() === selector) && declaration.test(body)
  );

describe('mobile header', () => {
  it.each(htmlFiles)('%s offers "Start een project" once inside the menu', (file) => {
    const links = load(file).querySelectorAll('#main-menu li.menu-start a[href="klusplanner.html"]');
    expect(links).toHaveLength(1);
    expect(links[0].textContent.trim()).toBe('Start een project');
  });

  it('shows that menu item on phones only', () => {
    expect(has(media('@media (min-width: 48em)'), '.js .menu .menu-start', /display:\s*none/)).toBe(true);
  });

  it('hides the large project button on phones, only when the menu works', () => {
    expect(has(phone, '.js .site-header .btn-start', /display:\s*none/)).toBe(true);
  });

  it('puts menu, logo and profile on one row', () => {
    expect(has(phone, '.js .site-header', /grid-template-areas:\s*"toggle logo profile"\s*"nav nav nav"/)).toBe(true);
  });

  it('uses a smaller logo', () => {
    expect(has(phone, '.js .site-header img', /height:\s*32px/)).toBe(true);
  });

  it('shows the profile button as an icon with a full touch target', () => {
    expect(has(phone, '.js .profile-toggle', /width:\s*48px/)).toBe(true);
    expect(has(phone, '.js .profile-toggle::before', /mask:/)).toBe(true);
  });

  it('shows the menu button as an icon', () => {
    expect(has(phone, '.js .menu-toggle::before', /mask:/)).toBe(true);
  });
});

describe('mobile search', () => {
  it('hides the label visually but keeps it for screen readers', () => {
    expect(has(phone, '.search label', /clip:\s*rect/)).toBe(true);
    expect(has(phone, '.search label', /display:\s*none/)).toBe(false);
  });

  it('shows the search button as a magnifier', () => {
    expect(has(phone, '.search button::before', /mask:/)).toBe(true);
  });
});

describe('mobile hero hierarchy', () => {
  it('moves the baseline below the actions', () => {
    expect(has(phone, '.hero-baseline', /order:\s*1/)).toBe(true);
  });

  it('leaves out the subtitle', () => {
    expect(has(phone, '.hero-sub', /display:\s*none/)).toBe(true);
  });

  it('makes the greeting smaller than body text', () => {
    expect(has(phone, '.hero-greeting', /font-size:\s*0\.9375rem/)).toBe(true);
  });

  it('turns the second action into a quiet link', () => {
    expect(has(phone, '.hero-actions .btn-secondary', /border-color:\s*transparent/)).toBe(true);
  });
});

describe('mobile menu (feedback Ilian, 2026-12-16)', () => {
  it('opens on top of the page instead of pushing it down', () => {
    expect(has(phone, '.js .site-header nav', /position:\s*absolute/)).toBe(true);
    expect(has(phone, '.js .site-header nav', /top:\s*100%/)).toBe(true);
  });

  it('scrolls inside itself when the screen is too low for it', () => {
    expect(has(phone, '.js .menu.is-open', /overflow-y:\s*auto/)).toBe(true);
  });

  // The hidden text label is a second grid row, so the rows must be packed to center the icon.
  it.each(['.js .menu-toggle', '.js .profile-toggle', '.search button'])('%s centers its icon', (selector) => {
    expect(has(phone, selector, /place-content:\s*center/)).toBe(true);
  });
});
