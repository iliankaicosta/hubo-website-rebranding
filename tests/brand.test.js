import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');
const root = css.match(/:root\s*{([^}]*)}/)?.[1] ?? '';

function token(name) {
  const match = root.match(new RegExp(`--${name}\\s*:\\s*([^;]+);`));
  return match ? match[1].trim().toLowerCase() : null;
}

describe('brand tokens (brand/Brandbook_HUBO.pdf)', () => {
  it('defines the three brand colors', () => {
    expect(token('color-white')).toBe('#ffffff');
    expect(token('color-red')).toBe('#e61f3b');
    expect(token('color-blue')).toBe('#263573');
  });

  it('uses Clother Black for headings and Evert PE Variable for paragraphs', () => {
    expect(token('font-heading')).toContain('clother');
    expect(token('font-body')).toContain('evert-pe-variable');
  });

  it('applies the brand fonts and colors to the page', () => {
    expect(css).toMatch(/h1[^{]*{[^}]*var\(--font-heading\)/);
    expect(css).toMatch(/body\s*{[^}]*var\(--font-body\)/);
  });

  it('loads the Adobe Fonts kit in index.html', () => {
    const html = readFileSync(resolve(process.cwd(), 'src/index.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelector('link[rel="stylesheet"][href="https://use.typekit.net/okf7pkx.css"]')).not.toBeNull();
  });

  it('uses black as the general text color', () => {
    expect(token('color-black')).toBe('#000000');
    expect(token('color-text')).toBe('var(--color-black)');
  });

  it('ships the logo in the brand colors and shows it on the page', () => {
    const blue = readFileSync(resolve(process.cwd(), 'src/assets/images/logo-hubo.svg'), 'utf8').toLowerCase();
    const white = readFileSync(resolve(process.cwd(), 'src/assets/images/logo-hubo-white.svg'), 'utf8').toLowerCase();
    expect(blue).toContain('#263573');
    expect(blue).toContain('#e61f3b');
    expect(white).toContain('#fff');
    expect(white).toContain('#e61f3b');
    const html = readFileSync(resolve(process.cwd(), 'src/index.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    const logo = page.querySelector('header img[src="assets/images/logo-hubo.svg"]');
    expect(logo).not.toBeNull();
    expect(logo.getAttribute('alt')).toBe('HUBO');
  });
});
