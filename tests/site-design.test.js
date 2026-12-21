// US-02.7: the remaining pages in the new design.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const page = (f) => new JSDOM(read(f)).window.document;

const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(([, selectors, body]) => ({ selectors: selectors.split(',').map((s) => s.trim()), body }));
const stylesOf = (selector) => rules.filter((r) => r.selectors.includes(selector)).map((r) => r.body).join(';');

describe('US-02.7 one design for the whole site', () => {
  it.each([
    'index.html', 'mijn-projecten.html', 'inspiratie.html', 'producten.html',
    'winkel.html', 'klusplan.html', 'in-de-winkel.html',
  ])('TC-02.7.a: %s uses the shared design', (file) => {
    expect(page(file).body.classList.contains('site-app')).toBe(true);
  });

  it.each(['klusplanner.html', 'scan-proef.html'])('TC-02.7.a: %s keeps its own design', (file) => {
    expect(page(file).body.classList.contains('site-app')).toBe(false);
  });

  it.each([
    ['has a thin light blue line below it', /border-bottom:\s*1px solid var\(--color-blue-10\)/],
  ])('TC-02.7.a: the shared header %s', (_, declaration) => {
    expect(stylesOf('.site-app .site-header')).toMatch(declaration);
  });
  it('TC-02.7.a: the shared header is white, as a layer that may be see-through', () => {
    expect(stylesOf('.site-header::before')).toMatch(/background:\s*var\(--layer-bg\)/);
  });
});

describe('US-02.7 product filters', () => {
  it('TC-02.7.b: the filter buttons on Producten are rectangular with 8px corners', async () => {
    const d = page('producten.html');
    const data = JSON.parse(read('data/mockdata.json'));
    const { initProductenPage } = await import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/producten-page.js'));
    await initProductenPage({ document: d, data });
    expect(d.querySelectorAll('.site-app .product-filters button').length).toBeGreaterThan(0);
    expect(stylesOf('.site-app .product-filters button')).toMatch(/border-radius:\s*8px/);
  });
});

describe('US-02.7 one way to the store on the home', () => {
  it('TC-02.7.c: there is one "Praat met mijn winkel" link and it sits in the block with Sofie', () => {
    const links = [...page('index.html').querySelectorAll('a')]
      .filter((a) => a.textContent.replace(/\s+/g, ' ').trim() === 'Praat met mijn winkel');
    expect(links).toHaveLength(1);
    expect(links[0].closest('.home-advice')).not.toBeNull();
    expect(links[0].getAttribute('href')).toBe('winkel.html');
  });
});
