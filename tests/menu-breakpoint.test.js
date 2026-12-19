import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/css/styles.css', 'utf8');
// Only media blocks that style the menu or header count (planner and projects grid are unrelated).
const menuBlocks = [...css.matchAll(/@media[^{]*\(min-width:\s*([\d.]+)em\)[^{]*{((?:[^{}]*{[^{}]*})*)\s*}/g)]
  .filter((m) => /\.menu|\.site-header|\.profile-toggle/.test(m[2]));
const minWidths = menuBlocks.map((m) => parseFloat(m[1]));

// Feedback 2026-12-19: the menu must collapse into the hamburger before it can split over two rows.
describe('TC-01.8: menu collapses on time', () => {
  it('has no full-menu min-width rule between 59em and 64em', () => {
    expect(minWidths.filter((w) => w >= 59 && w < 64)).toEqual([]);
  });
  it('collapses to the hamburger below 64em', () => {
    expect(css).toMatch(/@media\s*\(max-width:\s*63\.99em\)/);
    expect(css).toMatch(/@media\s*\(min-width:\s*64em\)\s*{\s*\.js \.menu-toggle\s*{\s*display:\s*none/);
  });
  it('hides the scan tile from the same breakpoint', () => {
    expect(css).toMatch(/@media\s*\(min-width:\s*64em\)\s*{\s*\.store-link-scan\s*{\s*display:\s*none/);
  });
});
