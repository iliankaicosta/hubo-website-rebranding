// Feedback 2026-12-18 point 6: example projects (testimonial style) replace the colour section on the home.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const doc = () => new JSDOM(read('index.html')).window.document;
const css = read('css/styles.css');

const EXPECTED = [
  { name: 'Emma', id: 'muur-schilderen', href: 'klusplanner.html?project=muur-schilderen&kleur=nachtblauw' },
  { name: 'Jeroen', id: 'laminaat-leggen', href: 'klusplanner.html?project=laminaat-leggen' },
  { name: 'Karim', id: 'badkamer-betegelen', href: 'klusplanner.html?project=badkamer-betegelen' },
];
const cards = () => {
  const c = [...doc().querySelectorAll('section.home-projects article.home-project')];
  expect(c).toHaveLength(3);
  return c;
};

describe('home example projects', () => {
  it('has a projects section with an example-projects heading', () => {
    const h = doc().querySelector('section.home-block.home-projects h2');
    expect(h?.textContent).toContain('Voorbeeldproject');
  });

  it('no longer has the colour section or its heading', () => {
    const d = doc();
    expect(d.querySelector('.home-colors, .home-colors-grid')).toBeNull();
    expect(d.body.textContent).not.toContain('Begin bij een kleur');
  });

  it('shows three cards for Emma, Jeroen and Karim', () => {
    const c = cards();
    EXPECTED.forEach((e, i) => expect(c[i].textContent).toContain(e.name));
  });

  it('each card has a photo with alt text, size and lazy loading, and the file exists', () => {
    cards().forEach((c, i) => {
      const img = c.querySelector('img');
      expect(img?.getAttribute('src')).toBe(`assets/images/photos/klaar-${EXPECTED[i].id}.jpg`);
      expect(img.getAttribute('alt')?.trim().length).toBeGreaterThan(0);
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
      expect(img.getAttribute('loading')).toBe('lazy');
      expect(existsSync(resolve(process.cwd(), 'src', img.getAttribute('src')))).toBe(true);
    });
  });

  it('each card has an h3 with the project name from the data', () => {
    cards().forEach((c, i) => {
      const p = data.projects.find((x) => x.id === EXPECTED[i].id);
      expect(c.querySelector('h3')?.textContent.trim()).toBe(p.name ?? p.title);
    });
  });

  it('each card has a short quote', () => {
    cards().forEach((c) => expect(c.querySelector('blockquote')?.textContent.trim().length).toBeGreaterThan(20));
  });

  it('each card says it is an example project of that person', () => {
    cards().forEach((c, i) => expect(c.querySelector('p.home-project-by')?.textContent).toContain(`Voorbeeldproject van ${EXPECTED[i].name}`));
  });

  it('each card shows the time and level of its project from the data', () => {
    cards().forEach((c, i) => {
      const p = data.projects.find((x) => x.id === EXPECTED[i].id);
      const meta = c.querySelector('p.home-project-meta')?.textContent ?? '';
      expect(meta).toContain(p.estimatedTime);
      expect(meta).toContain(p.level);
    });
  });

  it('each card has one "Doe dit project" link to the planner with that project', () => {
    cards().forEach((c, i) => {
      // Besides the button, the photo is clickable too (Ilian, 21 dec).
      const links = c.querySelectorAll('a:not(.photo-link)');
      expect(links).toHaveLength(1);
      expect(links[0].classList.contains('btn-secondary') || links[0].classList.contains('btn-primary')).toBe(true);
      expect(links[0].textContent).toContain('Doe dit project');
      expect(links[0].getAttribute('href')).toBe(EXPECTED[i].href);
    });
  });

  it('every link target exists as a page', () => {
    cards().forEach((c) => {
      const file = c.querySelector('a:not(.photo-link)').getAttribute('href').split('?')[0];
      expect(existsSync(resolve(process.cwd(), 'src', file))).toBe(true);
    });
  });
});

describe('home example projects styling', () => {
  const rule = (sel) => css.match(new RegExp(`(^|\\n|\\})\\s*[^{}]*${sel.replace('.', '\\.')}[^{}]*\\{[^}]*\\}`, 'g')) ?? [];
  const mediaBlock = (re) => { const i = css.search(re); return i < 0 ? '' : css.slice(i, i + 3000); };

  it('has a rule for the project cards', () => {
    expect(rule('.home-project').length).toBeGreaterThan(0);
  });

  it('stacks the cards on phones', () => {
    const all = rule('.home-projects').join('\n');
    expect(all).toMatch(/display:\s*(grid|flex)/);
    expect(all).toMatch(/grid-template-columns:\s*(1fr|minmax\(0,\s*1fr\))\s*;|flex-direction:\s*column/);
  });

  it('puts three cards side by side from 48em', () => {
    const block = mediaBlock(/@media\s*\(min-width:\s*48em\)[^{]*\{[^@]*home-project/);
    expect(block).toMatch(/home-projects[^{]*\{[^}]*grid-template-columns:\s*repeat\(3/);
  });

  it('adds no hard-coded colours or http links for the section', () => {
    const lines = css.split('\n').filter((l) => /home-project/.test(l));
    lines.forEach((l) => { expect(l).not.toMatch(/#[0-9a-fA-F]{3,8}\b/); expect(l).not.toMatch(/http:\/\//); });
  });
});
