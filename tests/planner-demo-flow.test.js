// Demo flow for the jury (feedback Ilian, 2026-12-16): profile-linked job, calm hero while planning, help link last.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', f));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');

function page(file = 'index.html', profile = null) {
  const w = new JSDOM(read(file), { url: `http://localhost/${file}` }).window;
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  return w;
}
const click = (w, text) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === text).click();
async function planner(klus, profile) {
  const w = page('klusplanner.html', profile);
  const { initPlanner } = await load('planner.js');
  initPlanner({ document: w.document, data, search: klus ? `?klus=${encodeURIComponent(klus)}` : '' });
  return w;
}
const field = (w) => w.document.querySelector('select#project').closest('.field');

describe('1. the hero text makes room for the planner', () => {
  it('marks the hero as planning once the job is submitted', async () => {
    const w = page();
    const { initHeroPlanner } = await load('hero-planner.js');
    initHeroPlanner({ document: w.document, data });
    const hero = w.document.querySelector('section.hero');
    expect(hero.classList.contains('is-planning')).toBe(false);
    w.document.querySelector('form.hero-planner').dispatchEvent(new w.Event('submit', { cancelable: true }));
    expect(hero.classList.contains('is-planning')).toBe(true);
  });

  it.each(['.hero-baseline', '.hero-greeting', '.hero-sub', '.hero-actions'])('hides %s while planning', (part) => {
    const rule = [...css.matchAll(/([^{}]+){([^}]*)}/g)].find(([, sel]) => sel.split(',').some((s) => s.trim() === `.hero.is-planning ${part}`));
    expect(rule?.[2]).toMatch(/display:\s*none/);
  });

  it('keeps the h1 for screen readers only', () => {
    const rule = [...css.matchAll(/([^{}]+){([^}]*)}/g)].find(([, sel]) => sel.trim() === '.hero.is-planning h1');
    expect(rule?.[2]).toMatch(/clip:\s*rect/);
  });
});

describe('2. the job comes from the profile', () => {
  const expected = { emma: 'muur-schilderen', jeroen: 'laminaat-leggen', karim: 'badkamer-betegelen' };

  it.each(Object.keys(expected))('home prefills the job of %s', async (id) => {
    const w = page('index.html', id);
    const { initProfileMenu } = await load('profile-menu.js');
    initProfileMenu(w.document, w.localStorage, data);
    const klus = data.profiles.find((p) => p.id === id).klus;
    expect(klus).toBeTruthy();
    expect(w.document.querySelector('#hero-klus').value).toBe(klus);
  });

  it('switching profile replaces the prefilled job', async () => {
    const w = page('index.html', 'emma');
    const { initProfileMenu } = await load('profile-menu.js');
    initProfileMenu(w.document, w.localStorage, data);
    w.document.querySelector('button[data-profile="karim"]').click();
    expect(w.document.querySelector('#hero-klus').value).toBe(data.profiles[2].klus);
  });

  it('never overwrites text the visitor typed', async () => {
    const w = page('index.html', 'emma');
    const { initProfileMenu } = await load('profile-menu.js');
    initProfileMenu(w.document, w.localStorage, data);
    w.document.querySelector('#hero-klus').value = 'een rek ophangen';
    w.document.querySelector('button[data-profile="karim"]').click();
    expect(w.document.querySelector('#hero-klus').value).toBe('een rek ophangen');
  });

  it('leaves the field empty without a profile', async () => {
    const w = page();
    const { initProfileMenu } = await load('profile-menu.js');
    initProfileMenu(w.document, w.localStorage, data);
    expect(w.document.querySelector('#hero-klus').value).toBe('');
  });

  it.each(Object.entries(expected))('the job of %s is recognised as %s and shows no project picker', async (id, project) => {
    const w = await planner(data.profiles.find((p) => p.id === id).klus, id);
    expect(w.document.querySelector('select#project').value).toBe(project);
    expect(field(w).hidden).toBe(true);
    expect(w.document.querySelector('.planner-main h2').textContent).toBe(data.projects.find((p) => p.id === project).name);
  });

  it('"Toch een andere klus?" brings the picker back', async () => {
    const w = await planner(data.profiles[0].klus, 'emma');
    click(w, 'Toch een andere klus?');
    expect(field(w).hidden).toBe(false);
  });

  it('keeps the picker when the text is not recognised', async () => {
    const w = await planner('xyzzy', 'emma');
    expect(field(w).hidden).toBe(false);
  });

  it('keeps the picker without a profile', async () => {
    const w = await planner('ik wil een muur schilderen', null);
    expect(field(w).hidden).toBe(false);
  });
});

describe('3. help from an advisor comes last, in red', () => {
  it('is the last thing in the step, below the buttons', async () => {
    const w = await planner(data.profiles[0].klus, 'emma');
    const main = () => w.document.querySelector('.planner-main');
    const check = () => {
      const last = main().lastElementChild;
      expect(last.classList.contains('planner-help')).toBe(true);
      expect(last.querySelector('a[href="winkel.html"]')).not.toBeNull();
      expect(main().querySelectorAll('a[href="winkel.html"]')).toHaveLength(1);
    };
    check();
    click(w, 'Volgende');
    check();
    click(w, 'Volgende');
    check();
    w.document.querySelector('input[name="antwoord3"]').click();
    click(w, 'Volgende');
    check();
  });

  it('uses the brand red', () => {
    const rule = [...css.matchAll(/([^{}]+){([^}]*)}/g)].find(([, sel]) => sel.split(',').some((s) => s.trim() === '.planner .planner-help a'));
    expect(rule?.[2]).toMatch(/color:\s*var\(--color-accent\)/);
  });
});
