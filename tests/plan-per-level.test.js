// Ronde 6, blok D (feedback 2026-12-18 punt 1): the plan differs per level (Beginner, Gemiddeld, Gevorderd).
// Different estimated time and different advised material, shown in the planner and used in the plan.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { buildMaterials, levelPlan } from '../src/js/planner-logic.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(root, 'src/js', f));
const PROJECTS = ['muur-schilderen', 'laminaat-leggen', 'rek-ophangen', 'badkamer-betegelen'];
const LEVELS = ['Beginner', 'Gemiddeld', 'Gevorderd'];
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];

describe('buildMaterials per level', () => {
  it.each(PROJECTS)('%s: Gemiddeld is the same as no level, and unknown levels fall back to it', (id) => {
    const base = buildMaterials(id, 400, 250, data);
    expect(buildMaterials(id, 400, 250, data, 'Gemiddeld')).toEqual(base);
    expect(buildMaterials(id, 400, 250, data, 'Expert')).toEqual(base);
    expect(buildMaterials(id, 400, 250, data, undefined)).toEqual(base);
  });

  it.each(PROJECTS)('%s: a Beginner gets more lines or a higher total than Gemiddeld', (id) => {
    const mid = buildMaterials(id, 400, 250, data, 'Gemiddeld');
    const beginner = buildMaterials(id, 400, 250, data, 'Beginner');
    expect(beginner.lines.length > mid.lines.length || beginner.total > mid.total).toBe(true);
  });

  it.each(PROJECTS)('%s: a Gevorderd gets fewer lines or a lower total than Gemiddeld', (id) => {
    const mid = buildMaterials(id, 400, 250, data, 'Gemiddeld');
    const expert = buildMaterials(id, 400, 250, data, 'Gevorderd');
    expect(expert.lines.length < mid.lines.length || expert.total < mid.total).toBe(true);
  });

  it.each(PROJECTS.flatMap((id) => LEVELS.map((level) => [id, level])))('%s / %s: only known products, whole positive quantities, correct total', (id, level) => {
    const { lines, total } = buildMaterials(id, 400, 250, data, level);
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(data.products.some((p) => p.id === line.id)).toBe(true);
      expect(Number.isInteger(line.quantity) && line.quantity > 0).toBe(true);
    }
    expect(total).toBeCloseTo(lines.reduce((s, l) => s + l.lineTotal, 0), 2);
  });
});

describe('levelPlan', () => {
  it.each(PROJECTS)('%s: Gemiddeld uses the time of the project in the mockdata', (id) => {
    expect(levelPlan(id, 'Gemiddeld').time).toBe(data.projects.find((p) => p.id === id).estimatedTime);
  });

  it.each(PROJECTS)('%s: three different times for the three levels', (id) => {
    const times = LEVELS.map((level) => levelPlan(id, level).time);
    expect(new Set(times).size).toBe(3);
    for (const t of times) expect(typeof t === 'string' && t.length > 0).toBe(true);
  });

  it.each(PROJECTS.flatMap((id) => LEVELS.map((level) => [id, level])))('%s / %s: has a short note on what is different', (id, level) => {
    expect(levelPlan(id, level).note.length).toBeGreaterThanOrEqual(15);
  });

  it('throws for an unknown project or level', () => {
    expect(() => levelPlan('tuin-maaien', 'Beginner')).toThrow();
    expect(() => levelPlan('muur-schilderen', 'Expert')).toThrow();
  });
});

async function planner(search = '?project=muur-schilderen', plan = null) {
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  w.document.body.classList.add('planner-app');
  if (plan) (await load('plan-store.js')).savePlan(w.localStorage, plan);
  (await load('planner.js')).initPlanner({ document: w.document, data, search });
  return w;
}
const chooseLevel = (w, level) => {
  const radio = $$(w, 'input[name="niveau"]').find((r) => r.value === level);
  radio.checked = true;
  radio.dispatchEvent(new w.Event('change', { bubbles: true }));
};
const timeOf = (id, level) => levelPlan(id, level).time;

describe('planner step 1: level comparison', () => {
  it('shows a comparison of three levels as soon as a project is chosen', async () => {
    const w = await planner();
    const items = $$(w, '.project-summary ul.level-compare li[data-level]');
    expect(items.map((li) => li.dataset.level)).toEqual(LEVELS);
  });

  it('shows no comparison while no project is chosen', async () => {
    const w = await planner('');
    expect($(w, 'ul.level-compare')).toBeNull();
  });

  it('every item shows the time, the number of products and the note of that level', async () => {
    const w = await planner();
    for (const li of $$(w, '.project-summary ul.level-compare li[data-level]')) {
      const level = li.dataset.level;
      const count = buildMaterials('muur-schilderen', 400, 250, data, level).lines.length;
      const text = flat(li.textContent);
      expect(text).toContain(timeOf('muur-schilderen', level));
      expect(text).toContain(`${count} producten`);
      expect(text).toContain(levelPlan('muur-schilderen', level).note);
    }
  });

  it('shows the compared amounts for the chosen size instead of the standard size', async () => {
    const w = await planner('?wijzig', { project: 'muur-schilderen', width: 800, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Beginner' });
    const li = $(w, 'ul.level-compare li[data-level="Beginner"]');
    expect(flat(li.textContent)).toContain(`${buildMaterials('muur-schilderen', 800, 300, data, 'Beginner').lines.length} producten`);
  });

  it('marks no level as current while none is chosen', async () => {
    const w = await planner();
    expect($$(w, 'ul.level-compare li[aria-current="true"]').length).toBe(0);
    expect($(w, '.project-summary .meta').textContent).toContain('Geschatte tijd: 3 tot 5 uur');
  });

  it('marks the chosen level and moves the mark when another level is chosen', async () => {
    const w = await planner();
    chooseLevel(w, 'Gevorderd');
    let current = $$(w, 'ul.level-compare li[aria-current="true"]');
    expect(current.map((li) => li.dataset.level)).toEqual(['Gevorderd']);
    expect(current[0].classList.contains('is-current')).toBe(true);
    chooseLevel(w, 'Beginner');
    current = $$(w, 'ul.level-compare li[aria-current="true"]');
    expect(current.map((li) => li.dataset.level)).toEqual(['Beginner']);
    expect($$(w, 'ul.level-compare li.is-current').length).toBe(1);
  });

  it('the time line follows the chosen level live', async () => {
    const w = await planner();
    for (const level of LEVELS) {
      chooseLevel(w, level);
      const meta = flat($(w, '.project-summary .meta').textContent);
      expect(meta).toContain('Geschatte tijd voor jou');
      expect(meta).toContain(timeOf('muur-schilderen', level));
    }
    expect($(w, '.project-summary').getAttribute('aria-live')).toBe('polite');
  });

  it('a saved plan marks its saved level in the comparison', async () => {
    const w = await planner('?wijzig', { project: 'rek-ophangen', width: 200, height: 150, answer3: 'Gipsplaten muur', answer4: 'Lichte spullen, zoals boeken', level: 'Gevorderd' });
    const current = $$(w, 'ul.level-compare li[aria-current="true"]');
    expect(current.map((li) => li.dataset.level)).toEqual(['Gevorderd']);
    expect(flat($(w, '.project-summary .meta').textContent)).toContain(timeOf('rek-ophangen', 'Gevorderd'));
  });
});

const planOf = (level) => ({ project: 'muur-schilderen', width: 500, height: 250, answer3: 'Een muur met oude verf', answer4: 'Mat', level });

describe('the price at the top of the planner follows the level', () => {
  const price = (w) => $(w, '.planner-price').textContent;
  const euro = (n) => `€ ${n.toFixed(2).replace('.', ',')}`;

  it.each(['Beginner', 'Gemiddeld', 'Gevorderd'])('shows the total of the %s list for a saved plan', async (level) => {
    const w = await planner('?wijzig', planOf(level));
    expect(price(w)).toContain(euro(buildMaterials('muur-schilderen', 500, 250, data, level).total));
  });

  it('changes the price when another level is chosen', async () => {
    const w = await planner('?wijzig', planOf('Beginner'));
    chooseLevel(w, 'Gevorderd');
    expect(price(w)).toContain(euro(buildMaterials('muur-schilderen', 500, 250, data, 'Gevorderd').total));
  });
});

describe('Mijn klusplan uses the level of the plan', () => {
  async function klusplan(plan) {
    const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
    (await load('plan-store.js')).savePlan(w.localStorage, plan);
    await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage });
    return w;
  }
  const rows = (w) => $$(w, 'main#inhoud table.plan-materials tbody tr').map((tr) => flat(tr.textContent));
  const chips = (w) => flat($(w, 'main#inhoud .plan-chips').textContent);
  const totalOf = (w) => flat($(w, 'main#inhoud .plan-total').textContent);

  it('Beginner and Gevorderd get different material lists and totals', async () => {
    const [b, g] = [await klusplan(planOf('Beginner')), await klusplan(planOf('Gevorderd'))];
    expect(rows(b)).not.toEqual(rows(g));
    expect(totalOf(b)).not.toBe(totalOf(g));
  });

  it('the list has one row per product of the level', async () => {
    for (const level of LEVELS) {
      const w = await klusplan(planOf(level));
      expect(rows(w).length).toBe(buildMaterials('muur-schilderen', 500, 250, data, level).lines.length);
    }
  });

  it('shows the time of the level as a chip', async () => {
    const [b, g] = [await klusplan(planOf('Beginner')), await klusplan(planOf('Gevorderd'))];
    expect(chips(b)).toContain(timeOf('muur-schilderen', 'Beginner'));
    expect(chips(g)).toContain(timeOf('muur-schilderen', 'Gevorderd'));
  });

  it('a plan without level keeps the basic list', async () => {
    const { level, ...noLevel } = planOf('');
    const w = await klusplan(noLevel);
    expect(rows(w).length).toBe(buildMaterials('muur-schilderen', 500, 250, data).lines.length);
  });
});

describe('In de winkel uses the level of the plan', () => {
  async function inStore(level, hash = '') {
    const w = new JSDOM(read('in-de-winkel.html'), { url: `http://localhost/in-de-winkel.html${hash}` }).window;
    w.localStorage.setItem('hubo-plan:gast', JSON.stringify(planOf(level)));
    await (await load('in-de-winkel.js')).initInStorePage({ document: w.document, data, storage: w.localStorage, search: '' });
    return w;
  }

  it('the summary counts the products of the level', async () => {
    for (const level of ['Beginner', 'Gevorderd']) {
      const w = await inStore(level);
      const { lines, total } = buildMaterials('muur-schilderen', 500, 250, data, level);
      expect(flat($(w, '.instore-summary').textContent)).toContain(`${lines.length} producten, € ${total.toFixed(2).replace('.', ',')}`);
    }
  });

  it('the walking route has a different number of stops for Beginner and Gevorderd', async () => {
    const count = async (level) => {
      const w = await inStore(level, '#route');
      return $$(w, 'main li').length;
    };
    expect(await count('Beginner')).not.toBe(await count('Gevorderd'));
  });
});
