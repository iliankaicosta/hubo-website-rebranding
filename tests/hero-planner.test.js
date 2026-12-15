// US-03.9 part 1: the planner form in the hero (src/index.html + src/js/hero-planner.js).
//
// Conventions (the build must follow these):
// - index.html hero: <p class="hero-baseline">, the only h1, <p class="hero-sub">, and
//   <form class="hero-planner" action="klusplanner.html" method="get"> with a labelled
//   <textarea name="klus"> and a submit button "Maak mijn plan". Link "Praat met mijn winkel" stays.
// - src/js/hero-planner.js exports initHeroPlanner({ document, data }). On submit of
//   form.hero-planner it calls preventDefault, replaces the form by the planner (rendered by
//   initPlanner with container inside .hero), keeps the textarea text as the "Jouw klus" card
//   and sets location.hash to "#stap-1". Everything happens synchronously inside the submit.
// - Without usable data (no projects) the form is left alone: no preventDefault, plain GET.
// - main.js stays a classic script (no static import) and loads hero-planner.js dynamically.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const html = readFileSync(resolve(root, 'src/index.html'), 'utf8');
const mainJs = readFileSync(resolve(root, 'src/js/main.js'), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));

const page = (hash = '') => new JSDOM(html, { url: 'http://localhost/' + hash, runScripts: 'outside-only' });
const text = (w) => w.document.body.textContent.replace(/\s+/g, ' ');
const heroModule = () => import(/* @vite-ignore */ resolve(root, 'src/js/hero-planner.js'));

async function started({ hash = '', klus = 'ik wil mijn slaapkamer schilderen', initData = data } = {}) {
  const dom = page(hash);
  const { initHeroPlanner } = await heroModule();
  await initHeroPlanner({ document: dom.window.document, data: initData });
  const form = dom.window.document.querySelector('form.hero-planner');
  form.querySelector('textarea').value = klus;
  const event = new dom.window.Event('submit', { bubbles: true, cancelable: true });
  form.dispatchEvent(event);
  return { w: dom.window, event };
}

describe('US-03.9 hero markup', () => {
  it('TC-03.9.c: the form is a plain GET to klusplanner.html, so it works without JavaScript', () => {
    const form = page().window.document.querySelector('section.hero form.hero-planner');
    expect(form).not.toBeNull();
    expect(form.getAttribute('action')).toMatch(/(^|\/)klusplanner\.html$/);
    expect((form.getAttribute('method') || '').toLowerCase()).toBe('get');
    expect(form.querySelector('textarea[name="klus"]')).not.toBeNull();
    const submit = form.querySelector('button[type="submit"], input[type="submit"]');
    expect((submit.textContent || submit.value).trim()).toBe('Maak mijn plan');
  });

  it('the textarea has a label and the placeholder example', () => {
    const area = page().window.document.querySelector('form.hero-planner textarea');
    expect(area.labels.length).toBeGreaterThan(0);
    expect(area.labels[0].textContent.trim()).not.toBe('');
    expect(area.getAttribute('placeholder')).toBe('Bijvoorbeeld: ik wil mijn woonkamer schilderen…');
  });

  it('the hero keeps "Praat met mijn winkel" as a link to winkel.html', () => {
    const a = page().window.document.querySelector('section.hero a.btn-secondary');
    expect(a.textContent.trim()).toBe('Praat met mijn winkel');
    expect(a.getAttribute('href')).toMatch(/winkel\.html$/);
  });

  it('the baseline is bold text above the only h1', () => {
    const d = page().window.document;
    expect(d.querySelectorAll('h1').length).toBe(1);
    expect(d.querySelector('section.hero p.hero-baseline')).not.toBeNull();
  });
});

describe('US-03.9 hero planner behaviour', () => {
  it('TC-03.9.a: submit does not navigate, the planner appears in the hero and the URL gets #stap-1', async () => {
    const { w, event } = await started();
    expect(event.defaultPrevented).toBe(true);
    expect(w.location.hash).toBe('#stap-1');
    expect(w.location.pathname).toBe('/');
    expect(w.document.querySelector('section.hero .planner')).not.toBeNull();
    expect(text(w)).toMatch(/stap 1 van 4/i);
  });

  it('the start form is replaced by the planner (only one planner on the page)', async () => {
    const { w } = await started();
    expect(w.document.querySelector('form.hero-planner')).toBeNull();
    expect(w.document.querySelectorAll('.planner').length).toBe(1);
    expect(w.document.querySelectorAll('h1').length).toBe(1);
  });

  it('the typed text is remembered and shown as "Jouw klus"', async () => {
    const { w } = await started({ klus: 'nieuwe kleur voor mijn slaapkamer' });
    expect(text(w)).toMatch(/Jouw klus/);
    expect(text(w)).toContain('nieuwe kleur voor mijn slaapkamer');
  });

  it('the planner in the hero moves on with Volgende and sets #stap-2', async () => {
    const { w } = await started();
    w.document.querySelector('.planner select').value = 'muur-schilderen';
    w.document.querySelector('.planner select').dispatchEvent(new w.Event('change', { bubbles: true }));
    [...w.document.querySelectorAll('.planner button')].find((b) => b.textContent.trim() === 'Volgende').click();
    expect(text(w)).toMatch(/stap 2 van 4/i);
    expect(w.location.hash).toBe('#stap-2');
  });

  it('loading the home with #stap-2 and no answers still shows the start form, and starting gives step 1', async () => {
    const { w } = await started({ hash: '#stap-2' });
    expect(w.location.hash).toBe('#stap-1');
    expect(text(w)).toMatch(/stap 1 van 4/i);
  });

  it('without projects in the data the form is left alone: plain GET, no preventDefault', async () => {
    const { w, event } = await started({ initData: { profiles: [] } });
    expect(event.defaultPrevented).toBe(false);
    expect(w.document.querySelector('form.hero-planner')).not.toBeNull();
    expect(w.location.hash).toBe('');
  });

  it('with no data at all initHeroPlanner does not throw and the form stays a plain GET', async () => {
    const { w, event } = await started({ initData: null });
    expect(event.defaultPrevented).toBe(false);
    expect(w.document.querySelector('form.hero-planner')).not.toBeNull();
  });
});

describe('US-03.9 main.js wiring', () => {
  it('main.js stays a classic script and loads hero-planner.js with a dynamic import', () => {
    expect(mainJs).not.toMatch(/^\s*import\s/m);
    expect(mainJs).toMatch(/import\(\s*['"]\.\/hero-planner\.js['"]\s*\)/);
  });

  it('if the module cannot start (JS error), submit is not prevented so the browser does a GET', () => {
    const dom = page();
    dom.window.eval(mainJs);
    dom.window.document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
    const form = dom.window.document.querySelector('form.hero-planner');
    expect(form).not.toBeNull();
    const event = new dom.window.Event('submit', { bubbles: true, cancelable: true });
    form.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });
});
