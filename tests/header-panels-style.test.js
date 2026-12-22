// Feedback 22 Dec: the panels under the header follow the one card style (C2): no blue border, one corner size.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const bodies = (name) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter((m) => m[1].split(/,(?![^(]*\))/).some((s) => new RegExp(`\\${name}(\\.is-open)?$`).test(s.trim())))
  .map((m) => m[2]);

describe('the panels under the header', () => {
  it.each(['.store-panel', '.profile-panel', '.search-panel'])('%s has no border, the corner of the cards and a soft shadow', (name) => {
    const all = bodies(name).join(';');
    expect(all).not.toMatch(/border: ?[1-9]/);
    expect(all).toMatch(/border-radius: var\(--card-radius\)/);
    expect([...all.matchAll(/border-radius: ([^;]+)/g)].map((m) => m[1])).toEqual(['var(--card-radius)']);
    expect(all).toMatch(/box-shadow: var\(--layer-edge\), 0 12px 32px/);
  });
});
