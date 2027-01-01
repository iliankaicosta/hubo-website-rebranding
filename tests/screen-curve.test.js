// What stays at the bottom of the screen follows the round corners of the phone (Ilian, 26 Dec 2026).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** The bodies of every rule whose selector ends with this text, one after the other. */
const rule = (selector) => css.split('}').filter((part) => part.slice(0, part.lastIndexOf('{')).trim().endsWith(selector))
  .map((part) => part.slice(part.lastIndexOf('{') + 1)).join(';');

describe('one distance and one curve for the whole site', () => {
  it('come from the room the phone keeps free at the bottom', () => {
    expect(css).toMatch(/--screen-edge: env\(safe-area-inset-bottom, 0px\)/);
    expect(css).toMatch(/--dock-height: 60px/);
    expect(css).toMatch(/--dock-radius: 30px/); // half the height: a round end
    // The curve of the button and its distance add up to the curve of the screen: both lines run parallel.
    expect(css).toMatch(/--dock-gap: max\(16px, min\(calc\(var\(--screen-radius\) - 30px\), var\(--screen-edge\)\)\)/);
    expect(css).toMatch(/--sheet-gap: min\(8px, var\(--screen-edge\)\)/);
    expect(css).toMatch(/--sheet-radius: min\(calc\(var\(--screen-edge\) \* 1\.6\), calc\(var\(--screen-radius\) - 8px\)\)/);
  });
  it.each([[375, 44], [390, 47], [393, 55], [402, 62], [414, 41], [420, 62], [428, 53], [430, 55], [440, 62]])('an iPhone of %i px wide has corners of %i px (Apple, DeviceCornerRadius)', (width, radius) => {
    const found = [...css.matchAll(/@media ([^{]*)\{ :root \{ --screen-radius: (\d+)px; \} \}/g)].find(([, media]) => media.includes(`(width: ${width}px)`));
    expect(Number(found?.[2] ?? css.match(/--screen-radius: (\d+)px/)[1])).toBe(radius);
  });
  it('the price and the order bar let the page shine through as frosted glass, unless the visitor wants none', () => {
    for (const bar of ['.planner-app .planner-price', '.cart-bar']) expect(rule(bar)).toMatch(/background: var\(--glass-bg\); backdrop-filter: var\(--layer-blur\)/);
    expect(css).toMatch(/@media \(prefers-reduced-transparency: reduce\)[^{]*\{\s*:root \{[^}]*--glass-bg: var\(--color-white\)/);
  });
});

describe('where there is no curve to follow', () => {
  it('a computer keeps the normal corners', () => {
    expect(css).toMatch(/@media \(min-width: 900px\) and \(min-height: 30\.01em\) \{\s*:root \{ --dock-radius: 8px; \}/);
  });
  it('on a phone of 320 px "Bekijk mijn klusplan" is smaller, so it stays inside the round ends', () => {
    const narrow = css.slice(css.indexOf('@media (max-width: 359px) {\n  .planner-app .planner :is(.planner-nav'));
    expect(narrow).toMatch(/^@media[^{]*\{\s*[^{]*\.plan-result \+ \.btn-primary\) \{ padding: 0 4px; font-size: \.9375rem; \}/);
  });
  it('a phone on its side has the round order button in the tray too', () => {
    expect(css).toMatch(/\}\n\.site-app \.plan-tray-actions > :is\(\.btn-primary, \.btn-secondary\) \{/);
  });
});

describe('buttons', () => {
  it('"Scan dit product" is as far from the sides as from the bottom', () => {
    const body = rule('.instore > .btn-primary[data-scan="open"]');
    expect(body).toMatch(/bottom: var\(--dock-gap\)/);
    expect(body).toMatch(/margin-inline: calc\(var\(--dock-gap\) - 16px\)/);
    expect(css).toContain('.site-app .instore > .btn-primary[data-scan="open"] {'); // as strong as the general 48 px rule, or stronger
    expect(body).toMatch(/min-height: var\(--dock-height\)/);
    expect(body).toMatch(/width: auto/);
    expect(body).toMatch(/box-shadow: var\(--dock-halo\)/);
    expect(css).toMatch(/--dock-halo: 0 0 0 4px var\(--color-white\);/); // the same on every side: it covers nothing
    expect(body).toMatch(/border-radius: var\(--dock-radius\)/);
  });
  it('so are "Volgende" and "Bekijk mijn klusplan", with the price on the same line', () => {
    const body = rule('.plan-result + .btn-primary)');
    expect(body).toMatch(/right: var\(--dock-gap\); bottom: var\(--dock-gap\)/);
    expect(body).toMatch(/left: var\(--next-left, var\(--dock-gap\)\)/);
    expect(body).toMatch(/border-radius: var\(--dock-radius\)/);
    expect(rule('.planner-app .planner-price')).toMatch(/inset: auto var\(--rim-gap\) var\(--rim-gap\)/);
    expect(css).toMatch(/--rim-gap: calc\(var\(--dock-gap\) - 4px\)/); // the glass is an even edge of 4 px
    expect(body).toMatch(/box-shadow: var\(--next-halo, var\(--dock-halo\)\)/);
  });
  it('the adviser stays clear of the corner, with the name under the photo', () => {
    expect(rule('.advisor-fab')).toMatch(/right: var\(--dock-gap\); bottom: calc\(var\(--dock-gap\) \+ 12px\)/);
  });
  it('the button of "Klopt je kamer?" too, without white space under it', () => {
    expect(rule('.editor-foot')).toMatch(/padding: 10px var\(--dock-gap\) var\(--dock-gap\)/);
    expect(rule('.editor-foot .btn-primary')).toMatch(/border-radius: var\(--dock-radius\)/);
    expect(rule('.room-editor')).toMatch(/padding: env\(safe-area-inset-top\) 0 0/);
  });
});

describe('bars and sheets', () => {
  // .site-app:not(.home-app) .btn-primary sets 8 px, so these two need a stronger selector.
  it('the order bar floats inside the curve, and its button follows the bar', () => {
    const body = rule('.cart-bar');
    expect(body).toMatch(/bottom: var\(--rim-gap\)/);
    expect(body).toMatch(/border-radius: calc\(var\(--dock-radius\) \+ 4px\)/);
    expect(rule('.site-app .cart-bar .cart-bar-order.btn-primary')).toMatch(/border-radius: var\(--dock-radius\)/);
  });
  it('the total stays on one line, also at 320 px', () => {
    expect(rule('.cart-bar-total strong')).toMatch(/white-space: nowrap/);
    expect(css).toMatch(/@media \(max-width: 359px\) \{ \.cart-bar \{ column-gap: 8px; padding-left: 16px; \} \.cart-bar \.cart-bar-order \{ padding-inline: 12px; font-size: 1rem; \} \}/);
  });
  it.each(['.advisor-popup-leaving', '.paint-dialog'])('%s floats inside the curve on a phone', (selector) => {
    expect(rule(selector)).toMatch(/right: var\(--sheet-gap\); bottom: var\(--sheet-gap\); left: var\(--sheet-gap\); width: auto/);
    expect(rule(selector)).toMatch(/border-radius: 16px 16px var\(--sheet-radius\) var\(--sheet-radius\)/);
  });
  it('the big button of the advice follows the sheet', () => {
    expect(rule('.advisor-popup .btn-secondary')).toMatch(/border-radius: var\(--dock-radius\)/);
  });
  it('the tray of Mijn klusplan is as far from the bottom as from the sides', () => {
    expect(rule('.plan-tray')).toMatch(/padding-bottom: min\(16px, var\(--screen-edge\)\)/);
    expect(rule('.plan-cart-tools')).toMatch(/border-radius: 14px 14px var\(--tray-radius\) var\(--tray-radius\)/);
    expect(rule('.site-app .plan-tray-actions > :is(.btn-primary, .btn-secondary)')).toMatch(/border-radius: var\(--dock-radius\)/);
    expect(rule('.plan-tray-actions')).toMatch(/margin: 8px var\(--tray-inset\) var\(--tray-inset\)/);
  });
});
