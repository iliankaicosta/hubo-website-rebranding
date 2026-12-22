// Feedback 22 Dec: the footer speaks the same language as the menu: tiles with the same icons, and your store as a clear card.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initFooterStore } from '../src/js/footer-store.js';

const read = (file) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const flat = (el) => el.textContent.replace(/\s+/g, ' ').trim();
const ICONS = { 'mijn-projecten.html': 'projects', 'inspiratie.html': 'ideas', 'producten.html': 'products', 'winkel.html': 'store' };

describe('the links in the footer', () => {
  it.each(Object.entries(ICONS))('%s has the same icon as in the menu', (href, icon) => {
    expect(css).toContain(`--icon-${icon}: url(`);
    expect(css).toContain(`.js .menu a[href="${href}"]::before { mask-image: var(--icon-${icon}); }`);
    expect(css).toContain(`.site-footer nav a[href="${href}"]::before { mask-image: var(--icon-${icon}); }`);
  });
  it('are tiles, two next to each other on a phone, and "Start een project" stands out', () => {
    expect(css).toMatch(/\.site-footer nav ul \{[^}]*grid-template-columns: 1fr 1fr/);
    expect(css).toMatch(/\.site-footer nav a \{[^}]*border-radius: 10px/);
    expect(css).toMatch(/\.site-footer nav a\[href="klusplanner\.html"\] \{[^}]*color: var\(--color-blue\); background: var\(--color-white\)/);
  });
});

describe('your store in the footer', () => {
  it.each(readdirSync(resolve(process.cwd(), 'src')).filter((f) => f.endsWith('.html')))('%s: comes right after the logo', (file) => {
    const box = new JSDOM(read(file)).window.document.querySelector('.footer-store-box');
    expect(box.previousElementSibling.className).toBe('footer-brand');
  });
  it('shows name, address, opening hours and a clear link, each on its own line', () => {
    const w = new JSDOM(read('index.html'), { url: 'http://localhost/' }).window;
    initFooterStore(w.document, w.localStorage, JSON.parse(read('data/mockdata.json')), JSON.parse(read('data/stores.json')));
    const lines = [...w.document.querySelector('.footer-store').children];
    expect(lines.map((el) => el.className)).toEqual(['footer-store-name', 'footer-store-address', 'footer-store-hours', '']);
    expect(flat(lines[0])).toBe('HUBO Wilrijk');
    expect(flat(lines[1])).toBe('Boomsesteenweg 860, 2610 Wilrijk');
    expect(flat(lines[2])).toMatch(/^(Open|Gesloten)/);
    expect(flat(lines[3])).toBe('Andere winkel kiezen');
  });
  it('keeps a focus ring you can see on the white card', () => {
    expect(css).toMatch(/\.site-footer \.footer-store a:focus-visible \{ outline: 3px solid var\(--color-blue\); outline-offset: 2px; \}/); // around the text, not through it
    expect(css).toMatch(/\.site-footer nav a\[href="klusplanner\.html"\]:focus-visible \{ outline: 3px solid var\(--color-blue\); outline-offset: -5px; \}/);
  });
});
