// Ronde 6, blok F (feedback 2026-12-18): at the very end of the plan, show how much money and time
// the visitor saves by using the klusplanner, as an honest example calculation.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { buildMaterials, planSavings } from '../src/js/planner-logic.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(root, 'src/js', f));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const euro = (n) => `€ ${n.toFixed(2).replace('.', ',')}`;

describe('planSavings (example calculation)', () => {
  it('Gemiddeld: 20% overbuying and 2 extra trips on a total of 100 euro', () => {
    expect(planSavings('Gemiddeld', 100)).toEqual({
      withoutPlan: 120, withPlan: 100, savedEuro: 20, percent: 17, savedMinutes: 80, overbuyPercent: 20, extraTrips: 2,
    });
  });

  it('Beginner: 30% overbuying and 3 extra trips', () => {
    expect(planSavings('Beginner', 100)).toEqual({
      withoutPlan: 130, withPlan: 100, savedEuro: 30, percent: 23, savedMinutes: 120, overbuyPercent: 30, extraTrips: 3,
    });
  });

  it('Gevorderd: 10% overbuying and 1 extra trip', () => {
    expect(planSavings('Gevorderd', 100)).toEqual({
      withoutPlan: 110, withPlan: 100, savedEuro: 10, percent: 9, savedMinutes: 40, overbuyPercent: 10, extraTrips: 1,
    });
  });

  it('a Beginner saves more than Gemiddeld, who saves more than Gevorderd', () => {
    const [b, m, g] = ['Beginner', 'Gemiddeld', 'Gevorderd'].map((l) => planSavings(l, 250));
    expect(b.savedEuro).toBeGreaterThan(m.savedEuro);
    expect(m.savedEuro).toBeGreaterThan(g.savedEuro);
    expect(b.savedMinutes).toBeGreaterThan(m.savedMinutes);
    expect(m.savedMinutes).toBeGreaterThan(g.savedMinutes);
    expect(b.percent).toBeGreaterThan(m.percent);
    expect(m.percent).toBeGreaterThan(g.percent);
  });

  it('rounds the money to cents and the percentage to a whole number', () => {
    const r = planSavings('Gemiddeld', 33.33);
    expect(r.withoutPlan).toBe(40);
    expect(r.savedEuro).toBe(6.67);
    expect(Number.isInteger(r.percent)).toBe(true);
  });

  it('an unknown or missing level counts as Gemiddeld', () => {
    const mid = planSavings('Gemiddeld', 100);
    expect(planSavings('Expert', 100)).toEqual(mid);
    expect(planSavings(undefined, 100)).toEqual(mid);
  });
});

async function klusplan(plan) {
  const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
  (await load('plan-store.js')).savePlan(w.localStorage, plan);
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage });
  return w;
}
const emma = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Gemiddeld' };
const karim = { project: 'badkamer-betegelen', width: 300, height: 240, answer3: 'Alleen de wand', answer4: 'Grijs', level: 'Gevorderd' };
const jeroen = { project: 'laminaat-leggen', width: 500, height: 400, answer3: 'Een woonkamer', answer4: 'Eik', level: 'Beginner' };
const expected = (plan) => {
  const total = buildMaterials(plan.project, plan.width, plan.height, data, plan.level).total;
  return planSavings(plan.level, total);
};

describe('Mijn klusplan: the savings section at the end', () => {
  it('has a section "plan-savings" with the heading "Dit bespaar je met je klusplan"', async () => {
    const w = await klusplan(emma);
    const section = $(w, 'main#inhoud section.plan-savings');
    expect(flat(section.querySelector('h2').textContent)).toBe('Dit bespaar je met je klusplan');
  });

  // Changed: feedback 2026-12-18 punt 4, the savings moved to the top of the plan (before the overview).
  it('is the first block after the chips and the edit link, before the overview', async () => {
    const w = await klusplan(emma);
    const kids = [...$(w, 'main#inhoud').children];
    const i = kids.findIndex((k) => k.matches('section.plan-savings'));
    expect(i).toBeGreaterThan(-1);
    // Changed: US-03.25, the status block now sits between the edit link and the savings.
    expect(kids[i - 1].matches('section.plan-status')).toBe(true);
    expect(kids[i - 2].matches('p.plan-edit')).toBe(true);
    expect(kids[i + 1].matches('div.plan-overview')).toBe(true);
    expect(kids.at(-1).querySelector('a[href="klusplanner.html"]')).not.toBeNull();
  });

  it.each([['Emma (Gemiddeld)', emma], ['Karim (Gevorderd)', karim], ['Jeroen (Beginner)', jeroen]])('%s: shows the percentage, money and time of her level', async (_n, plan) => {
    const w = await klusplan(plan);
    const s = expected(plan);
    expect(flat($(w, '.plan-savings .savings-percent').textContent)).toBe(`${s.percent}%`);
    expect(flat($(w, '.plan-savings').textContent)).toContain('minder uitgeven');
    expect(flat($(w, '.plan-savings .savings-money').textContent)).toContain(`${euro(s.savedEuro)} minder materiaal dan zonder plan`);
    const min = s.savedMinutes;
    const time = min >= 60 ? `${Math.floor(min / 60)} u${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`;
    expect(flat($(w, '.plan-savings .savings-time').textContent)).toContain(`± ${time} minder tijd kwijt aan extra winkelritten`);
  });

  it('two profiles with different levels show different percentages', async () => {
    const [a, b] = [await klusplan(emma), await klusplan(jeroen)];
    expect($(a, '.savings-percent').textContent).not.toBe($(b, '.savings-percent').textContent);
  });

  it('the disclaimer starts with "Voorbeeldberekening" and names the assumptions', async () => {
    const w = await klusplan(emma);
    const note = flat($(w, '.plan-savings .savings-note').textContent);
    expect(note.startsWith('Voorbeeldberekening')).toBe(true);
    expect(note).toContain('we gaan uit van 20% overkoop en 2 extra winkelritten zonder plan');
  });

  it('the assumptions follow the level of the plan', async () => {
    const w = await klusplan(jeroen);
    expect(flat($(w, '.savings-note').textContent)).toContain('30% overkoop en 3 extra winkelritten');
  });

  it('a plan without level counts as Gemiddeld', async () => {
    const { level, ...noLevel } = emma;
    const w = await klusplan(noLevel);
    const s = planSavings('Gemiddeld', buildMaterials(emma.project, emma.width, emma.height, data).total);
    expect(flat($(w, '.savings-percent').textContent)).toBe(`${s.percent}%`);
  });

  it('has a bar with role="img" and a label that gives the percentage', async () => {
    const w = await klusplan(emma);
    const bar = $(w, '.plan-savings .savings-bar');
    expect(bar.getAttribute('role')).toBe('img');
    expect(bar.getAttribute('aria-label')).toBe(`${expected(emma).percent} procent minder uitgeven (voorbeeld)`);
  });

  it('makes no invented claims', async () => {
    const w = await klusplan(emma);
    expect(flat($(w, '.plan-savings').textContent)).not.toMatch(/garandeert|gegarandeerd/i);
  });
});

describe('styles for the savings section', () => {
  const css = read('css/styles.css');
  const rule = (sel) => css.match(new RegExp(`${sel.replace('.', '\\.')}\\s*\\{[^}]*\\}`))?.[0] ?? '';

  it('has rules for .plan-savings and a big blue .savings-percent from the tokens', () => {
    expect(rule('.plan-savings')).not.toBe('');
    const percent = rule('.savings-percent');
    expect(percent).toMatch(/font-size:\s*(?:clamp\([^)]*?)?(\d+(?:\.\d+)?)rem/);
    expect(Number(percent.match(/(\d+(?:\.\d+)?)rem/)[1])).toBeGreaterThanOrEqual(2.5);
    expect(percent).toContain('var(--');
  });

  it('uses no hex or rgb colours outside :root, and no http://', () => {
    const outsideRoot = css.replace(/:root\s*\{[^}]*\}/g, '');
    const savingsRules = outsideRoot.match(/[^{}]*savings[^{}]*\{[^}]*\}/g) ?? [];
    expect(savingsRules.length).toBeGreaterThan(0);
    for (const r of savingsRules) expect(r).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
    expect(css).not.toContain('http://');
  });
});
