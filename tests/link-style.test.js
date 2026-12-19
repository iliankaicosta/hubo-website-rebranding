// Ronde 6 (T5), US-01.10: links in the house style, no browser blue.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const css = read('css/styles.css');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
// Declarations of rules whose selector list is exactly this selector (comments removed).
const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (selector) => {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(clean))) if (m[1].split(',').map((s) => s.trim()).includes(selector)) out.push(m[2]);
  return out.join(';');
};

describe('TC-01.10.a: the stylesheet colours links with the brand', () => {
  it('has no browser blue', () => {
    expect(css.toLowerCase()).not.toContain('#0000ee');
  });

  it('colours `a` and `a:visited` with var(--color-...)', () => {
    expect(rule('a')).toMatch(/(^|;)\s*color:\s*var\(--color-/);
    expect(rule('a:visited')).toMatch(/(^|;)\s*color:\s*var\(--color-/);
  });

  it('keeps visited links in the same colour as normal links', () => {
    const get = (r) => r.match(/(^|;)\s*color:\s*(var\([^)]+\))/)?.[2];
    expect(get(rule('a:visited'))).toBe(get(rule('a')));
  });

  it('gives links a thin underline with distance', () => {
    const a = rule('a');
    expect(a).toMatch(/text-decoration[^;]*underline|text-decoration-line:\s*underline/);
    expect(a).toMatch(/text-underline-offset/);
  });

  it('has a hover and a focus state in the brand red, and a visible focus ring', () => {
    expect(rule('a:hover')).toMatch(/color:\s*var\(--color-(red|accent)\)/);
    expect(rule('a:focus-visible')).toMatch(/outline/);
  });

  it('colours `.winkel-content a:not([class])` through the variables', () => {
    expect(rule('.winkel-content a:not([class])')).toMatch(/color:\s*var\(--color-/);
  });
});

describe('TC-01.10.b: the phone link on the winkel page is not browser blue', () => {
  it('has a computed colour that is the brand colour, not rgb(0, 0, 238)', async () => {
    const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
    const style = w.document.createElement('style');
    style.textContent = css;
    w.document.head.append(style);
    w.Element.prototype.scrollIntoView = () => {};
    const noop = () => ({ addTo() { return this; }, on() { return this; }, setView() { return this; }, addLayer() { return this; }, removeLayer() { return this; }, remove() { return this; }, bindTooltip() { return this; }, bindPopup() { return this; }, setIcon() { return this; }, getElement: () => null, invalidateSize() { return this; }, fitBounds() { return this; }, flyTo() { return this; }, panTo() { return this; } });
    const L = { map: noop, tileLayer: noop, marker: noop, layerGroup: noop, divIcon: (o) => o, icon: (o) => o };
    const { initWinkelPage } = await load('winkel-page.js');
    await initWinkelPage({ document: w.document, data, storage: w.localStorage, stores, partners: [], specialists: [], L });
    const phone = w.document.querySelector('main .store-card a[href^="tel:"]');
    expect(phone, 'phone link').not.toBeNull();
    const color = w.getComputedStyle(phone).color.replace(/\s+/g, '');
    expect(color).not.toBe('rgb(0,0,238)');
    expect(color).not.toBe('');
    expect(color).toMatch(/var\(--color-|rgb\(38,53,115\)|#263573/i);
  });
});
