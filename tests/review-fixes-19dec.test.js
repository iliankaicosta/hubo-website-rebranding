// Review fixes of 19 Dec: crash on missing products, focus, pattern, aria, list refresh.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', f));
afterEach(() => vi.resetModules());

const plan = { project: 'badkamer-betegelen', width: 300, height: 250, answer3: '', answer4: '', level: 'Beginner' };

describe('1. cart panel without product data', () => {
  it('still opens when data has no products and a plan is saved', async () => {
    const w = new JSDOM(read('index.html'), { url: 'http://localhost/index.html' }).window;
    w.localStorage.setItem('hubo-profile', 'karim');
    w.localStorage.setItem('hubo-plan:karim', JSON.stringify(plan));
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, { profiles: [] });
    w.document.querySelector('.store-toggle').click();
    expect(w.document.getElementById('store-panel').classList.contains('is-open')).toBe(true);
  });
});

describe('7. list refreshes on a profile switch', () => {
  it('rebuilds the list while the panel is open', async () => {
    const w = new JSDOM(read('index.html'), { url: 'http://localhost/index.html' }).window;
    w.localStorage.setItem('hubo-profile', 'karim');
    w.localStorage.setItem('hubo-plan:karim', JSON.stringify(plan));
    (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data);
    w.document.querySelector('.store-toggle').click();
    expect(w.document.querySelector('#store-panel .store-list')).not.toBeNull();
    w.localStorage.setItem('hubo-profile', 'emma'); // emma has no plan
    w.document.querySelector('button[data-profile="emma"]').click();
    expect(w.document.querySelector('#store-panel .store-list')).toBeNull();
    expect(w.document.querySelector('#store-panel .store-empty')).not.toBeNull();
  });
});

const $ = (w, s) => w.document.querySelector(s);
const click = (w, text) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === text).click();
const radios = (w, name) => [...w.document.querySelectorAll(`input[name="${name}"]`)];
async function planner(project = 'muur-schilderen') {
  const search = `?project=${project}`;
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  w.document.body.classList.add('planner-app');
  (await load('planner.js')).initPlanner({ document: w.document, data, search });
  return w;
}
const pickOther = (w, name) => {
  const radio = radios(w, name).at(-1);
  radio.checked = true;
  radio.dispatchEvent(new w.Event('change'));
};

describe('2, 6. "Iets anders" field', () => {
  it('does not take focus when chosen', async () => {
    const w = await planner();
    click(w, 'Volgende');
    click(w, 'Volgende');
    pickOther(w, 'antwoord3');
    expect(w.document.activeElement).not.toBe($(w, '#antwoord3-anders'));
  });

  it('is marked invalid and described by the error when empty, cleared once filled', async () => {
    const w = await planner();
    click(w, 'Volgende');
    click(w, 'Volgende');
    pickOther(w, 'antwoord3');
    click(w, 'Volgende');
    const field = $(w, '#antwoord3-anders');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    const alert = w.document.getElementById(field.getAttribute('aria-describedby'));
    expect(alert?.getAttribute('role')).toBe('alert');
    field.value = 'iets';
    field.dispatchEvent(new w.Event('input'));
    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(field.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('3, 4. laying pattern', () => {
  it('keeps the herringbone layer when the same pattern is set twice', async () => {
    const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html' }).window;
    const { createRoomPanel } = await load('panel.js');
    const panel = createRoomPanel(w.document, { onColor() {}, onScanned() {} });
    panel.update(400, 300, 'laminaat-leggen');
    panel.setPattern('visgraat');
    const first = panel.element.querySelector('.plank-herring');
    panel.setPattern('visgraat');
    expect(first).not.toBeNull();
    expect(panel.element.querySelector('.plank-herring')).toBe(first);
  });

  it('a free answer containing "visgraat" does not switch the pattern', async () => {
    const w = await planner('laminaat-leggen');
    click(w, 'Volgende');
    click(w, 'Volgende');
    radios(w, 'antwoord3')[0].click();
    click(w, 'Volgende');
    pickOther(w, 'antwoord4');
    const input = $(w, '#antwoord4-anders');
    input.value = 'geen visgraat';
    input.dispatchEvent(new w.Event('input'));
    expect($(w, '[data-pattern]').getAttribute('data-pattern')).toBe('recht');
  });
});

describe('5, 8. css tokens', () => {
  const css = read('css/styles.css');
  it('uses an existing token for the other-answer focus ring', () => {
    expect(css).not.toContain('--color-focus');
  });
  it('has no separate bracket color token', () => {
    expect(css).not.toContain('--color-room-bracket');
  });
});
