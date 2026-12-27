// US-05.6: the cart panel shows the visitor's list (from the saved plan); scanning only on phones.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { buildMaterials } from '../src/js/planner-logic.js';

const src = resolve(process.cwd(), 'src');
const read = (f) => readFileSync(resolve(src, f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const euro = (n) => n.toFixed(2).replace('.', ',');
const plan = { project: 'badkamer-betegelen', width: 300, height: 250, answer3: '', answer4: '', level: 'Beginner' };

async function open(withPlan) {
  const w = new JSDOM(read('index.html'), { url: 'http://localhost/index.html' }).window;
  w.localStorage.setItem('hubo-profile', 'karim');
  if (withPlan) w.localStorage.setItem('hubo-plan:karim', JSON.stringify(plan));
  (await load('store-menu.js')).initStoreMenu(w.document, w.localStorage, data);
  w.document.querySelector('.store-toggle').click();
  return w;
}
afterEach(() => vi.resetModules());

describe('TC-05.6.a: the panel shows the list of the saved plan', () => {
  it('has an "Op je lijst" heading above the links', async () => {
    const w = await open(true);
    const list = w.document.querySelector('#store-panel .store-list');
    expect(list).not.toBeNull();
    expect(flat(list.querySelector('.store-list-title')?.textContent)).toBe('Op je lijst (4)');
    const firstLink = w.document.querySelector('#store-panel a.store-link');
    expect(list.compareDocumentPosition(firstLink) & 4).toBeTruthy(); // list comes before the links
  });

  it('shows name, quantity and price for every product of the plan', async () => {
    const w = await open(true);
    const { lines } = buildMaterials(plan.project, plan.width, plan.height, data, plan.level);
    const items = [...w.document.querySelectorAll('#store-panel .store-list-item')];
    expect(items).toHaveLength(lines.length);
    lines.forEach((line, i) => {
      expect(flat(items[i].querySelector('.store-item-name').textContent)).toBe(line.name);
      expect(flat(items[i].querySelector('.store-item-qty').textContent)).toContain(String(line.quantity));
      expect(flat(items[i].querySelector('.store-item-price').textContent)).toContain(euro(line.lineTotal));
    });
  });

  it('shows the total of the plan', async () => {
    const w = await open(true);
    const { total } = buildMaterials(plan.project, plan.width, plan.height, data, plan.level);
    expect(flat(w.document.querySelector('#store-panel .store-list-total')?.textContent)).toContain(euro(total));
  });

  it('shows no empty state when there is a plan', async () => {
    const w = await open(true);
    expect(w.document.querySelector('#store-panel .store-empty')).toBeNull();
  });

  it('keeps the links to the store screens under the list', async () => {
    const w = await open(true);
    const list = w.document.querySelector('#store-panel .store-list');
    for (const cls of ['store-link-live', 'store-link-expert']) {
      const a = w.document.querySelector(`#store-panel a.${cls}`);
      expect(a).not.toBeNull();
      expect(list.compareDocumentPosition(a) & 4).toBeTruthy();
    }
  });
});

describe('TC-05.6.b: without a plan the panel shows an empty state', () => {
  it('explains there is no list yet and links to the planner', async () => {
    const w = await open(false);
    const empty = w.document.querySelector('#store-panel .store-empty');
    expect(empty).not.toBeNull();
    expect(flat(empty.textContent).length).toBeGreaterThan(10);
    const link = empty.querySelector('a.store-empty-link');
    expect(link.getAttribute('href')).toBe('klusplanner.html');
    expect(flat(link.textContent)).toBe('Start een project');
  });

  it('shows no product list or total', async () => {
    const w = await open(false);
    expect(w.document.querySelector('#store-panel .store-list-item')).toBeNull();
    expect(w.document.querySelector('#store-panel .store-list-total')).toBeNull();
  });
});
