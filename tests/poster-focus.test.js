import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// US-02.12: the hero poster is cropped around the faces (top part of the photo), not around the apron.
const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');

describe('US-02.12 poster focus', () => {
  it('TC-02.12.a: the poster image covers its box and anchors on the faces (vertical position under 50%)', () => {
    const rules = [...css.matchAll(/([^{}]*\.hero-poster img[^{}]*)\{([^}]*)\}/g)];
    const body = rules.map((r) => r[2]).join(';');
    expect(body).toMatch(/object-fit:\s*cover/);
    const pos = body.match(/object-position:\s*([\d.]+)%\s+([\d.]+)%/);
    expect(pos, 'object-position in percentages').not.toBeNull();
    expect(Number(pos[2])).toBeLessThan(50);
  });
});
