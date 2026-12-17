// T1: US-01.3 online link, US-01.4 "komt eraan" pages and navigation, review fixes of round 1.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const src = resolve(root, 'src');
const htmlFiles = readdirSync(src).filter((f) => f.endsWith('.html'));
const css = readFileSync(resolve(src, 'css/styles.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const SITE_URL = 'https://iliankaicosta.github.io/hubo-website-rebranding/';

const read = (file) => readFileSync(resolve(src, file), 'utf8');
const doc = (file) => new JSDOM(read(file)).window.document;

describe('US-01.3 online link', () => {
  it.each(htmlFiles)('TC-01.3.a: %s has only relative local references', (file) => {
    const d = doc(file);
    const refs = [...d.querySelectorAll('[href], [src]')].map((e) => e.getAttribute('href') ?? e.getAttribute('src'));
    for (const ref of refs) {
      if (/^(https:|mailto:|tel:|#)/.test(ref)) continue;
      expect(ref.startsWith('/'), `${file}: ${ref} starts with /`).toBe(false);
    }
  });

  it('TC-01.3.a: the stylesheet has only relative url() references', () => {
    for (const [, u] of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      expect(/^(https:|data:)/.test(u) || !u.startsWith('/'), `url(${u})`).toBe(true);
    }
  });

  it.each([...htmlFiles, 'css/styles.css', 'js/main.js'])('TC-01.3.b: %s has no http:// reference', (file) => {
    expect(read(file)).not.toMatch(/http:\/\//i);
  });

  it('TC-01.3.c: the Pages workflow publishes src and only after the tests', () => {
    const file = resolve(root, '.github/workflows/pages.yml');
    expect(existsSync(file)).toBe(true);
    const yml = readFileSync(file, 'utf8');
    expect(yml).toMatch(/npm test/);
    expect(yml).toMatch(/needs:\s*\[?\s*test/);
    expect(yml).toMatch(/upload-pages-artifact/);
    expect(yml).toMatch(/path:\s*src\b/);
    expect(yml).toMatch(/deploy-pages/);
  });

  it.each(['README.md', 'docs/NOTES.md'])('TC-01.3.d: %s contains the link to the site', (file) => {
    expect(readFileSync(resolve(root, file), 'utf8')).toContain(SITE_URL);
  });
});

describe('US-01.4 "komt eraan" pages and navigation', () => {
  it('has the pages producten.html and inspiratie.html', () => {
    expect(htmlFiles).toContain('producten.html');
    expect(htmlFiles).toContain('inspiratie.html');
  });

  it.each(htmlFiles)('TC-01.4.a: %s has no href="#" and every local link exists', (file) => {
    const d = doc(file);
    for (const a of d.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href');
      expect(href, `${file}: empty anchor`).not.toBe('#');
      if (/^(https:|mailto:|tel:)/.test(href) || href.startsWith('#')) continue;
      const target = href === './' ? 'index.html' : href.split('#')[0];
      expect(existsSync(resolve(src, target)), `${file}: ${href} does not exist`).toBe(true);
    }
  });

  it.each(htmlFiles)('TC-01.4.b: %s menu points to the five pages', (file) => {
    const links = [...doc(file).querySelectorAll('nav[aria-label="Hoofdmenu"] a')].map((a) => [
      a.textContent.trim(),
      a.getAttribute('href'),
    ]);
    expect(links).toEqual([
      ['Home', './'],
      ['Mijn projecten', 'mijn-projecten.html'], // Changed: US-03.8
      ['Inspiratie en uitleg', 'inspiratie.html'],
      ['Producten', 'producten.html'],
      ['Winkels en advies', 'winkel.html'],
    ]);
  });

  it.each(['inspiratie.html'])('TC-01.4.c: %s says it is coming and links onward', (file) => { // Changed: US-02.5, producten.html is a real page now.
    const d = doc(file);
    expect(d.querySelectorAll('h1')).toHaveLength(1);
    expect(d.querySelector('main').textContent).toMatch(/komt eraan/i);
    expect(d.querySelector('main a[href="./"]')).not.toBeNull();
    expect(d.querySelector('main a[href="klusplanner.html"]')).not.toBeNull();
  });

  it.each(htmlFiles)('TC-01.4.d: %s marks exactly its own menu item as current', (file) => {
    const current = [...doc(file).querySelectorAll('nav[aria-label="Hoofdmenu"] a[aria-current="page"]')];
    // Changed: US-03.8: klusplanner.html and klusplan.html are part of the "Mijn projecten" section.
    const own = file === 'index.html' ? './' : ['klusplanner.html', 'klusplan.html'].includes(file) ? 'mijn-projecten.html' : file;
    expect(current.map((a) => a.getAttribute('href'))).toEqual(['scan-proef.html', 'in-de-winkel.html'].includes(file) ? [] : [own]); // Changed: US-05.3 and US-05.1, these pages are deliberately not in the menu.
  });

  it('TC-01.4.e: nav and footer are the same on every page (apart from aria-current)', () => {
    const shape = (file, sel) => {
      const el = doc(file).querySelector(sel);
      el.querySelectorAll('[aria-current]').forEach((e) => e.removeAttribute('aria-current'));
      return el.outerHTML;
    };
    for (const sel of ['header.site-header', 'footer.site-footer']) {
      const first = shape(htmlFiles[0], sel);
      for (const file of htmlFiles) expect(shape(file, sel), `${file} ${sel}`).toBe(first);
    }
  });

  it.each(htmlFiles)('TC-01.4.f: %s starts with a skip link to the main content', (file) => {
    const d = doc(file);
    const first = d.body.querySelector('a[href], button');
    expect(first.getAttribute('href')).toBe('#inhoud');
    expect(first.textContent.trim()).toBe('Naar de inhoud');
    expect(d.querySelector('main#inhoud')).not.toBeNull();
  });
});

describe('Review ronde 1: footer logo and menu without JavaScript', () => {
  it.each(htmlFiles)('%s footer shows the white logo', (file) => {
    const img = doc(file).querySelector('footer.site-footer img');
    expect(img.getAttribute('src')).toBe('assets/images/logo-hubo-white.svg');
    expect(img.getAttribute('alt')).toBe('HUBO');
  });

  it('has no dead CSS rule for .on-dark .logo', () => {
    expect(css).not.toMatch(/\.on-dark\s+\.logo/);
  });

  it('hides the menu and shows the menu button only when JavaScript runs', () => {
    const rules = [...css.matchAll(/([^{}]+){([^}]*)}/g)].map(([, s, b]) => [s.trim(), b]);
    const hidesMenu = rules.filter(([s, b]) => s.split(',').some((x) => ['.menu', '.menu.is-open'].includes(x.trim())) && /display\s*:\s*none/.test(b));
    expect(hidesMenu, 'plain .menu must not be hidden').toHaveLength(0);
    expect(rules.some(([s, b]) => /\.js\s+\.menu\b/.test(s) && /display\s*:\s*none/.test(b))).toBe(true);
    const toggleBase = rules.find(([s]) => s === '.menu-toggle')[1];
    expect(toggleBase).toMatch(/display\s*:\s*none/);
    expect(rules.some(([s, b]) => /\.js\s+\.menu-toggle/.test(s) && /display\s*:\s*(block|inline-block|flex)/.test(b))).toBe(true);
  });

  it.each(htmlFiles)('%s sets the js class before the page is drawn', (file) => {
    const head = doc(file).head.innerHTML;
    expect(head).toMatch(/classList\.add\(\s*['"]js['"]\s*\)/);
  });
});
