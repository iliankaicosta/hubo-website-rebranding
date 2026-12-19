// Ronde 6 (T5), US-03.25: a calmer klusplan with the status on top.
// Agreed names: section.plan-status before section.plan-savings; the status block has div.plan-status-grid with
// status, progress, cost and leftover; section.plan-savings.is-compact; rentable tools in
// ul.tool-list[data-group="huren"] under the h3 "Huren of lenen".
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(htmlOf('data/mockdata.json'));
const css = htmlOf('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];

function storage(profile) {
  const map = new Map([['hubo-profile', profile]]);
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) };
}
async function planPage(profile, id) {
  const w = new JSDOM(htmlOf('klusplan.html'), { url: `http://localhost/klusplan.html?voorbeeld=${id}` }).window;
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: storage(profile), search: `?voorbeeld=${id}` });
  return w;
}

describe('TC-03.25.a: the status block comes before the savings block', () => {
  it('puts section.plan-status before section.plan-savings, after the title and chips', async () => {
    const w = await planPage('karim', 'badkamer-betegelen');
    const status = $(w, 'main#inhoud section.plan-status');
    const savings = $(w, 'main#inhoud section.plan-savings');
    expect(status, 'section.plan-status').not.toBeNull();
    expect(savings, 'section.plan-savings').not.toBeNull();
    const pos = (a, b) => a.compareDocumentPosition(b);
    expect(pos(status, savings) & w.Node.DOCUMENT_POSITION_FOLLOWING, 'status before savings').toBeTruthy();
    expect(pos($(w, 'main#inhoud h1'), status) & w.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(pos($(w, 'main#inhoud ul.plan-chips'), status) & w.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('keeps the status block in one row container with status, progress, cost and leftover', async () => {
    const w = await planPage('karim', 'badkamer-betegelen');
    const grid = $(w, 'section.plan-status .plan-status-grid');
    expect(grid, '.plan-status-grid').not.toBeNull();
    expect(grid.querySelector('.plan-status-value')).not.toBeNull();
    expect(grid.querySelector('[role="progressbar"]')).not.toBeNull();
    expect(grid.querySelector('.project-cost')).not.toBeNull();
    expect(grid.querySelector('.project-leftover')).not.toBeNull();
  });

  it('puts the reason and the help button below the row, not inside it', async () => {
    const w = await planPage('karim', 'badkamer-betegelen');
    const grid = $(w, 'section.plan-status .plan-status-grid');
    const reason = $(w, 'section.plan-status .plan-stuck-reason');
    const help = $(w, 'section.plan-status a.project-help');
    expect(reason && help).toBeTruthy();
    for (const node of [reason, help]) {
      expect(grid.contains(node)).toBe(false);
      expect(grid.compareDocumentPosition(node) & w.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('lays the row out in columns on wide screens (css)', () => {
    expect(css).toMatch(/\.plan-status-grid\s*\{[^}]*display:\s*(grid|flex)/);
  });
});

describe('TC-03.25.b: the savings block is compact', () => {
  it('has the compact class and keeps percent, money and time in it', async () => {
    const w = await planPage('jeroen', 'laminaat-leggen');
    const s = $(w, 'section.plan-savings');
    expect(s.classList.contains('is-compact')).toBe(true);
    expect(s.textContent).toMatch(/\d+%/);
    expect(s.querySelector('.savings-money')).not.toBeNull();
    expect(s.querySelector('.savings-time')).not.toBeNull();
  });

  it('shows the percentage inline (a span, no separate big block)', async () => {
    const w = await planPage('jeroen', 'laminaat-leggen');
    const main = $(w, 'section.plan-savings .savings-main');
    expect(main, '.savings-main').not.toBeNull();
    expect(main.tagName).toBe('SPAN');
  });

  it('is one low row with a smaller font (css)', () => {
    const rule = css.match(/\.plan-savings\.is-compact\s*\{[^}]*\}/)?.[0] ?? '';
    expect(rule, '.plan-savings.is-compact rule').not.toBe('');
    expect(rule).toMatch(/display:\s*(flex|grid)/);
    expect(rule).toMatch(/font-size/);
  });
});

describe('TC-03.25.c: rentable tools have their own group', () => {
  const cases = [['karim', 'badkamer-betegelen', 'Gevorderd'], ['jeroen', 'laminaat-leggen', 'Gemiddeld']];
  for (const [profile, job, level] of cases) {
    it(`${job}: all rentable tools sit in ul[data-group="huren"] under "Huren of lenen" and nowhere else`, async () => {
      const { toolsFor } = await load('tools-list.js');
      const w = await planPage(profile, job);
      const rentable = toolsFor(job, level).filter((t) => t.rentable);
      expect(rentable.length).toBeGreaterThan(0);
      const group = $(w, 'section.plan-tools ul.tool-list[data-group="huren"]');
      expect(group, 'ul.tool-list[data-group="huren"]').not.toBeNull();
      expect(flat(group.previousElementSibling?.textContent)).toBe('Huren of lenen');
      expect(group.previousElementSibling.tagName).toBe('H3');
      const inGroup = [...group.querySelectorAll('li.tool-item')].map((li) => flat(li.textContent));
      expect(inGroup).toHaveLength(rentable.length);
      for (const t of rentable) {
        expect(inGroup.filter((text) => text.includes(t.name)), t.name).toHaveLength(1);
        const others = $$(w, 'section.plan-tools ul.tool-list:not([data-group="huren"]) li.tool-item').map((li) => flat(li.textContent));
        expect(others.some((text) => text.includes(t.name)), `${t.name} not again elsewhere`).toBe(false);
      }
      for (const li of group.querySelectorAll('li.tool-item')) {
        expect(li.querySelector('input[type="checkbox"]'), 'Heb ik al').not.toBeNull();
        expect(li.querySelector('a.tool-rent')).not.toBeNull();
      }
    });
  }

  it('keeps the other groups Essentieel and Nice to have with only the tools you buy or own', async () => {
    const { toolsFor } = await load('tools-list.js');
    const w = await planPage('karim', 'badkamer-betegelen');
    const headings = $$(w, 'section.plan-tools h3').map((h) => flat(h.textContent));
    expect(headings).toEqual(expect.arrayContaining(['Huren of lenen', 'Essentieel', 'Nice to have']));
    const rest = toolsFor('badkamer-betegelen', 'Gevorderd').filter((t) => !t.rentable);
    expect($$(w, 'section.plan-tools ul.tool-list:not([data-group="huren"]) li.tool-item')).toHaveLength(rest.length);
  });
});
