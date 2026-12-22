// Feedback Ilian, 2026-12-16: flat paint only, a profile switch resumes that profile's job, compact sizes under the room on phones.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', f));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');

async function planner(profile = 'emma') {
  const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html' }).window;
  w.localStorage.setItem('hubo-profile', profile);
  const { initProfileMenu } = await load('profile-menu.js');
  initProfileMenu(w.document, w.localStorage, data);
  const { initPlanner } = await load('planner.js');
  initPlanner({ document: w.document, data, search: '' });
  return w;
}
const click = (w, text) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === text).click();
const switchTo = (w, id) => w.document.querySelector(`header button[data-profile="${id}"]`).click();
const project = (w) => w.document.querySelector('select#project')?.value;

describe('1. paint is flat, without a toggle', () => {
  it('shows colours but no Vlak / Met textuur switch', async () => {
    const w = await planner();
    click(w, 'Volgende');
    expect(w.document.querySelector('.room-panel .paint-colors')).not.toBeNull();
    expect(w.document.querySelector('.paint-switch')).toBeNull();
    expect(w.document.body.textContent).not.toContain('Met textuur');
    expect(w.document.querySelector('.room-panel[data-style="textuur"]')).toBeNull();
    expect(w.document.querySelector('.paint-filter')).toBeNull();
  });
});

describe('2. switching profile in the middle of the planner', () => {
  it('goes to the start with the job of a profile that has no work yet', async () => {
    const w = await planner();
    click(w, 'Volgende');
    click(w, 'Volgende');
    switchTo(w, 'karim');
    expect(w.location.hash).toBe('#stap-1');
    expect(project(w)).toBe('badkamer-betegelen');
    expect(w.document.querySelectorAll('.planner')).toHaveLength(1);
  });

  it('comes back to the step where the previous profile left off', async () => {
    const w = await planner();
    click(w, 'Volgende');
    click(w, 'Volgende');
    switchTo(w, 'karim');
    switchTo(w, 'emma');
    expect(w.location.hash).toBe('#stap-3');
    expect(w.document.querySelector('input[name="antwoord3"]')).not.toBeNull();
  });

  it('keeps what was changed in the current step before switching', async () => {
    const w = await planner();
    click(w, 'Volgende');
    const input = w.document.querySelector('#breedte');
    input.value = '5,50';
    input.dispatchEvent(new w.Event('input'));
    switchTo(w, 'jeroen');
    expect(project(w)).toBe('laminaat-leggen');
    switchTo(w, 'emma');
    expect(w.location.hash).toBe('#stap-2');
    expect(w.document.querySelector('#breedte').value).toBe('5,50');
  });

  it('does nothing when the active profile is clicked again', async () => {
    const w = await planner();
    click(w, 'Volgende');
    const before = w.document.querySelector('.planner');
    switchTo(w, 'emma');
    expect(w.document.querySelector('.planner')).toBe(before);
  });
});

describe('3. sizes sit compact under the room on a phone', () => {
  it('marks only step 2 as the sizes layout', async () => {
    const w = await planner();
    expect(w.document.querySelector('.planner-columns.is-sizes')).toBeNull();
    click(w, 'Volgende');
    expect(w.document.querySelector('.planner-columns.is-sizes')).not.toBeNull();
  });

  const phone = css.slice(css.indexOf('/* Sizes under the room on phones */'));
  const raw = read('css/styles.css');
  const block = raw.slice(raw.indexOf('/* Sizes under the room on phones */')).replace(/\/\*[\s\S]*?\*\//g, '');
  it('is limited to phones', () => {
    expect(block).toMatch(/^\s*@media \(max-width: 47\.99em\)/);
    expect(phone).toBeDefined();
  });
  it('puts the room first and the size rows right under it', () => {
    expect(block).toMatch(/\.is-sizes \.room-stage\s*{[^}]*order:\s*1/);
    expect(block).toMatch(/\.is-sizes \.size-row\s*{[^}]*order:\s*2/);
    expect(block).toMatch(/\.is-sizes \.planner-nav[^{]*{[^}]*order:\s*4/);
  });
  // Changed 22 Dec (evening): like the iPhone timer, the tape on top and the name and the value on one row under it.
  it('puts the name and the value on one row under the tape', () => {
    expect(css).toMatch(/\n\.size-row \{[^}]*flex-direction: column-reverse/);
    expect(css).toMatch(/\n\.size-head \{[^}]*justify-content: space-between/);
  });
});
