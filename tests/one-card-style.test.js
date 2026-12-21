// Round 2, C2 (21 Dec): every card on the site is a white surface with one corner size and no border, on a light page.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const CARDS = ['.plan-section', '.project-card', '.inspire-card', '.product-card', '.store-card', '.advisor-card', '.specialist-card', '.specialist-stores-panel', '.klusser-note', '.home-project'];
// Parts inside a card: no box of their own, only space or a thin line between them.
const PARTS = ['.plan-card', '.tool-item', '.specialist-store-option', '.plan-tool-tile'];

const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
const shared = rules.find(({ selector }) => selector.startsWith(':is(.plan-section, .project-card'));
// Every rule for the element itself (not its children and not a state such as :hover or [aria-expanded]).
const ownRules = (name) => rules.filter((rule) => rule !== shared && rule.selector.split(/,(?![^(]*\))/).some((s) => new RegExp(`(^|\\s)\\${name}(\\.[\\w-]+)*$`).test(s.trim())));

describe('C2: one card style', () => {
  it('is written down once', () => {
    expect(shared, 'the shared card rule').toBeDefined();
    for (const name of CARDS) expect(shared.selector).toContain(name);
    expect(shared.body).toMatch(/background: var\(--card-bg\)/);
    expect(shared.body).toMatch(/border-radius: var\(--card-radius\)/);
    expect(shared.body).toMatch(/border: 0/);
    expect(css).toMatch(/--card-bg: var\(--color-white\);\s*--card-radius: 14px;/);
  });

  it.each(CARDS)('%s has no surface, corner or border of its own', (name) => {
    for (const { selector, body } of ownRules(name)) expect(body, selector).not.toMatch(/(^|[\s;])(border|border-radius|border-width|background)\s*:/);
  });

  it.each(PARTS)('%s is no box in a box', (name) => {
    for (const { selector, body } of ownRules(name)) expect(body, selector).not.toMatch(/(^|[\s;])(border|border-left)\s*:\s*[1-9]/);
  });

  it('the page behind the cards is light grey, so white cards stand out', () => {
    expect(css).toMatch(/\.has-cards \{ background: var\(--color-paper\)/);
    for (const page of ['index', 'inspiratie', 'klusplan', 'klusser', 'mijn-projecten', 'producten', 'winkel']) {
      expect(new JSDOM(read(`${page}.html`)).window.document.body.classList.contains('has-cards'), page).toBe(true);
    }
  });

  it('the cart and the walking route keep their approved look', () => {
    for (const page of ['winkelmandje', 'in-de-winkel']) expect(new JSDOM(read(`${page}.html`)).window.document.body.classList.contains('has-cards'), page).toBe(false);
  });
});
