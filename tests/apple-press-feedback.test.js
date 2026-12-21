// Apple-design round 1 (21 Dec 2026): instant press feedback, no sticky hover on touch screens.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// Removes every `@media (hover: hover) { ... }` block, however deeply it sits.
function withoutHoverMedia(text) {
  let out = text;
  for (let i = out.indexOf('@media (hover: hover)'); i !== -1; i = out.indexOf('@media (hover: hover)')) {
    let j = out.indexOf('{', i) + 1;
    for (let depth = 1; depth > 0; j++) depth += out[j] === '{' ? 1 : out[j] === '}' ? -1 : 0;
    out = out.slice(0, i) + out.slice(j);
  }
  return out;
}

describe('press feedback', () => {
  it('puts every :hover rule inside @media (hover: hover)', () => {
    expect(withoutHoverMedia(css)).not.toMatch(/:hover/);
  });

  it('scales buttons, chips, tiles and cards to 0.97 while pressed', () => {
    const rule = css.match(/([^{}]*:active[^{}]*)\{([^}]*)\}/);
    expect(rule, 'an :active rule').toBeTruthy();
    expect(rule[2]).toMatch(/scale:\s*0?\.97/);
    expect(rule[2]).not.toMatch(/transform/); // a separate property, so it never replaces a control's own transform
    for (const sel of ['button', '.btn-start', '.choice', '.product-card', '.plan-tool-tile', '.specialist-card']) {
      expect(rule[1], sel).toContain(sel);
    }
  });

  it('animates the press in about 100 ms', () => {
    expect(css).toMatch(/transition:\s*scale\s*\.1s/);
  });

  it('removes the 300 ms tap delay with touch-action: manipulation', () => {
    expect(css).toMatch(/:where\([^)]*button[^)]*\)[^{]*\{[^}]*touch-action:\s*manipulation/);
  });

  it('skips the press scale for people who asked for less motion', () => {
    const idx = css.indexOf(':active');
    const before = css.slice(0, idx);
    expect(before.lastIndexOf('@media (prefers-reduced-motion: no-preference)')).toBeGreaterThan(before.lastIndexOf('}\n'));
  });
});
