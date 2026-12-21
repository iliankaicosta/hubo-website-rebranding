// Feedback 21 dec: calm hover for primary and secondary buttons, and the motion rules from the "10 design tips" video.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));

describe('hover on buttons', () => {
  const primary = css.match(/:is\(\.btn-primary, \.btn-start, \.home-btn\):hover[^{]*\{([^}]*)\}/);
  const secondary = css.match(/:is\(\.btn-secondary, \.btn-route, \.tool-action[^{]*\):hover[^{]*\{([^}]*)\}/);
  it('a primary button gets a soft shadow in 200 ms and keeps the brand red', () => {
    expect(primary[1]).toContain('box-shadow');
    expect(primary[1]).not.toMatch(/background|color:/);
    expect(css).toMatch(/:is\(\.btn-primary, \.btn-start, \.home-btn\) \{[^}]*translate \.2s[^}]*box-shadow \.2s/);
  });
  it('lifts 1 px, only for people who allow motion', () => {
    expect(css).toMatch(/@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\) \{\s*:is\(\.btn-primary, \.btn-start, \.home-btn\):hover[^{]*\{ translate: 0 -1px; \}/);
  });
  it('a secondary button fills light blue in 150 ms without moving', () => {
    expect(secondary[1]).toMatch(/background(-color)?: var\(--color-blue-10\)/);
    expect(secondary[1]).not.toMatch(/translate|transform|shadow/);
    expect(css).toMatch(/:is\(\.btn-secondary, \.btn-route, \.tool-action\) \{[^}]*background-color \.15s/);
  });
});

describe('confirm on the button itself', () => {
  it('draws a check, changes the word and can go back', async () => {
    const { document } = new JSDOM('<button>Ik ga bestellen</button>').window;
    const { confirmButton, resetButton } = await load('confirm-button.js');
    const button = document.querySelector('button');
    confirmButton(button, 'Besteld');
    expect(button.textContent).toBe('Besteld');
    expect(button.querySelector('svg.confirm-check path').getAttribute('pathLength')).toBe('1');
    resetButton(button, 'Ik ga bestellen');
    expect(button.className).toBe('');
    expect(button.innerHTML).toBe('Ik ga bestellen');
  });
  it('animates the check and one pulse only when motion is allowed', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{\s*\.is-confirmed \{ animation: confirm-pulse/);
    expect(css).toContain('@keyframes confirm-draw');
  });
});

describe('the cart icon turns into a check', () => {
  it('stacks both icons and crossfades them with scale and blur', async () => {
    const { document } = new JSDOM('').window;
    const { swapIcon } = await load('action-icons.js');
    const icon = swapIcon(document, 'cart', 'check');
    expect(icon.querySelectorAll('svg')).toHaveLength(2);
    expect(css).toMatch(/\.icon-swap > svg \{[^}]*transition:[^}]*opacity[^}]*scale[^}]*filter/);
    expect(css).toMatch(/\[aria-pressed="true"\] > \.icon-swap > svg:last-child \{[^}]*opacity: 1/);
    expect(read('js/klusplan.js')).toContain("swapIcon(document, 'cart', 'check')");
  });
});

describe('the photo on the home page is unveiled', () => {
  it('with a mask, once, and not with reduced motion', () => {
    expect(css).toMatch(/@keyframes poster-unveil \{ from \{ clip-path: inset/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{ \.home-app \.hero-poster img \{ animation: poster-unveil [^;}]*both; \} \}/);
  });
});
