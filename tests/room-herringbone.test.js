// US-03.17: the room shows the chosen laying pattern.
// Contract: the floor layer div.room-planks (inside the floor face) carries data-pattern="visgraat" or "recht".
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', f));
const click = (w, text) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === text).click();
const floor = (w) => w.document.querySelector('.room-face[data-face="floor"] .room-planks');
const OPTIONS = { recht: 'Recht, evenwijdig aan de muur', visgraat: 'Schuin, in een visgraatpatroon' };

async function atPatternStep() {
  const search = '?project=laminaat-leggen';
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  w.document.body.classList.add('planner-app');
  (await load('planner.js')).initPlanner({ document: w.document, data, search });
  click(w, 'Volgende');
  click(w, 'Volgende');
  const first = w.document.querySelector('input[name="antwoord3"]');
  first.checked = true;
  first.dispatchEvent(new w.Event('change', { bubbles: true }));
  click(w, 'Volgende');
  return w;
}
function pick(w, label) {
  const radio = [...w.document.querySelectorAll('input[name="antwoord4"]')].find(
    (r) => w.document.querySelector(`label[for="${r.id}"]`)?.textContent.trim() === label
  );
  radio.checked = true;
  radio.dispatchEvent(new w.Event('change', { bubbles: true }));
}

describe('US-03.17 herringbone in the room', () => {
  it('TC-03.17.a: the floor is data-pattern="visgraat" after choosing visgraat', async () => {
    const w = await atPatternStep();
    pick(w, OPTIONS.visgraat);
    expect(floor(w)?.getAttribute('data-pattern')).toBe('visgraat');
  });

  it('TC-03.17.a: the floor is data-pattern="recht" for the straight option', async () => {
    const w = await atPatternStep();
    pick(w, OPTIONS.recht);
    expect(floor(w)?.getAttribute('data-pattern')).toBe('recht');
  });

  it('switching options changes the room at once, without reloading', async () => {
    const w = await atPatternStep();
    pick(w, OPTIONS.visgraat);
    expect(floor(w)?.getAttribute('data-pattern')).toBe('visgraat');
    pick(w, OPTIONS.recht);
    expect(floor(w)?.getAttribute('data-pattern')).toBe('recht');
    pick(w, OPTIONS.visgraat);
    expect(floor(w)?.getAttribute('data-pattern')).toBe('visgraat');
  });

  it('TC-03.17.b: the styles give herringbone its own slanted planks', () => {
    const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const rules = [...css.matchAll(/([^{}]*\[data-pattern=["']?visgraat["']?\][^{}]*)\{([^}]*)\}/g)];
    expect(rules.length, 'a rule for [data-pattern="visgraat"]').toBeGreaterThan(0);
    expect(rules.map((r) => r[2]).join(';')).toMatch(/rotate\(|skew|repeating-linear-gradient|linear-gradient\([^)]*\d+deg/);
  });
});
