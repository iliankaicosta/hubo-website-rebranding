// US-03.19: every choice question ends with "Iets anders" and a text field for your own answer.
// Contract for the text field: id "<radio name>-anders" (e.g. #antwoord3-anders), with a label, hidden until "Iets anders" is picked.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', f));

async function planner() {
  const search = '?project=muur-schilderen';
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  w.document.body.classList.add('planner-app');
  const { initPlanner } = await load('planner.js');
  initPlanner({ document: w.document, data, search });
  return w;
}

const $ = (w, selector) => w.document.querySelector(selector);
const click = (w, text) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === text).click();
const radios = (w, name) => [...w.document.querySelectorAll(`input[name="${name}"]`)];
const isHidden = (node) => !node || node.hidden || !!node.closest('[hidden]');
const pickOther = (w, name) => {
  const radio = radios(w, name).at(-1);
  radio.checked = true;
  radio.dispatchEvent(new w.Event('change'));
};
function typeOther(w, name, value) {
  const input = $(w, `#${name}-anders`);
  input.value = value;
  input.dispatchEvent(new w.Event('input'));
}
async function atStep3() {
  const w = await planner();
  click(w, 'Volgende');
  click(w, 'Volgende');
  return w;
}
async function atStep4() {
  const w = await atStep3();
  radios(w, 'antwoord3')[0].click();
  click(w, 'Volgende');
  return w;
}

describe('TC-03.19.a: "Iets anders" as the last option, text field hidden', () => {
  it('step 3 ends with the option "Iets anders"', async () => {
    const w = await atStep3();
    const last = radios(w, 'antwoord3').at(-1);
    expect(w.document.querySelector(`label[for="${last.id}"]`).textContent.trim()).toBe('Iets anders');
  });

  it('step 4 ends with the option "Iets anders"', async () => {
    const w = await atStep4();
    const last = radios(w, 'antwoord4').at(-1);
    expect(w.document.querySelector(`label[for="${last.id}"]`).textContent.trim()).toBe('Iets anders');
  });

  it('the text field exists but is hidden until "Iets anders" is chosen', async () => {
    const w = await atStep3();
    const input = $(w, '#antwoord3-anders');
    expect(input).not.toBeNull();
    expect(isHidden(input)).toBe(true);
  });

  it('choosing "Iets anders" shows a text field with a label', async () => {
    const w = await atStep3();
    pickOther(w, 'antwoord3');
    expect(isHidden($(w, '#antwoord3-anders'))).toBe(false);
    expect($(w, 'label[for="antwoord3-anders"]').textContent.trim()).not.toBe('');
  });

  it('choosing another option hides the text field again', async () => {
    const w = await atStep3();
    pickOther(w, 'antwoord3');
    const first = radios(w, 'antwoord3')[0];
    first.checked = true;
    first.dispatchEvent(new w.Event('change'));
    expect(isHidden($(w, '#antwoord3-anders'))).toBe(true);
  });
});

describe('TC-03.19.b: an empty own answer gives the error message', () => {
  it('"Iets anders" with an empty field shows the error and stays on step 3', async () => {
    const w = await atStep3();
    pickOther(w, 'antwoord3');
    click(w, 'Volgende');
    expect($(w, '.planner-main').textContent).toContain('Kies een antwoord om verder te gaan.');
    expect(radios(w, 'antwoord3').length).toBeGreaterThan(0);
    expect(radios(w, 'antwoord4').length).toBe(0);
  });

  it('a field with only spaces also counts as empty', async () => {
    const w = await atStep3();
    pickOther(w, 'antwoord3');
    typeOther(w, 'antwoord3', '   ');
    click(w, 'Volgende');
    expect(radios(w, 'antwoord4').length).toBe(0);
  });

  it('with text the question counts as answered and step 4 opens', async () => {
    const w = await atStep3();
    pickOther(w, 'antwoord3');
    typeOther(w, 'antwoord3', 'Een betonnen muur');
    click(w, 'Volgende');
    expect(radios(w, 'antwoord4').length).toBeGreaterThan(0);
  });
});

describe('TC-03.19.c: the own answer is kept and restored', () => {
  it('coming back to the question shows "Iets anders" and the text again', async () => {
    const w = await atStep3();
    pickOther(w, 'antwoord3');
    typeOther(w, 'antwoord3', 'Een betonnen muur');
    click(w, 'Volgende');
    click(w, 'Terug');
    expect(radios(w, 'antwoord3').at(-1).checked).toBe(true);
    const input = $(w, '#antwoord3-anders');
    expect(isHidden(input)).toBe(false);
    expect(input.value).toBe('Een betonnen muur');
  });

  it('the own answer is saved in the plan of the profile', async () => {
    const w = await atStep3();
    pickOther(w, 'antwoord3');
    typeOther(w, 'antwoord3', 'Een betonnen muur');
    click(w, 'Volgende');
    const stored = Object.values(w.localStorage).join('|');
    expect(stored).toContain('Een betonnen muur');
  });
});
