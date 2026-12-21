// US-02.1 Home met hero en ingangen
//
// Testable conventions (the build must follow these):
// - Hero: <section class="hero"> on index.html with the h1 "Doe-het-zelf, maar niet alleen"
//   (the only h1 on the page) and the subtitle <p class="hero-sub">
//   "Jouw project verdient meer dan materiaal".
// - Primary button: <a class="btn-primary"> "Werk mijn project uit" -> klusplanner.html, inside the hero.
// - Secondary button: <a class="btn-secondary"> "Praat met mijn winkel" -> winkel.html, inside the hero.
// - Search bar: <form class="search"> with <input type="search">. After a submit (Enter) with text,
//   an element [role="status"] shows a message that mentions "voorbeeld" (no real search).
//   Without text no message is required. The submit handler must prevent the page from navigating.
// - Hero image: <img> inside .hero with a non-empty alt (placeholder in round 1).
// - klusplanner.html and winkel.html exist in src/ and contain the main nav (5 items)
//   and footer.site-footer.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const mainJs = readFileSync(resolve(src, 'js/main.js'), 'utf8');

// Changed: US-03.8: the menu item is called "Mijn projecten".
const MENU_ITEMS = ['Home', 'Mijn projecten', 'Inspiratie en uitleg', 'Producten', 'Winkels en advies'];

function load(file) {
  const html = readFileSync(resolve(src, file), 'utf8');
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  dom.window.eval(mainJs);
  dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  return dom.window;
}

function submit(window, form) {
  form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
}

describe('US-02.1 home met hero en ingangen', () => {
  // Changed: approved wireframe home.html v2 (h1 is now the planner question, baseline moved to p.hero-baseline)
  it('TC-02.1.a: the home h1 says "Beschrijf je klus. Wij maken je plan." and the baseline sits above it', () => {
    const { document } = load('index.html');
    const h1 = document.querySelector('section.hero h1');
    expect(h1).not.toBeNull();
    expect(h1.textContent.trim()).toBe('Beschrijf je klus. Wij maken je plan.');
    const base = document.querySelector('section.hero p.hero-baseline');
    expect(base).not.toBeNull();
    expect(base.textContent.trim()).toBe('Doe-het-zelf, maar niet alleen.');
    expect(base.compareDocumentPosition(h1) & 4).toBeTruthy(); // h1 follows the baseline
    expect(document.querySelectorAll('h1').length).toBe(1);
  });

  // Changed: approved wireframe home.html v2
  it('TC-02.1.a: the hero subtitle says "Met de HUBO-projectplanner."', () => {
    const { document } = load('index.html');
    const sub = document.querySelector('section.hero p.hero-sub');
    expect(sub).not.toBeNull();
    expect(sub.textContent.trim()).toBe('Met de HUBO-projectplanner.');
  });

  // Changed: approved wireframe home.html v2 (the primary button is replaced by the planner form in the hero)
  it('TC-02.1.b: the hero has a planner form instead of the old "Werk mijn project uit" button', () => {
    const { document } = load('index.html');
    expect(document.body.textContent).not.toContain('Werk mijn project uit');
    const form = document.querySelector('section.hero form.hero-planner');
    expect(form).not.toBeNull();
    expect(form.getAttribute('action')).toMatch(/(^|\/)klusplanner\.html$/);
  });

  // Changed: US-02.7: the link stands only once on the home, in the block with Sofie.
  it('TC-02.1.c: the button "Praat met mijn winkel" leads to the winkel page', () => {
    const { document } = load('index.html');
    const a = document.querySelector('.home-advice a[href$="winkel.html"]');
    expect(a).not.toBeNull();
    expect(a.textContent.trim()).toBe('Praat met mijn winkel');
    expect(a.getAttribute('href')).toMatch(/(^|\/)winkel\.html$/);
  });

  it('TC-02.1.d: the search bar is a form with a search field', () => {
    const { document } = load('index.html');
    const input = document.querySelector('form.search input[type="search"]');
    expect(input).not.toBeNull();
  });

  it('TC-02.1.d: when the search cannot load, pressing Enter says so (Changed: round 2, A1: searching is real now)', async () => {
    const window = load('index.html');
    const { document } = window;
    const form = document.querySelector('form.search');
    expect(form).not.toBeNull();
    form.querySelector('input[type="search"]').value = 'verf';
    submit(window, form);
    const status = document.querySelector('[role="status"]');
    expect(status).not.toBeNull();
    await vi.waitFor(() => expect(status.textContent).toBe('Zoeken lukt nu niet. Probeer het later opnieuw.'));
  });

  it('TC-02.1.d: the search submit does not navigate away from the page', () => {
    const window = load('index.html');
    const form = window.document.querySelector('form.search');
    expect(form).not.toBeNull();
    form.querySelector('input[type="search"]').value = 'verf';
    const event = new window.Event('submit', { bubbles: true, cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });

  // Changed: US-02.6: the hero shows the 3D room, the illustration of Sofie moved to .home-advice.
  it('TC-02.1.e: the image of Sofie on the home has a non-empty alt text', () => {
    const { document } = load('index.html');
    const img = document.querySelector('.home-advice img');
    expect(img).not.toBeNull();
    expect((img.getAttribute('alt') || '').trim().length).toBeGreaterThan(0);
  });

  it.each(['klusplanner.html', 'winkel.html'])('TC-02.1.f: %s exists', (file) => {
    expect(existsSync(resolve(src, file))).toBe(true);
  });

  it.each(['klusplanner.html', 'winkel.html'])('TC-02.1.f: %s shows the menu with five items', (file) => {
    const { document } = load(file);
    const nav = document.querySelector('nav[aria-label="Hoofdmenu"]');
    expect(nav).not.toBeNull();
    const labels = [...nav.querySelectorAll('a')].map((a) => a.textContent.trim());
    for (const item of MENU_ITEMS) expect(labels, `missing ${item}`).toContain(item);
  });

  it.each(['klusplanner.html', 'winkel.html'])('TC-02.1.f: %s shows the footer', (file) => {
    const { document } = load(file);
    const footer = document.body.querySelector('footer.site-footer');
    expect(footer).not.toBeNull();
    expect(footer.textContent.trim().length).toBeGreaterThan(0);
  });
});
