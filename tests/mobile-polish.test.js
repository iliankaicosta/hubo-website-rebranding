// Mobile polish (feedback Ilian, 2026-12-18): home benefits in one row, planner controls under the room.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
function media(query) {
  let out = '';
  for (let i = css.indexOf(query); i !== -1; i = css.indexOf(query, i + 1)) {
    let j = css.indexOf('{', i) + 1;
    const start = j;
    for (let depth = 1; depth > 0; j++) depth += css[j] === '{' ? 1 : css[j] === '}' ? -1 : 0;
    out += css.slice(start, j - 1);
  }
  return out;
}
const everywhere = css.replace(/@media[^{]+{((?:[^{}]+{[^}]*})*)\s*}/g, '');
const rules = (block) => [...block.matchAll(/([^{}]+){([^}]*)}/g)].map(([, sel, body]) => ({ sels: sel.split(',').map((s) => s.trim()), body }));
// Last matching declaration wins, like the cascade (same specificity assumed).
function last(block, cls, prop) {
  let v = null;
  for (const r of rules(block)) {
    if (!r.sels.some((s) => s.endsWith(cls) || s.includes(cls + ' ') || s.includes(cls + ':'))) continue;
    const m = r.body.match(new RegExp('(?:^|;|\\s)' + prop + ':\\s*([^;]+)'));
    if (m) v = m[1].trim();
  }
  return v;
}

const phone = media('@media (max-width: 47.99em)');
// The planner switches to its phone layout at 899px (the existing breakpoint of the planner).
const plannerPhone = media('@media (max-width: 899px)');

describe('home benefits on phones', () => {
  it('puts the three benefits next to each other on phones', () => {
    const body = rules(phone).filter((r) => r.sels.some((s) => s.endsWith('.home-usps'))).map((r) => r.body).join(';');
    expect(body).toMatch(/flex-direction:\s*row|grid-template-columns:\s*repeat\(3/);
  });
  it('shows the icon above the text on phones', () => {
    const body = rules(phone).filter((r) => r.sels.some((s) => /\.home-usps li$/.test(s))).map((r) => r.body).join(';');
    expect(body).toMatch(/flex-direction:\s*column/);
  });
  it('uses small text for the benefits on phones', () => {
    const body = rules(phone).filter((r) => r.sels.some((s) => /\.home-usps( li)?$/.test(s))).map((r) => r.body).join(';');
    const m = body.match(/font-size:\s*([\d.]+)rem/);
    expect(m && parseFloat(m[1])).toBe(0.875); // changed 22 Dec (C9): 14 px is the smallest text on the site
  });
  it('lets the benefit list fill the width so it stays centred on phones', () => {
    const body = rules(phone).filter((r) => r.sels.some((s) => s.endsWith('.home-usps'))).map((r) => r.body).join(';');
    expect(body).toMatch(/width:\s*(100%|auto)/);
    expect(body).not.toMatch(/width:\s*fit-content/);
  });
});

describe('planner controls on phones', () => {
  // Changed 22 Dec (Ilian): less empty space. The colours stand in a row right under the room, the view button in its corner.
  it('the colours stand under the room, not over it', () => {
    // Changed 22 Dec: a row of its own after the room, so it scrolls away with the page.
    expect(last(plannerPhone, '.paint-colors', 'position')).toBe('static');
  });
  it('shows the turn buttons on the sides of the room on phones, not in the bar', () => {
    // Except while the loose options of a piece are open (:has), which would lie under them.
    const rule = rules(plannerPhone).filter((r) => r.sels.some((x) => x.endsWith('.room-turns')) && !r.sels.join().includes(':has(')).map((r) => r.body).join(';');
    expect(rule).not.toMatch(/display:\s*none|visibility:\s*hidden/);
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).toMatch(/inset:\s*0/);
    expect(rule).toMatch(/align-items:\s*center/);
    expect(rule).toMatch(/justify-content:\s*space-between/);
    expect(String(last(plannerPhone, '.room-turns', 'position'))).toBe('absolute');
  });
  it('resets the left offset of the save button on phones so it stays a small button', () => {
    expect(last(plannerPhone, '.planner-save', 'left')).toBe('auto');
  });
  // Changed 22 Dec (Ilian): the height leaves room for both sizes of step 2 on an iPhone.
  it('gives the room its own height on phones', () => {
    expect(last(plannerPhone, '.room-stage', 'height')).toBe('var(--room-full)');
    expect(css).toMatch(/--room-full: clamp\(110px, calc\(var\(--screen, 100svh\) - 486px\)/);
  });
  it('keeps the controls floating over the room on desktop', () => {
    const desk = rules(everywhere);
    for (const cls of ['.planner-view', '.room-turns', '.paint-colors']) {
      const body = desk.filter((r) => r.sels.some((x) => x.endsWith(cls))).map((r) => r.body).join(';');
      expect(body, cls).toMatch(/position:\s*absolute/);
    }
  });
});
