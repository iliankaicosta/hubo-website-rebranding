// Feedback 21 dec: clickable photos, a baseline that stands out, promises instead of sales talk.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const home = () => new JSDOM(read('index.html')).window.document;
const css = () => read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');

describe('clickable photos for screen readers', () => {
  it('the photo link is hidden next to the real button', () => {
    const html = readFileSync(resolve(process.cwd(), 'src/index.html'), 'utf8');
    const links = html.match(/<a[^>]*class="photo-link"[^>]*>/g);
    expect(links.length).toBeGreaterThan(0);
    for (const a of links) expect(a).toContain('aria-hidden="true"');
  });
});

describe('the baseline stands out on the home page', () => {
  it('sits large above the hero box, not inside it, and the highlighted part is marked', () => {
    const d = home();
    const base = d.querySelector('section.hero > p.hero-baseline');
    expect(base).not.toBeNull();
    expect(flat(base.textContent)).toBe('Doe-het-zelf, maar niet alleen.');
    expect(base.querySelector('.baseline-mark').textContent).toBe('niet alleen.');
    expect(d.querySelectorAll('.hero-baseline')).toHaveLength(1);
  });
  it('draws a line under "niet alleen" with an animation, not for people who ask for less motion', () => {
    expect(css()).toMatch(/@keyframes baseline-draw/);
    expect(css()).toMatch(/prefers-reduced-motion:\s*no-preference[^{]*\{[^}]*\.baseline-mark[^{]*\{[^}]*animation:\s*baseline-draw/);
  });
});

describe('promises instead of sales talk', () => {
  it('the three lines are the new promises', () => {
    expect([...home().querySelectorAll('.home-usps li')].map((li) => flat(li.textContent))).toEqual([
      'Je koopt wat je klus vraagt, niet meer',
      'Je winkel denkt al mee voor je binnenstapt',
      'Vastgelopen? Dan kijken we samen verder',
    ]);
  });
});

describe('photos that belong to a button can be clicked', () => {
  it('example projects: the photo goes where "Doe dit project" goes', () => {
    for (const card of home().querySelectorAll('.home-project')) {
      const link = card.querySelector('a.photo-link');
      expect(link.querySelector('img')).not.toBeNull();
      expect(link.getAttribute('href')).toBe(card.querySelector('.btn-secondary').getAttribute('href'));
      expect(link.getAttribute('tabindex')).toBe('-1'); // the button below is the keyboard stop
    }
  });
  it('the experts on the home page go to Winkels en advies', () => {
    const links = home().querySelectorAll('.home-experts a.photo-link');
    expect(links).toHaveLength(3);
    for (const link of links) expect(link.getAttribute('href')).toBe('winkel.html');
  });
  it('inspiratie: the photo starts the job', async () => {
    const w = new JSDOM(read('inspiratie.html'), { url: 'http://localhost/inspiratie.html' }).window;
    await (await load('inspiratie-page.js')).initInspiratiePage({ document: w.document, data });
    for (const card of w.document.querySelectorAll('.inspire-card')) {
      const link = card.querySelector('a.photo-link');
      expect(link.querySelector('img.inspire-photo')).not.toBeNull();
      expect(link.getAttribute('href')).toMatch(/klusplanner\.html\?project=/);
    }
  });
  it('winkel: the advisor photo opens the appointment window', async () => {
    const w = new JSDOM(read('winkel.html'), { url: 'http://localhost/winkel.html' }).window;
    w.Element.prototype.scrollIntoView = () => {};
    await (await load('winkel-page.js')).initWinkelPage({ document: w.document, data, storage: w.localStorage, stores });
    const photo = w.document.querySelector('.advisor-card button.advisor-photo');
    expect(photo.querySelector('img')).not.toBeNull();
    photo.click();
    expect(w.document.body.classList.contains('has-appointment')).toBe(true);
  });
});
