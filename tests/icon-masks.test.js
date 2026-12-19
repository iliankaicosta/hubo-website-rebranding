import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');

// Every icon mask is an inline SVG data URI. A bulk replace once gave all of them the same chevron.
const masks = [...css.matchAll(/^(.*?)mask(?:-image)?:\s*url\("(data:image\/svg\+xml[^"]+)"\)/gm)].map((m) => ({
  selector: m[1].trim().slice(0, 60),
  uri: m[2]
}));

describe('icon masks in the stylesheet', () => {
  it('has the icon masks', () => {
    expect(masks.length).toBeGreaterThan(10);
  });

  it('gives different icons to different selectors', () => {
    const bySvg = new Map();
    for (const { selector, uri } of masks) bySvg.set(uri, [...(bySvg.get(uri) ?? []), selector]);
    const shared = [...bySvg.values()].filter((selectors) => selectors.length > 3);
    expect(shared, 'more than three selectors share one icon').toEqual([]);
  });
});
