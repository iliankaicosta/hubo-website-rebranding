// Review fixes of 19 Dec (round b): scoped CSS, focusable room stage, accessible project cards.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const src = resolve(root, 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const css = read('css/styles.css');
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));

describe('CSS scoping', () => {
  it('only resets the measured-face shadow inside the hero room and the plan visual', () => {
    const rules = css.split('\n').filter((l) => l.includes('.room-face[data-measured] { box-shadow: none'));
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) expect(rule).toMatch(/^\.(home-app \.hero-room|plan-app \.plan-visual) /);
  });
  it('declares the front face rule once', () => {
    const count = css.split('\n').filter((l) => l.startsWith('.room-face[data-facing="front"] {')).length;
    expect(count).toBe(1);
  });
  it('keeps the store map colors under their own comment', () => {
    expect(css).toMatch(/\/\* Store map colors[^*]*\*\/\s*\n\s*--color-map-aisle/);
    const before = css.slice(0, css.indexOf('--color-map-aisle'));
    expect(before.slice(before.lastIndexOf('/*'))).toMatch(/Store map colors/);
  });
  it('shows a visible focus ring on the room stage', () => {
    const rule = css.match(/\.room-stage:focus-visible\s*\{([^}]*)\}/);
    expect(rule, 'focus-visible rule').not.toBeNull();
    expect(rule[1]).toMatch(/outline:[^;]*var\(--color-blue\)/);
    expect(rule[1]).toMatch(/outline-offset:\s*-/);
  });
});

describe('room stage', () => {
  it('is a labelled, focusable group', async () => {
    const w = new JSDOM('<div id="s"></div>').window;
    const { createRoom3d } = await load('room3d.js');
    const stage = w.document.getElementById('s');
    createRoom3d(w.document, stage).makeTurnable();
    expect(stage.getAttribute('role')).toBe('group');
    expect(stage.getAttribute('tabindex')).toBe('0');
    expect(stage.getAttribute('aria-label')).toBeTruthy();
  });
});

describe('projects page accessibility', () => {
  const data = JSON.parse(read('data/mockdata.json'));
  const fixture = {
    ...data,
    profiles: data.profiles.map((p) => ({
      ...p,
      projects: [{ projectId: 'muur-schilderen', title: 'Hal', status: 'lopend', progress: 150, plan: { width: 450, height: 260, answer3: 'x', answer4: 'y', level: 'Beginner' } }],
    })),
  };
  async function open() {
    const w = new JSDOM(read('mijn-projecten.html'), { url: 'http://localhost/mijn-projecten.html' }).window;
    w.localStorage.setItem('hubo-profile', 'emma');
    const { initProjectsPage } = await load('projects-page.js');
    await initProjectsPage({ document: w.document, data: fixture, storage: w.localStorage });
    return w;
  }
  const button = (w, name) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === name);

  it('clamps progress between 0 and 100', async () => {
    const w = await open();
    expect(w.document.querySelector('[role="progressbar"]').getAttribute('aria-valuenow')).toBe('100');
  });
  it('photos are lazy with dimensions and the badge is hidden from assistive tech', async () => {
    const w = await open();
    const img = w.document.querySelector('.project-photo');
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('width')).toBe('640');
    expect(img.getAttribute('height')).toBe('480');
    expect(w.document.querySelector('.project-badge').getAttribute('aria-hidden')).toBe('true');
  });
  it('keeps focus inside the card after an action', async () => {
    const w = await open();
    button(w, 'Markeer als afgerond').click();
    const active = w.document.activeElement;
    expect(active.closest('article.project-card')).not.toBeNull();
    expect(active.closest('article').dataset.project).toBe('muur-schilderen');
  });
  it('reopening does not put progress at 100', async () => {
    const w = await open();
    button(w, 'Markeer als afgerond').click();
    button(w, 'Heropen').click();
    expect(Number(w.document.querySelector('[role="progressbar"]').getAttribute('aria-valuenow'))).toBeLessThan(100);
  });
  it('shows an alert when the reason is empty', async () => {
    const w = await open();
    button(w, 'Meld vastgelopen').click();
    button(w, 'Bevestig').click();
    const input = w.document.querySelector('.project-reason-input');
    const alert = w.document.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert.textContent.trim()).not.toBe('');
    expect(input.getAttribute('aria-describedby')).toBe(alert.id);
  });
  it('returns focus to the card after cancelling and after resuming', async () => {
    const w = await open();
    button(w, 'Meld vastgelopen').click();
    button(w, 'Annuleer').click();
    expect(w.document.activeElement.closest('article.project-card')).not.toBeNull();
    button(w, 'Meld vastgelopen').click();
    w.document.querySelector('.project-reason-input').value = 'Gat in de muur';
    button(w, 'Bevestig').click();
    expect(w.document.activeElement.closest('article.project-card')).not.toBeNull();
    button(w, 'Toch weer verder').click();
    expect(w.document.activeElement.closest('article.project-card')).not.toBeNull();
  });
});
