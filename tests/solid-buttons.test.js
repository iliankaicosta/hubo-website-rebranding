// Feedback Ilian 27 Dec: a button that stands alone is full blue; only a second button beside a main one is an outline.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const css = read('css/styles.css');
const home = new JSDOM(read('index.html')).window.document;

describe('a button that stands alone', () => {
  it('is full blue with white text, also under the mouse', () => {
    expect(css).toMatch(/\.btn-secondary\.btn-solid \{ color: var\(--color-white\); background: var\(--color-blue\); \}/);
    expect(css).toMatch(/\.btn-secondary\.btn-solid\.btn-solid:hover:not\(:disabled\) \{ background-color: var\(--color-blue\);/);
  });
  it('"Doe dit project" on the home page', () => {
    const buttons = [...home.querySelectorAll('.home-project-body a')];
    expect(buttons).toHaveLength(3);
    for (const b of buttons) expect(b.classList.contains('btn-solid')).toBe(true);
    expect(css).toMatch(/\.home-app \.home-project \.btn-secondary \{[^}]*border-radius: 8px/); // as "Start een project"
  });
  it.each([
    ['inspiratie-page.js', 'Start deze klus'], ['winkel-page.js', 'Maak een afspraak'], ['klusplan.js', 'Plan een afspraak'],
    ['klusplan.js', 'Vind je producten in de winkel'], ['producten-page.js', 'Op mijn lijst'], ['winkelmandje.js', 'Bekijk en kies'],
    ['planner.js', 'Laat je helpen in de winkel'], ['store-locator-view.js', 'Kies deze winkel'], ['in-de-winkel.js', 'Scan opnieuw'],
  ])('%s: "%s"', (file, text) => {
    const lines = read(`js/${file}`).split('\n').filter((line) => line.includes(`'${text}'`) && !line.trim().startsWith('//'));
    expect(lines.some((line) => line.includes('btn-solid') || (file === 'producten-page.js' && /buyBlock\(product, className = 'btn-secondary btn-solid'\)/.test(read(`js/${file}`))))).toBe(true);
  });
  it('the main button on a card of Mijn projecten', () => {
    expect(read('js/projects-page.js')).toContain("primary ? 'btn-primary' : 'btn-secondary btn-solid'");
  });
});

describe('the top of the home page', () => {
  it('each sentence of the title stays on one line, also on the smallest phone', () => {
    expect(css).toMatch(/\.home-app \.hero h1 \{[^}]*max-width: none;[^}]*font-size: clamp\(1\.75rem, 9vw, 3\.25rem\);[^}]*white-space: nowrap/);
  });
  it('does not name the jobs twice: each one is a big card right below', () => {
    expect(home.querySelector('.hero-chips')).toBeNull();
    expect(css).not.toContain('hero-chips');
    expect([...home.querySelectorAll('.home-jobs-grid a')].map((a) => a.dataset.job).sort()).toEqual(['badkamer-betegelen', 'laminaat-leggen', 'muur-schilderen', 'rek-ophangen']);
  });
});
