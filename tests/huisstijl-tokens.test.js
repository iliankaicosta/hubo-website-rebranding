import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const src = resolve(process.cwd(), 'src');
const cssFiles = readdirSync(resolve(src, 'css')).filter((f) => f.endsWith('.css'));
const htmlFiles = readdirSync(src).filter((f) => f.endsWith('.html'));

function stripRoot(css) {
  return css.replace(/:root\s*{[^}]*}/g, '');
}

describe('US-01.1 huisstijl in tokens', () => {
  it('TC-01.1.b / TC-01.6.c: no hex or rgb colors in the CSS outside the :root block', () => {
    expect(cssFiles.length).toBeGreaterThan(0);
    for (const file of cssFiles) {
      const css = readFileSync(resolve(src, 'css', file), 'utf8');
      const outside = stripRoot(css).replace(/\/\*[\s\S]*?\*\//g, '');
      expect(outside, `${file} has a hex color`).not.toMatch(/#[0-9a-fA-F]{3,8}\b(?![\w-]*\s*{)/);
      expect(outside, `${file} has an rgb color`).not.toMatch(/rgba?\(/i);
    }
  });

  it('criterium 3: a .on-dark class gives a blue background and the footer shows the white logo', () => {
    const css = readFileSync(resolve(src, 'css/styles.css'), 'utf8');
    const rule = css.match(/\.on-dark\s*{([^}]*)}/)?.[1] ?? '';
    expect(rule).toMatch(/background(-color)?\s*:\s*var\(--color-blue\)/);
    for (const file of readdirSync(src).filter((f) => f.endsWith('.html'))) {
      const page = new DOMParser().parseFromString(readFileSync(resolve(src, file), 'utf8'), 'text/html');
      const img = page.querySelector('footer.on-dark img');
      expect(img?.getAttribute('src'), `${file} footer logo`).toBe('assets/images/logo-hubo-white.svg');
    }
  });

  it('TC-01.1.d / TC-01.6.b: every logo image on every page has alt text "HUBO"', () => {
    expect(htmlFiles.length).toBeGreaterThan(0);
    for (const file of htmlFiles) {
      const html = readFileSync(resolve(src, file), 'utf8');
      const page = new DOMParser().parseFromString(html, 'text/html');
      const logos = [...page.querySelectorAll('img')].filter((i) =>
        /logo/i.test(i.getAttribute('src') ?? '')
      );
      expect(logos.length, `${file} has no logo`).toBeGreaterThan(0);
      for (const img of logos) expect(img.getAttribute('alt')).toBe('HUBO');
    }
  });
});

describe('US-01.6 huisstijl uitbreiden: blauwtinten en echt logo', () => {
  const css = readFileSync(resolve(src, 'css/styles.css'), 'utf8');
  const rootBlock = css.match(/:root\s*{([^}]*)}/)?.[1] ?? '';

  it('TC-01.6.a: :root defines --color-blue-10 as #e9ebf3 and --color-blue-20 as #d3d7e7', () => {
    expect(rootBlock).toMatch(/--color-blue-10\s*:\s*#e9ebf3\s*;/i);
    expect(rootBlock).toMatch(/--color-blue-20\s*:\s*#d3d7e7\s*;/i);
  });

  it('the blue tints are only used for backgrounds and borders, never for text color', () => {
    const outside = stripRoot(css).replace(/\/\*[\s\S]*?\*\//g, '');
    const uses = [...outside.matchAll(/([\w-]+)\s*:\s*([^;{}]*var\(--color-blue-(?:10|20)\)[^;{}]*)/g)];
    for (const [, property] of uses) {
      expect(property, `--color-blue-10/20 used in "${property}"`).toMatch(/^(background(-color)?|border(-[a-z]+)*)$/);
    }
  });

  describe.each(['logo-hubo.svg', 'logo-hubo-white.svg'])('%s', (file) => {
    const svg = readFileSync(resolve(src, 'assets/images', file), 'utf8');

    it('has no editor metadata, comments or XML declaration', () => {
      expect(svg).not.toMatch(/<\?xml/i);
      expect(svg).not.toMatch(/xmlns:c2pa/i);
      expect(svg).not.toMatch(/data-name=/i);
      expect(svg).not.toMatch(/id="Layer_1"/);
      expect(svg).not.toMatch(/<metadata/i);
      expect(svg).not.toMatch(/<!--/);
      expect(svg).not.toMatch(/sodipodi|inkscape/i);
    });

    it('keeps its viewBox and brand colors (red U plus blue or white letters)', () => {
      expect(svg).toMatch(/viewBox="[^"]+"/);
      expect(svg).toMatch(/#e61f3b/i);
      const letters = file.includes('white') ? /#fff(fff)?\b|\bwhite\b/i : /#263573/i;
      expect(svg).toMatch(letters);
    });
  });

  describe('criterium 3: contrast rules from the brandbook', () => {
    const css = readFileSync(resolve(src, 'css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    // Merge declarations per single selector, so a shared rule like ".a, .b { ... }" counts for each.
    const bySelector = new Map();
    for (const [, selectors, body] of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
      for (const selector of selectors.split(',').map((x) => x.trim())) {
        bySelector.set(selector, `${bySelector.get(selector) ?? ''};${body}`);
      }
    }
    const rules = [...bySelector].map(([selector, body]) => ({
      selector,
      body,
      decl: (prop) => [...body.matchAll(new RegExp(`(?:^|;|\\s)${prop}\\s*:\\s*([^;]+)`, 'g'))].pop()?.[1].trim() ?? '',
    }));
    const isRed = (v) => /--color-(red|accent)\b/.test(v);
    const isBlue = (v) => /--color-blue\b(?!-)/.test(v);
    const isWhite = (v) => /--color-white\b/.test(v);

    it('never sets red text on a blue background', () => {
      for (const r of rules) {
        const redText = isRed(r.decl('color'));
        expect(redText && isBlue(r.decl('background')), `${r.selector} has red text on blue`).toBe(false);
        expect(redText && /^\.on-dark\b/.test(r.selector), `${r.selector} has red text on the dark footer`).toBe(false);
      }
    });

    it('uses white text on red only when it is large (>= 1.125rem) and bold (>= 700)', () => {
      const onRed = rules.filter((r) => isRed(r.decl('background')) && isWhite(r.decl('color')));
      expect(onRed.length).toBeGreaterThan(0);
      for (const r of onRed) {
        const size = parseFloat(r.decl('font-size'));
        expect(r.decl('font-size'), `${r.selector} needs a rem font-size`).toMatch(/rem$/);
        expect(size, `${r.selector} is too small for white on red`).toBeGreaterThanOrEqual(1.125);
        expect(Number(r.decl('font-weight')), `${r.selector} is not bold enough`).toBeGreaterThanOrEqual(700);
      }
    });
  });
});
