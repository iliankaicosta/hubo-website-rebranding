// Feedback 22 Dec: the filters on Producten look like the answers at the top of a plan.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('the filters on Producten look like the answers of a plan', () => {
  const body = (selector) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].trim() === selector).map((m) => m[2]).join(';');
  it('light blue with a thin edge, normal text', () => {
    const chip = body('.site-app .product-filters button');
    expect(chip).toMatch(/background: var\(--color-blue-10\)/);
    expect(chip).toMatch(/border: 1px solid var\(--color-blue-20\)/);
    expect(chip).toMatch(/color: var\(--color-text\)/);
    expect(chip).toMatch(/font-weight: 400/);
    expect(chip).toMatch(/border-radius: 8px/);
  });
  it('the chosen filter stays clear: white on blue', () => {
    const chosen = body('.site-app .product-filters button[aria-pressed="true"]');
    expect(chosen).toMatch(/color: var\(--color-white\)/);
    expect(chosen).toMatch(/background: var\(--color-blue\)/);
  });
});
