// Optimisations round 3 (B10, C7): one main button per project card, the rest behind "Meer", one progress bar.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const src = resolve(process.cwd(), 'src');
const read = (f) => readFileSync(resolve(src, f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const texts = (nodes) => [...nodes].map((n) => n.textContent.trim());

async function open(profile) {
  const w = new JSDOM(read('mijn-projecten.html'), { url: 'http://localhost/mijn-projecten.html' }).window;
  w.localStorage.setItem('hubo-profile', profile);
  const { initProjectsPage } = await import(/* @vite-ignore */ resolve(src, 'js/projects-page.js'));
  await initProjectsPage({ document: w.document, data, storage: w.localStorage });
  return w.document;
}
const card = (d, id) => d.querySelector(`.project-card[data-project="${id}"]`);
const more = (c) => c.querySelector('details.project-more');
const press = (node, name) => [...node.querySelectorAll('button')].find((b) => b.textContent.trim() === name).click();

afterEach(() => vi.resetModules());

describe('B10: a calm project card', () => {
  it.each([
    ['emma', 'muur-schilderen', 'Hervat', ['Markeer als afgerond', 'Meld vastgelopen']],
    ['emma', 'rek-ophangen', 'Bekijk plan opnieuw', ['Heropen']],
    ['karim', 'badkamer-betegelen', 'Bekijk mijn klusplan', ['Toch weer verder']],
  ])('%s, %s: one button "%s", the rest behind "Meer"', async (profile, id, main, rest) => {
    const c = card(await open(profile), id);
    expect(texts(c.querySelectorAll('.project-actions > :is(a, button)'))).toEqual([main]);
    expect(more(c).open).toBe(false);
    expect(more(c).querySelector('summary').textContent.trim()).toBe('Meer');
    expect(more(c).querySelector('summary').getAttribute('aria-label')).toMatch(/^Meer, /);
    expect(texts(more(c).querySelectorAll('button'))).toEqual(rest);
  });

  it('Escape closes the menu and gives the focus back; a click beside it closes it too', async () => {
    const d = await open('emma');
    const menu = more(card(d, 'muur-schilderen'));
    menu.open = true;
    menu.querySelector('button').dispatchEvent(new d.defaultView.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(menu.open).toBe(false);
    expect(d.activeElement).toBe(menu.querySelector('summary'));
    menu.open = true;
    d.querySelector('h1').click();
    expect(menu.open).toBe(false);
  });

  it('shows one bar, also when the planner is still busy', async () => {
    const c = card(await open('emma'), 'muur-schilderen');
    expect(c.querySelectorAll('.project-bar')).toHaveLength(1);
    expect(c.querySelector('.project-progress')).toBeNull();
    expect(c.querySelector('.project-step').textContent).toBe('Planner bezig: stap 3 van 4');
  });

  it('while it asks for the reason, "Bevestig" is the only red button of the card', async () => {
    const d = await open('emma');
    press(card(d, 'muur-schilderen'), 'Meld vastgelopen');
    expect(texts(card(d, 'muur-schilderen').querySelectorAll('.btn-primary'))).toEqual(['Bevestig']);
    expect(texts(card(d, 'muur-schilderen').querySelectorAll('.project-actions > :is(a, button)'))).toEqual(['Bevestig', 'Annuleer']);
  });
});

describe('C7: photos lie down, "Nieuw project" is a narrow card', () => {
  it('the height attribute does not stretch the photo', () => {
    expect(css).toMatch(/\.project-card img \{[^}]*height: auto;[^}]*aspect-ratio: 4 \/ 3/);
  });
  it('"Nieuw project" takes one low row over the full width', () => {
    const rule = css.match(/\.project-new \{([^}]*)\}/)[1];
    expect(rule).toMatch(/grid-column: 1 \/ -1/);
    expect(parseInt(rule.match(/min-height: (\d+)px/)[1], 10)).toBeLessThanOrEqual(72);
  });
});
