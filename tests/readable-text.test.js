// Optimisations round 3 (C9): no text under 14 px, and labels are not written in capitals.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const src = resolve(process.cwd(), 'src');
const css = readFileSync(resolve(src, 'css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim(), m[2]]);
// The map of the store is a drawing: its text is in units of the drawing and grows with it.
const onMap = (selector) => selector.includes('.store-map ');

describe('C9: text is easy to read', () => {
  it('no text is smaller than 14 px', () => {
    const small = [];
    for (const [selector, body] of rules) {
      if (onMap(selector)) continue;
      for (const [, n, unit] of body.matchAll(/font(?:-size)?:[^;]*?([\d.]+)(rem|px)\b/g)) {
        if (Number(n) * (unit === 'rem' ? 16 : 1) < 14) small.push(`${selector}: ${n}${unit}`);
      }
    }
    expect(small).toEqual([]);
  });
  it('the words on the round buttons of the 3D room fit in 56 px', () => {
    const fan = readFileSync(resolve(src, 'js/room-fan.js'), 'utf8');
    expect(fan).not.toContain("act('Verwijder'");
    expect(fan).toContain("act('Weg'");
  });
  it('no label is written in capitals', () => {
    const caps = rules.filter(([selector, body]) => /text-transform:\s*uppercase/.test(body) && !selector.includes('::first-letter')).map(([selector]) => selector);
    expect(caps).toEqual([]);
  });
  it('the scripts and pages set no small text themselves', () => {
    for (const file of [...readdirSync(resolve(src, 'js')).map((f) => `js/${f}`), ...readdirSync(src).filter((f) => f.endsWith('.html') && f !== 'scan-proef.html')]) {
      expect(readFileSync(resolve(src, file), 'utf8'), file).not.toMatch(/font-?[sS]ize['"]?\s*[:=]\s*['"]?(?:0?\.[0-7]|1[0-3]px)/);
    }
  });
});
