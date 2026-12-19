// Feedback Ilian, 2026-12-16: the job of the active profile is fixed in step 1, and the footer is finished.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', f));

async function planner(search, profile) {
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  const { initPlanner } = await load('planner.js');
  initPlanner({ document: w.document, data, search });
  return w;
}
const select = (w) => w.document.querySelector('select#project');
const picker = (w) => select(w).closest('.field');
const choose = async (w, id) => {
  const { initProfileMenu } = await load('profile-menu.js');
  initProfileMenu(w.document, w.localStorage, data);
  w.document.querySelector(`header button[data-profile="${id}"]`).click();
};

describe('the planner takes the job from the active profile', () => {
  it.each([['emma', 'muur-schilderen'], ['jeroen', 'laminaat-leggen'], ['karim', 'badkamer-betegelen']])('%s opens the planner without text and gets %s', async (id, project) => {
    const w = await planner('', id);
    expect(select(w).value).toBe(project);
    expect(picker(w).hidden).toBe(true);
    expect(w.document.querySelector('.klus-card').textContent).toContain(data.profiles.find((p) => p.id === id).klus);
  });

  it('without a profile the visitor still chooses', async () => {
    const w = await planner('', null);
    expect(select(w).value).toBe('');
    expect(picker(w).hidden).toBe(false);
  });

  it('?project= wins over the job of the profile', async () => {
    const w = await planner('?project=rek-ophangen', 'emma');
    expect(select(w).value).toBe('rek-ophangen');
    expect(w.document.querySelector('.klus-card')).toBeNull();
  });

  it('typed text wins over the job of the profile', async () => {
    const w = await planner('?klus=' + encodeURIComponent('nieuw laminaat in mijn living'), 'emma');
    expect(select(w).value).toBe('laminaat-leggen');
  });

  it('choosing a profile while step 1 is open fills in the job', async () => {
    const w = await planner('', null);
    await choose(w, 'karim');
    expect(select(w).value).toBe('badkamer-betegelen');
    expect(picker(w).hidden).toBe(true);
    expect(w.document.querySelectorAll('.planner')).toHaveLength(1);
  });

  it('choosing a profile does not replace typed text', async () => {
    const w = await planner('?klus=' + encodeURIComponent('nieuw laminaat in mijn living'), null);
    await choose(w, 'karim');
    expect(select(w).value).toBe('laminaat-leggen');
  });

  it('the advisor does not ask to choose a job that is already set', async () => {
    const w = await planner('', 'emma');
    expect(w.document.querySelector('.advisor-bubble').textContent).not.toContain('Kies je project');
    const free = await planner('', null);
    expect(free.document.querySelector('.advisor-bubble').textContent).toContain('Kies je project');
  });

  it('the intro of the page does not ask to choose a project', () => {
    expect(read('klusplanner.html')).not.toContain('Kies je project en beantwoord');
  });
});

describe('the footer is finished', () => {
  const pages = ['index.html', 'inspiratie.html', 'klusplan.html', 'klusplanner.html', 'mijn-projecten.html', 'producten.html', 'scan-proef.html', 'winkel.html'];
  const footer = (file) => new JSDOM(read(file)).window.document.querySelector('footer.site-footer');

  it.each(pages)('%s has logo, baseline, links, store and copyright', (file) => {
    const f = footer(file);
    expect(f.querySelector('img[alt="HUBO"]')).not.toBeNull();
    expect(f.textContent).toContain('Doe-het-zelf, maar niet alleen.');
    const hrefs = [...f.querySelectorAll('nav a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['klusplanner.html', 'mijn-projecten.html', 'inspiratie.html', 'producten.html', 'winkel.html']);
    expect(f.querySelector('p.footer-store a').getAttribute('href')).toBe('winkel.html');
    expect(f.textContent).toContain('Alle rechten voorbehouden.');
  });

  it('shows the address of the chosen store instead of a fixed one', async () => {
    const { initFooterStore } = await import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/footer-store.js'));
    const stores = JSON.parse(read('data/stores.json'));
    const data = JSON.parse(read('data/mockdata.json'));
    const w = new JSDOM(read('index.html'), { url: 'http://localhost/index.html' }).window;
    w.localStorage.setItem('hubo-winkel:gast', 'aalst');
    initFooterStore(w.document, w.localStorage, data, stores);
    expect(w.document.querySelector('footer p.footer-store').textContent).toContain('Albrechtlaan 50');
  });

  it('is identical on every page', () => {
    const all = pages.map((p) => footer(p).outerHTML);
    expect(new Set(all).size).toBe(1);
  });

  it('puts the columns next to each other on a wide screen', () => {
    expect(read('css/styles.css')).toMatch(/@media \(min-width: 48em\)\s*{\s*\.footer-grid\s*{[^}]*grid-template-columns/);
  });
});
