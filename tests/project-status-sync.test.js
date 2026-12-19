// Ronde 6 (T5), US-03.24: "Mijn projecten" and "Mijn klusplan" say the same.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(htmlOf('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);

// One shared storage, so both pages "in the same browser" see the same data.
function sharedStorage(profile) {
  const map = new Map(profile ? [['hubo-profile', profile]] : []);
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
}
async function projectsPage(storage) {
  const w = new JSDOM(htmlOf('mijn-projecten.html'), { url: 'http://localhost/mijn-projecten.html' }).window;
  await (await load('projects-page.js')).initProjectsPage({ document: w.document, data, storage });
  return w;
}
async function planPage(storage, id) {
  const w = new JSDOM(htmlOf('klusplan.html'), { url: `http://localhost/klusplan.html?voorbeeld=${id}` }).window;
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage, search: `?voorbeeld=${id}` });
  return w;
}
const card = (w, id) => $(w, `article.project-card[data-project="${id}"]`);

describe('TC-03.24.a: the photo on the project card links to the klusplan', () => {
  it('wraps the photo in a.project-photo-link with the same href as "Bekijk mijn klusplan"', async () => {
    const w = await projectsPage(sharedStorage('jeroen'));
    const c = card(w, 'laminaat-leggen');
    const link = c.querySelector('.project-photo-wrap a.project-photo-link');
    expect(link, 'a.project-photo-link').not.toBeNull();
    expect(link.querySelector('img.project-photo')).not.toBeNull();
    const main = [...c.querySelectorAll('.project-actions a')].find((a) => flat(a.textContent) === 'Bekijk mijn klusplan');
    expect(link.getAttribute('href')).toBe('klusplan.html?voorbeeld=laminaat-leggen');
    expect(link.getAttribute('href')).toBe(main.getAttribute('href'));
  });

  it('gives the photo link an accessible name that mentions the project', async () => {
    const w = await projectsPage(sharedStorage('karim'));
    const link = card(w, 'badkamer-betegelen').querySelector('a.project-photo-link');
    expect(link).not.toBeNull();
    const name = link.getAttribute('aria-label') ?? link.querySelector('img')?.getAttribute('alt') ?? '';
    expect(name.toLowerCase()).toContain('badkamerwand betegelen');
  });
});

describe('TC-03.24.b: Mijn klusplan shows the status block of a stuck project', () => {
  it('shows status, progress bar with percent, cost, leftover, reason and help link', async () => {
    const w = await planPage(sharedStorage('karim'), 'badkamer-betegelen');
    const s = $(w, 'main#inhoud section.plan-status');
    expect(s, 'section.plan-status').not.toBeNull();
    expect(flat(s.querySelector('.plan-status-value').textContent)).toBe('Vastgelopen');
    const bar = s.querySelector('[role="progressbar"]');
    expect(bar).not.toBeNull();
    expect(bar.getAttribute('aria-valuenow')).toBe('45');
    expect(flat(s.textContent)).toContain('45%');
    expect(flat(s.textContent)).toMatch(/Totale kost\s*€/);
    expect(flat(s.textContent)).toContain('Overschot');
    expect(flat(s.textContent)).toContain('6 tegels');
    expect(flat(s.querySelector('.plan-stuck-reason').textContent)).toBe('Tegels rond de hoek snijden lukt niet');
    const help = s.querySelector('a.project-help');
    expect(help).not.toBeNull();
    expect(help.getAttribute('href')).toBe('winkel.html');
  });

  it('shows "Bezig" without reason or help link for a running project', async () => {
    const w = await planPage(sharedStorage('jeroen'), 'laminaat-leggen');
    const s = $(w, 'section.plan-status');
    expect(flat(s.querySelector('.plan-status-value').textContent)).toBe('Bezig');
    expect(s.querySelector('[role="progressbar"]').getAttribute('aria-valuenow')).toBe('65');
    expect(s.querySelector('.plan-stuck-reason')).toBeNull();
    expect(s.querySelector('a.project-help')).toBeNull();
  });

  it('shows "Afgerond" at 100% for a finished project', async () => {
    const w = await planPage(sharedStorage('karim'), 'muur-schilderen');
    const s = $(w, 'section.plan-status');
    expect(flat(s.querySelector('.plan-status-value').textContent)).toBe('Afgerond');
    expect(s.querySelector('[role="progressbar"]').getAttribute('aria-valuenow')).toBe('100');
  });
});

describe('TC-03.24.c: a status change on Mijn projecten shows on Mijn klusplan', () => {
  it('finishing a job on Mijn projecten makes the klusplan say Afgerond at 100%', async () => {
    const storage = sharedStorage('jeroen');
    const projects = await projectsPage(storage);
    [...card(projects, 'laminaat-leggen').querySelectorAll('button')].find((b) => flat(b.textContent) === 'Markeer als afgerond').click();
    const w = await planPage(storage, 'laminaat-leggen');
    const s = $(w, 'section.plan-status');
    expect(flat(s.querySelector('.plan-status-value').textContent)).toBe('Afgerond');
    expect(s.querySelector('[role="progressbar"]').getAttribute('aria-valuenow')).toBe('100');
  });

  it('reporting a job stuck on Mijn projecten shows the reason on the klusplan', async () => {
    const storage = sharedStorage('jeroen');
    const projects = await projectsPage(storage);
    const c = card(projects, 'laminaat-leggen');
    [...c.querySelectorAll('button')].find((b) => flat(b.textContent) === 'Meld vastgelopen').click();
    const input = $(projects, '.project-reason-input');
    input.value = 'De laatste plank past niet';
    [...$(projects, 'article[data-project="laminaat-leggen"]').querySelectorAll('button')].find((b) => flat(b.textContent) === 'Bevestig').click();
    const w = await planPage(storage, 'laminaat-leggen');
    expect(flat($(w, 'section.plan-status .plan-status-value').textContent)).toBe('Vastgelopen');
    expect(flat($(w, 'section.plan-status .plan-stuck-reason').textContent)).toBe('De laatste plank past niet');
  });
});
