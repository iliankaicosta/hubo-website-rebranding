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

// Changed: feedback 21 dec, round 4: no group for renting; a tool stands where its importance puts it, with its rent choices.
describe('TC-03.25.c: rentable tools stand with the essential or the handy ones', () => {
  const cases = [['karim', 'badkamer-betegelen', 'Gevorderd'], ['jeroen', 'laminaat-leggen', 'Gemiddeld']];
  it.each(cases)('%s %s: every rentable tool is in its group once, with rent, borrow and "Heb ik al"', async (profile, job, level) => {
    const { toolsFor } = await load('tools-list.js');
    const w = await planPage(profile, job);
    const rentable = toolsFor(job, level).filter((t) => t.rentable);
    expect(rentable.length).toBeGreaterThan(0);
    for (const t of rentable) {
      const found = $$(w, 'li.tool-item').filter((li) => flat(li.querySelector('.tool-name').textContent) === t.name);
      expect(found, t.name).toHaveLength(1);
      expect(Boolean(found[0].closest('.tool-essentials')), t.name).toBe(t.priority === 'essentieel');
      for (const sel of ['button.tool-cart-rent', 'button.tool-have', 'a.tool-rent', 'a.tool-borrow']) expect(found[0].querySelector(sel), sel).not.toBeNull();
    }
    expect($$(w, 'li.tool-item')).toHaveLength(toolsFor(job, level).length);
  });
});
