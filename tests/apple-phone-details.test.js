// Apple-design rounds 6 and 7 (21 Dec 2026): phone details and clean-up.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const src = resolve(process.cwd(), 'src');
const css = readFileSync(resolve(src, 'css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const pages = readdirSync(src).filter((f) => f.endsWith('.html'));
const blue = css.match(/--color-blue:\s*(#[0-9a-f]{6})/i)[1];

describe('meta tags on every page', () => {
  it.each(pages)('%s lets the page use the whole screen and colours the browser bar HUBO blue', (file) => {
    const html = readFileSync(resolve(src, file), 'utf8');
    expect(html).toMatch(/<meta name="viewport" content="[^"]*viewport-fit=cover/);
    expect(html).toContain(`<meta name="theme-color" content="${blue}">`);
  });
});

describe('safe edges', () => {
  it('keeps the tool tray and the footer clear of the home bar', () => {
    expect(css).toMatch(/\.plan-tray[^{]*\{[^}]*var\(--screen-edge\)/);
    expect(css).toMatch(/\.site-footer[^{]*\{[^}]*env\(safe-area-inset-bottom\)/);
  });
  it('keeps the page clear of the notch in landscape', () => {
    expect(css).toMatch(/env\(safe-area-inset-left\)/);
    expect(css).toMatch(/env\(safe-area-inset-right\)/);
  });
  it('keeps the advisor sheet clear of the home bar', () => {
    expect(css).toMatch(/\.advisor-popup[^{]*\{[^}]*bottom: var\(--sheet-gap\)[^}]*padding-bottom: var\(--dock-gap\)/);
  });
});

describe('clean-up', () => {
  it('animates the press of planner choices and filters together with their colours', () => {
    expect(css).toMatch(/\.planner-app \.choice\s*\{[^}]*transition:[^;}]*scale \.1s/);
    expect(css).toMatch(/\.site-app \.product-filters button\s*\{[^}]*transition:[^;}]*scale \.1s/);
  });
  it('turns optical sizing on for the variable font', () => {
    expect(css).toMatch(/body\s*\{[^}]*font-optical-sizing:\s*auto/);
  });
  it('lets the count in the tool tray scale', () => {
    expect(css).toMatch(/\.plan-tray-count\s*\{[^}]*display:\s*inline-block/);
  });
});
