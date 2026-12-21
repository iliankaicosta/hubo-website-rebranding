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
// Changed: desktop feedback 2026-12-16: the compact search applies to every screen size.
const everywhere = css.replace(/@media[^{]+{((?:[^{}]+{[^}]*})*)\s*}/g, '');
const phone = media('@media (max-width: 47.99em)');
// Feedback 2026-12-17: the menu collapses as soon as it no longer fits on one row (below 64em).
const collapsed = media('@media (max-width: 63.99em)');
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

  it('shows that menu item only while the menu is collapsed', () => {
    expect(has(media('@media (min-width: 64em)'), '.js .menu .menu-start', /display:\s*none/)).toBe(true);
  });

  it('hides the large project button on phones, only when the menu works', () => {
    expect(has(collapsed, '.js .site-header .btn-start', /display:\s*none/)).toBe(true);
  });

  it('puts menu, logo, cart and profile on one row', () => {
    // Ronde 6: the store cart sits next to the profile icon, so the grid gets an extra column; an empty one on the left keeps the logo in the middle (22 Dec).
    expect(has(collapsed, '.js .site-header', /grid-template-areas:\s*"toggle \. logo store profile"\s*"nav nav nav nav nav"/)).toBe(true);
  });

  it('uses a smaller logo', () => {
    expect(has(collapsed, '.js .site-header img', /height:\s*32px/)).toBe(true);
  });

  it('shows the profile button as an icon with a full touch target', () => {
    expect(has(collapsed, '.js .profile-toggle', /width:\s*48px/)).toBe(true);
    expect(has(collapsed, '.js .profile-toggle::before', /mask:/)).toBe(true);
  });

  it('shows the menu button as an icon', () => {
    expect(has(collapsed, '.js .menu-toggle::before', /mask:/)).toBe(true);
  });
});

describe('compact search on every screen', () => {
  it('hides the label visually but keeps it for screen readers', () => {
    expect(has(everywhere, '.search label', /clip:\s*rect/)).toBe(true);
    expect(has(everywhere, '.search label', /display:\s*none/)).toBe(false);
  });

  it('shows the search button as a magnifier', () => {
    expect(has(everywhere, '.search button::before', /mask:/)).toBe(true);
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
    expect(has(collapsed, '.js .site-header nav', /position:\s*absolute/)).toBe(true);
    expect(has(collapsed, '.js .site-header nav', /top:\s*100%/)).toBe(true);
  });

  it('scrolls inside itself when the screen is too low for it', () => {
    expect(has(collapsed, '.js .menu.is-open', /overflow-y:\s*auto/)).toBe(true);
  });

  // The hidden text label is a second grid row, so the rows must be packed to center the icon.
  it.each(['.js .menu-toggle', '.js .profile-toggle', '.search button'])('%s centers its icon', (selector) => {
    expect(has(selector === '.search button' ? everywhere : collapsed, selector, /place-content:\s*center/)).toBe(true);
  });
});

describe('desktop header and hero (feedback Ilian, 2026-12-16)', () => {
  const row = media('@media (min-width: 64em)');
  const desktop = media('@media (min-width: 48em)');

  it.each([
    ['.site-header nav', /order:\s*1/],
    ['.btn-start', /order:\s*2/],
    ['.profile-menu', /order:\s*3/],
  ])('orders %s as menu, project button, profile', (selector, rule) => {
    expect(has(desktop, selector, rule)).toBe(true);
  });

  it('keeps everything on one row with the menu in the middle', () => {
    expect(has(row, '.site-header', /flex-wrap:\s*nowrap/)).toBe(true);
    expect(has(row, '.site-header nav', /left:\s*50%/)).toBe(true); // Changed 22 Dec: the middle of the screen
  });

  it('opens the profile panel at the right edge', () => {
    expect(has(desktop, '.js .profile-menu.is-ready .profile-panel', /right:\s*16px/)).toBe(true);
  });

  it('puts each sentence of the title on its own line', () => {
    const d = load('index.html');
    const lines = [...d.querySelectorAll('.hero h1 > span')].map((x) => x.textContent);
    expect(lines).toEqual(['Beschrijf je klus.', 'Wij maken je plan.']);
    expect(has(everywhere, '.hero h1 > span', /display:\s*block/)).toBe(true);
  });

  it('asks for the job idea with the new copy', () => {
    const d = load('index.html');
    expect(d.querySelector('label[for="hero-klus"]').textContent).toBe('Beschrijf je klusidee hier!');
  });

  it('makes the second action a compact button', () => {
    expect(has(desktop, '.hero-actions .btn-secondary', /min-height:\s*44px/)).toBe(true);
    expect(has(desktop, '.hero-actions .btn-secondary', /font-size:\s*1rem/)).toBe(true);
  });
});

describe('collapsed menu between phone and desktop (feedback Ilian, 2026-12-17)', () => {
  it('only lays the menu out in a row from 64em when the menu button works', () => {
    expect(has(media('@media (min-width: 64em)'), '.js .menu', /display:\s*flex/)).toBe(true);
    expect(has(media('@media (min-width: 48em)'), '.js .menu', /display:\s*flex/)).toBe(false);
  });

  it('keeps the menu button until 64em', () => {
    expect(has(media('@media (min-width: 64em)'), '.js .menu-toggle', /display:\s*none/)).toBe(true);
    expect(has(media('@media (min-width: 48em)'), '.js .menu-toggle', /display:\s*none/)).toBe(false);
  });

  it('shows the row again when the window grows while the menu is open', () => {
    expect(has(media('@media (min-width: 64em)'), '.js .menu.is-open', /display:\s*flex/)).toBe(true);
  });

  it('centers the logo between the two icons', () => {
    expect(has(collapsed, '.js .site-header .logo-link', /margin:\s*0/)).toBe(true);
  });
});
