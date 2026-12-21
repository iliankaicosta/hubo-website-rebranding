// Apple-design round 4 (approved by Ilian, 21 Dec 2026): translucent layers with a solid fallback.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, s, body]) => ({ sels: s.split(',').map((x) => x.trim()), body }));
const bodyOf = (sel) => rules.filter((r) => r.sels.includes(sel)).map((r) => r.body).join(';');

const LAYERS = ['.store-panel', '.profile-panel', '.advisor-popup', '.advisor-popup-leaving', '.paint-dialog', '.plan-cart-tools', '.js .menu', '.site-header::before'];

describe('translucent layers', () => {
  it.each(LAYERS)('%s takes its background, blur and light top edge from the layer tokens', (sel) => {
    const body = bodyOf(sel);
    expect(body).toMatch(/background:\s*var\(--layer-bg\)/);
    expect(body).toMatch(/backdrop-filter:\s*var\(--layer-blur\)/);
    expect(body).toMatch(/box-shadow:\s*var\(--layer-edge\)/);
    expect(body).not.toMatch(/background:\s*var\(--color-(white|bg)\)/);
  });

  it('never blurs on the header itself: panels inside it could then not blur the page behind them', () => {
    const header = rules.filter((r) => r.sels.some((s) => /\.site-header$/.test(s)));
    expect(header.length).toBeGreaterThan(0);
    for (const { sels, body } of header) {
      expect(body, sels.join()).not.toMatch(/backdrop-filter/);
      expect(body, sels.join()).not.toMatch(/background:\s*var\(--color-(white|bg)\)/);
    }
  });
});

describe('the layer tokens', () => {
  const supports = css.indexOf('@supports (backdrop-filter: blur(20px)) and (color: color-mix(');
  const solid = css.search(/@media \(prefers-reduced-transparency: reduce\), \(prefers-contrast: more\)/);

  it('are solid by default', () => {
    const root = css.slice(0, supports);
    expect(root).toMatch(/--layer-bg:\s*var\(--color-white\)/);
    expect(root).toMatch(/--layer-blur:\s*none/);
  });
  it('become see-through with a 20 px blur where the browser can, made from the brand white', () => {
    expect(supports).toBeGreaterThan(-1);
    const block = css.slice(supports, solid);
    expect(block).toMatch(/--layer-bg:\s*color-mix\(in srgb, var\(--color-white\) \d+%, transparent\)/);
    expect(block).toMatch(/--layer-blur:\s*blur\(20px\)/);
  });
  it('keep blue text readable even over pure black (WCAG AA, 4.5)', () => {
    const share = Number(css.match(/--layer-bg:\s*color-mix\(in srgb, var\(--color-white\) (\d+)%/)[1]) / 100;
    const lum = (rgb) => rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
    const contrast = (lum([255 * share, 255 * share, 255 * share]) + 0.05) / (lum([0x26, 0x35, 0x73]) + 0.05);
    expect(contrast).toBeGreaterThan(4.5);
  });
  it('turn solid again, after the see-through values, for less transparency or more contrast', () => {
    expect(solid).toBeGreaterThan(supports);
    const block = css.slice(solid, solid + 300);
    expect(block).toMatch(/--layer-bg:\s*var\(--color-white\)/);
    expect(block).toMatch(/--layer-blur:\s*none/);
  });
});

describe('text on the layers', () => {
  it('links stay blue on hover: red is too faint over a dark page', () => {
    const rule = rules.find((r) => r.sels.some((x) => x.includes('.plan-cart-tools') && x.endsWith('a:hover')) || /:is\([^)]*\.plan-cart-tools[^)]*\) a:hover/.test(r.sels.join(',')));
    expect(rule?.body).toMatch(/color:\s*var\(--color-blue\)/);
  });
  it('the paint codes are not faded', () => {
    expect(bodyOf('.paint-code')).not.toMatch(/opacity/);
  });
});
