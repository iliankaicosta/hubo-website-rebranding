// Review fixes for blocks D-F: unknown saved levels, room under the planner panel, paint ids.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { buildMaterials, levelPlan } from '../src/js/planner-logic.js';
import { PAINT_COLORS, PAINT_PALETTE } from '../src/js/paint-colors.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(root, 'src/js', f));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const LEVELS = ['Beginner', 'Gemiddeld', 'Gevorderd'];
const BAD_LEVELS = ['gevorderd', 'Expert', 42];
const planOf = (level) => ({ project: 'muur-schilderen', width: 500, height: 250, answer3: 'Een muur met oude verf', answer4: 'Mat', level });

describe('plan-store with an unknown level', () => {
  it.each(BAD_LEVELS)('loadPlan turns level %j into an empty level', async (level) => {
    const w = new JSDOM('', { url: 'http://localhost/' }).window;
    w.localStorage.setItem('hubo-plan:gast', JSON.stringify(planOf(level)));
    const plan = (await load('plan-store.js')).loadPlan(w.localStorage);
    expect(plan).not.toBeNull();
    expect(plan.level).toBe('');
  });

  it.each(BAD_LEVELS)('loadDraft turns level %j into an empty level', async (level) => {
    const w = new JSDOM('', { url: 'http://localhost/' }).window;
    w.localStorage.setItem('hubo-draft:gast', JSON.stringify({ ...planOf(level), step: 1 }));
    const draft = (await load('plan-store.js')).loadDraft(w.localStorage);
    expect(draft).not.toBeNull();
    expect(draft.level).toBe('');
  });

  it('keeps a known level', async () => {
    const w = new JSDOM('', { url: 'http://localhost/' }).window;
    const store = await load('plan-store.js');
    store.savePlan(w.localStorage, planOf('Gevorderd'));
    expect(store.loadPlan(w.localStorage).level).toBe('Gevorderd');
  });
});

describe('Mijn klusplan with an unknown saved level', () => {
  it.each(BAD_LEVELS)('still renders with the basic list for level %j', async (level) => {
    const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
    w.localStorage.setItem('hubo-plan:gast', JSON.stringify(planOf(level)));
    await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage });
    expect($(w, 'main#inhoud h1')).not.toBeNull();
    const rows = $$(w, 'main#inhoud table.plan-materials tbody tr');
    expect(rows.length).toBe(buildMaterials('muur-schilderen', 500, 250, data).lines.length);
    const chips = flat($(w, 'main#inhoud .plan-chips').textContent);
    for (const l of LEVELS) expect(chips).not.toContain(levelPlan('muur-schilderen', l).time);
    expect($(w, 'main#inhoud').textContent).not.toMatch(/fout|error|undefined/i);
  });
});

describe('planner step 1 with an unknown saved level', () => {
  it.each(BAD_LEVELS)('shows the summary and comparison without a chosen level for %j', async (level) => {
    const search = '?wijzig';
    const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
    w.document.body.classList.add('planner-app');
    w.localStorage.setItem('hubo-plan:gast', JSON.stringify(planOf(level)));
    (await load('planner.js')).initPlanner({ document: w.document, data, search });
    const items = $$(w, '.project-summary ul.level-compare li[data-level]');
    expect(items.map((li) => li.dataset.level)).toEqual(LEVELS);
    expect($$(w, 'ul.level-compare li[aria-current="true"]').length).toBe(0);
    expect($$(w, 'input[name="niveau"]').filter((r) => r.checked).length).toBe(0);
  });
});

describe('room under the planner panel', () => {
  // Collect every declaration of the selector with its media context, in file order.
  function declarations(css, selector) {
    const out = [];
    const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const walk = (src, media) => {
      let i = 0;
      while (i < src.length) {
        const open = src.indexOf('{', i);
        if (open < 0) break;
        const head = src.slice(i, open).trim();
        let depth = 1, j = open + 1;
        while (j < src.length && depth) depth += src[j] === '{' ? 1 : src[j] === '}' ? -1 : 0, j++;
        const body = src.slice(open + 1, j - 1);
        if (head.startsWith('@')) walk(body, `${media} ${head}`.trim());
        else if (head.split(',').map((s) => s.trim()).includes(selector)) out.push({ media, body });
        i = j;
      }
    };
    walk(clean, '');
    return out;
  }
  const bottomOf = (value) => {
    const v = value.trim().split(/\s+/);
    return v.length === 1 ? v[0] : v.length === 2 ? v[0] : v[2];
  };

  it('every padding of .planner-app .planner-columns keeps at least 120px at the bottom', () => {
    const decls = declarations(read('css/styles.css'), '.planner-app .planner-columns');
    expect(decls.length).toBeGreaterThan(0);
    for (const { media, body } of decls) {
      for (const [, prop, value] of body.matchAll(/(?:^|;|\s)(padding(?:-bottom)?)\s*:\s*([^;]+)/g)) {
        const bottom = prop === 'padding' ? bottomOf(value) : value.trim();
        expect(parseFloat(bottom), `${media || 'base'}: ${prop}: ${value}`).toBeGreaterThanOrEqual(120);
        expect(bottom).toMatch(/px$/);
      }
    }
  });
});

describe('dark paints in the advisor', () => {
  it('every id in DARK_PAINTS is a real paint colour', () => {
    const src = read('js/planner-logic.js');
    const m = src.match(/const DARK_PAINTS\s*=\s*\[([^\]]*)\]/);
    expect(m).not.toBeNull();
    const ids = [...m[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]);
    expect(ids.length).toBeGreaterThan(0);
    const known = new Set([...PAINT_PALETTE.map((p) => p.id), ...PAINT_COLORS.map(([id]) => id)]);
    for (const id of ids) expect(known.has(id), id).toBe(true);
  });
});
