// Feedback 22 Dec: panels float free of the header, one grey background behind every pop-up,
// and in the check before ordering you see which button you pressed.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const body = (selector) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].trim() === selector).map((m) => m[2]).join(';');

describe('panels under the header', () => {
  it('have the same space above as beside them', () => {
    const rule = body('.js .site-header :is(.search-panel, .store-panel), .js .profile-menu.is-ready .profile-panel');
    expect(rule).toMatch(/top: calc\(100% \+ 1px \+ var\(--panel-gap\)\)/);
    expect(rule).toMatch(/right: var\(--panel-gap\)/);
    expect(body('.site-header')).toMatch(/--panel-gap: 8px/);
  });
  it('the search field has a blue focus ring, not the colour of the browser', () => {
    expect(body('.search-panel .search input:focus-visible')).toMatch(/outline: 2px solid var\(--color-blue\)/);
  });
});

describe('the background behind a pop-up', () => {
  it('is one grey for the whole site', () => {
    expect(body(':root')).toMatch(/--scrim: color-mix\(in srgb, var\(--color-black\) 45%, transparent\)/);
    for (const selector of ['.popup-scrim', '.paint-backdrop', '.appointment-overlay', '.site-dialog::backdrop']) {
      expect(body(selector), selector).toMatch(/background: var\(--scrim\)/);
    }
  });
});

describe('a pressed choice in the check before ordering', () => {
  const pressed = '.check-options .tool-action[aria-pressed="true"]';
  it('gets a check mark that moves nothing', () => {
    const mark = body(`${pressed}::after`);
    expect(mark).toMatch(/content: "\\2713" \/ ""/);
    expect(mark).toMatch(/position: absolute/);
  });
  it('"Heb ik al" looks different from "In mandje"', () => {
    expect(body('.tool-action[aria-pressed="true"]')).toMatch(/background: var\(--color-blue\)/);
    const own = body('.check-options .check-own[aria-pressed="true"]');
    expect(own).toMatch(/background: var\(--color-blue-10\)/);
    expect(own).toMatch(/color: var\(--color-blue\)/);
  });
});
