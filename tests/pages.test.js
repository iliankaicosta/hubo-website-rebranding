import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const pages = ['index', 'planner', 'klusplan', 'winkel', 'zoeken', 'winkelmodus'];

describe.each(pages)('%s.html', (name) => {
  const html = readFileSync(resolve(process.cwd(), `src/${name}.html`), 'utf8');
  const page = new DOMParser().parseFromString(html, 'text/html');

  it('has a HUBO title, a language and a viewport', () => {
    expect(page.title).toMatch(/HUBO/);
    expect(page.documentElement.lang).toBe('nl');
    expect(page.querySelector('meta[name="viewport"]')).not.toBeNull();
  });

  it('has exactly one h1 and one main', () => {
    expect(page.querySelectorAll('h1')).toHaveLength(1);
    expect(page.querySelectorAll('main#main')).toHaveLength(1);
  });

  it('uses the shared stylesheet and script', () => {
    expect(page.querySelector('link[href="css/styles.css"]')).not.toBeNull();
    expect(page.querySelector('script[type="module"][src="js/layout.js"]')).not.toBeNull();
  });

  it('has the header and footer placeholders', () => {
    expect(page.querySelector('[data-site-header]')).not.toBeNull();
    expect(page.querySelector('[data-site-footer]')).not.toBeNull();
  });

  it('gives every image an alt text', () => {
    for (const img of page.querySelectorAll('img')) expect(img.hasAttribute('alt')).toBe(true);
  });
});

describe('home page content', () => {
  const html = readFileSync(resolve(process.cwd(), 'src/index.html'), 'utf8');
  it('states the baseline and the value proposition', () => {
    expect(html).toContain('Doe-het-zelf, maar niet alleen');
    expect(html).toContain('Jouw project verdient meer dan materiaal');
  });
  it('has one main call to action in the hero (decided after consult feedback: less crowded)', () => {
    expect(html).toContain('Maak mijn plan');
    expect(html).not.toContain('Praat met mijn winkel');
  });
});

describe('brand tokens', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');
  it('defines the tokens in :root', () => {
    for (const t of ['--color-primary', '--color-accent', '--font-body', '--space-m']) expect(css).toContain(t);
  });
  it('does not hardcode hex colors outside :root', () => {
    const outside = css.replace(/:root[^{]*\{[^}]*\}/g, '');
    expect(outside.match(/#[0-9a-fA-F]{3,8}\b/g) || []).toEqual([]);
  });
});

describe('home page, premium layer', () => {
  const html = readFileSync(resolve(process.cwd(), 'src/index.html'), 'utf8');
  const page = new DOMParser().parseFromString(html, 'text/html');
  it('has a slogan marquee that screen readers skip', () => {
    const m = page.querySelector('.marquee');
    expect(m).not.toBeNull();
    expect(m.getAttribute('aria-hidden')).toBe('true');
  });
  it('loads the effects script', () => {
    expect(page.querySelector('script[type="module"][src="js/effects.js"]')).not.toBeNull();
  });
});

describe('home hero: one clear action', () => {
  const html = readFileSync(resolve(process.cwd(), 'src/index.html'), 'utf8');
  const page = new DOMParser().parseFromString(html, 'text/html');
  it('has a prompt to describe your project that leads to the planner', () => {
    const form = page.querySelector('form#project-prompt');
    expect(form).not.toBeNull();
    expect(form.getAttribute('action')).toBe('planner.html');
    const ta = form.querySelector('textarea[name="beschrijving"]');
    expect(ta).not.toBeNull();
    expect(page.querySelector(`label[for="${ta.id}"]`)).not.toBeNull();
  });
  it('keeps the product search out of the hero (it lives in the header)', () => {
    expect(page.querySelector('.hero .big-search')).toBeNull();
    expect(page.querySelector('.float-card')).toBeNull();
  });
});

describe('mobile margins and marquee', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');
  it('.section only sets vertical padding, so .container keeps its side margin', () => {
    const rule = css.match(/\n\.section\s*\{([^}]*)\}/)[1];
    expect(rule).not.toMatch(/padding:\s*[^;]*\s0\s*;/);
    expect(rule).toMatch(/padding-block/);
  });
  it('marquee text is solid, not outlined', () => {
    expect(css).not.toMatch(/text-stroke/);
  });
});

describe('square corners', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');
  it('uses square corners everywhere, except the phone mock-up that shows a real device', () => {
    const rules = css.split('}').filter((r) => /border-radius\s*:/.test(r) && !/\.phone\b/.test(r.split('{')[0]));
    const bad = rules.flatMap((r) => [...r.matchAll(/border-radius\s*:\s*([^;]+)/g)].map((m) => m[1].trim()))
      .filter((v) => !/^(0|0px|var\(--radius-[sml]\))$/.test(v));
    expect(bad).toEqual([]);
  });
  it('sets the radius tokens to 0', () => {
    for (const t of ['--radius-s', '--radius-m', '--radius-l']) expect(css).toMatch(new RegExp(`${t}:\\s*0;`));
  });
});

describe('audit fixes', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');
  const pagesList = ['index', 'planner', 'klusplan', 'winkel', 'zoeken', 'winkelmodus'];
  const doc = (n) => new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), `src/${n}.html`), 'utf8'), 'text/html');
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const token = (name, scope = ':root {') => css.slice(css.indexOf(scope)).match(new RegExp(`${name}:\\s*(#[0-9a-f]{6})`))[1];

  it('white text on the primary colour is readable (4.5:1) in both themes', () => {
    expect(contrast('#ffffff', token('--color-primary'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', token('--color-primary', ":root[data-theme='light']"))).toBeGreaterThanOrEqual(4.5);
  });
  it('footer note is readable: not drawn in the line colour', () => {
    expect(css).not.toMatch(/\.footer-note\s*\{[^}]*var\(--color-line\)/);
  });
  it('every page has a meta description', () => {
    for (const n of pagesList) expect(doc(n).querySelector('meta[name="description"]'), n).not.toBeNull();
  });
  it('home title says what HUBO is', () => {
    expect(doc('index').title).toMatch(/Doe-het-zelf/);
  });
  it('the project prompt cannot be sent empty', () => {
    expect(doc('index').querySelector('#beschrijving').hasAttribute('required')).toBe(true);
  });
  it('tap targets are at least 44px', () => {
    expect(css).toMatch(/\.chip\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.theme-btn\s*\{[^}]*flex:\s*none/);
    expect(css).toMatch(/\.check-row\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.site-footer a[^{]*\{[^}]*min-height:\s*44px/);
  });
  it('loads Inter from our own files', () => {
    const files = [...css.matchAll(/url\('\.\.\/assets\/fonts\/([^']+)'\)/g)].map((m) => m[1]);
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const f of files) expect(existsSync(resolve(process.cwd(), 'src/assets/fonts', f)), f).toBe(true);
  });
  it('menu and footer have a plain-link fallback without JavaScript', () => {
    for (const n of pagesList) {
      expect(doc(n).querySelector('[data-site-header] noscript a[href="index.html"]'), n).not.toBeNull();
      expect(doc(n).querySelector('[data-site-footer] noscript'), n).not.toBeNull();
    }
  });
});
