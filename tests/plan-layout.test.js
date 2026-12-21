// Ronde 6 (T5), US-03.25: a calmer klusplan with the status on top.
// Agreed names: section.plan-status with p.plan-status-line; rentable tools in
// ul.tool-list[data-group="huren"] under the h3 "Huren of lenen".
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

// Changed: round 2, B2 (21 Dec): the status is one line; the order of the page is tested in plan-first.test.js.
describe('TC-03.25.a: the status line', () => {
  it('puts the reason and the help button below the line, not inside it', async () => {
    const w = await planPage('karim', 'badkamer-betegelen');
    const line = $(w, 'section.plan-status .plan-status-line');
    expect(line.querySelector('.plan-status-value')).not.toBeNull();
    expect(line.querySelector('[role="progressbar"]')).not.toBeNull();
    for (const node of [$(w, 'section.plan-status .plan-stuck-reason'), $(w, 'section.plan-status a.project-help')]) {
      expect(line.contains(node)).toBe(false);
      expect(line.compareDocumentPosition(node) & w.Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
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
        expect(li.querySelector('button.tool-have'), 'Heb ik al').not.toBeNull();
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
