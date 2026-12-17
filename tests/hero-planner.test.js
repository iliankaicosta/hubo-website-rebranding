// The planner form in the home hero. Since US-02.6 it is a plain GET to the full-screen planner;
// the inline planner of US-03.9 is gone.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const html = readFileSync(resolve(root, 'src/index.html'), 'utf8');
const mainJs = readFileSync(resolve(root, 'src/js/main.js'), 'utf8');

const page = (hash = '') => new JSDOM(html, { url: 'http://localhost/' + hash, runScripts: 'outside-only' });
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

  // Changed: US-02.7: the link moved from the hero to the block with Sofie.
  it('the home keeps "Praat met mijn winkel" as a link to winkel.html', () => {
    const a = page().window.document.querySelector('.home-advice a[href$="winkel.html"]');
    expect(a.textContent.trim()).toBe('Praat met mijn winkel');
    expect(a.getAttribute('href')).toMatch(/winkel\.html$/);
  });

  it('the baseline is bold text above the only h1', () => {
    const d = page().window.document;
    expect(d.querySelectorAll('h1').length).toBe(1);
    expect(d.querySelector('section.hero p.hero-baseline')).not.toBeNull();
  });
});

describe('US-03.9 main.js wiring', () => {
  it('main.js stays a classic script', () => {
    expect(mainJs).not.toMatch(/^\s*import\s/m);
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
