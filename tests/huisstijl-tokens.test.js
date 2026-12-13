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
  it('TC-01.1.b: no hex or rgb colors in the CSS outside the :root block', () => {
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

  it('TC-01.1.d: every logo image on every page has alt text "HUBO"', () => {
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
