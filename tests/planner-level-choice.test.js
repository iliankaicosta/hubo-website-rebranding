// Feedback 22 dec, point 2: the levels stood on the page twice (a choice and a comparison). Now it is one row:
// each choice shows its own time and number of products.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { levelPlan } from '../src/js/planner-logic.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const css = read('css/styles.css');
async function planner(search) {
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
  initPlanner({ document: w.document, data, search });
  return w;
}
const $$ = (w, s) => [...w.document.querySelectorAll(s)];
const LEVELS = ['Beginner', 'Gemiddeld', 'Gevorderd'];

describe('one level choice', () => {
  it('names every level once, in the choice itself', async () => {
    const w = await planner('?project=muur-schilderen');
    for (const level of LEVELS) {
      expect($$(w, 'main label, main strong').filter((n) => n.textContent.trim() === level && !n.querySelector('strong')), level).toHaveLength(1);
    }
    const choices = $$(w, 'fieldset ul.level-compare > li.choice');
    expect(choices.map((li) => li.querySelector('input[type="radio"]').value)).toEqual(LEVELS);
    choices.forEach((li) => expect(li.querySelector('.level-time').textContent).toBe(levelPlan('muur-schilderen', li.dataset.level).time));
  });
  it('without a job the choices are there, without times', async () => {
    const w = await planner('');
    expect($$(w, 'ul.level-compare input[type="radio"]')).toHaveLength(3);
    expect($$(w, '.level-time')).toHaveLength(0);
  });
  it('the times follow another job, and the chosen level stays chosen', async () => {
    const w = await planner('?project=muur-schilderen');
    const radio = $$(w, 'input[name="niveau"]')[2];
    radio.click();
    const select = w.document.querySelector('#project');
    select.value = 'laminaat-leggen';
    select.dispatchEvent(new w.Event('change', { bubbles: true }));
    expect($$(w, 'input[name="niveau"]')[2]).toBe(radio);
    expect(radio.checked).toBe(true);
    expect($$(w, '.level-time').map((n) => n.textContent)).toEqual(LEVELS.map((l) => levelPlan('laminaat-leggen', l).time));
  });
  it('a screen reader hears the time with the choice', async () => {
    const w = await planner('?project=muur-schilderen');
    const radio = $$(w, 'input[name="niveau"]')[0];
    expect(w.document.getElementById(radio.getAttribute('aria-describedby')).textContent).toMatch(/uur.*producten/);
  });
  it('is a row of three on every screen, and the whole card can be tapped', () => {
    expect(css).toMatch(/\.level-compare \{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
    expect(css).not.toMatch(/\.level-compare \{ grid-template-columns: minmax\(0, 1fr\); \}/);
    expect(css).toMatch(/\.level-compare label::after \{[^}]*inset: 0/);
  });
});
