// Optimisations round 3 (C4, C6, C8): clear job photos on the home page, one colour tone, one narrow bar for the room angles.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const bodies = (selector) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(/,(?![^(]*\))/).some((s) => s.trim() === selector)).map((m) => m[2]);

describe('C6: the job tiles on the home page', () => {
  it('only the bottom of the photo is darkened, behind the text', () => {
    const layer = bodies('.home-app .home-jobs-grid a::before').join('');
    expect(layer).toMatch(/linear-gradient\(to top,/);
    expect(layer).toMatch(/transparent \d+px\)/);
  });
  it('title and facts stand together at the bottom', () => {
    expect(bodies('.home-app .home-jobs-grid a').join('')).toMatch(/justify-content: flex-end/);
  });
});

describe('C8: mood photos share one colour tone', () => {
  it('the tone is a token, used by every mood photo', () => {
    expect(css).toMatch(/--photo-tone: [^;]*saturate\(/);
    for (const name of ['.job-photo', '.home-project img', '.inspire-photo', '.project-photo']) expect(bodies(name).join(''), name).toMatch(/filter: var\(--photo-tone\)/);
  });
});

describe('C4: the angles on Mijn klusplan', () => {
  it('are one narrow bar with four equal parts, on every width', () => {
    const rules = bodies('.plan-app .plan-angles');
    expect(rules).toHaveLength(1);
    expect(rules[0]).toMatch(/grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
    expect(bodies('.plan-app .plan-angles button').join('')).not.toMatch(/aspect-ratio/);
  });
});
