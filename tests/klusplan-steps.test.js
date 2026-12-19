// Ronde 4, story 2 part B (US-03.5): steps per level, actions, example QR code, help, store and end result.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));

const muurPlan = { project: 'muur-schilderen', width: 500, height: 260, answer3: 'Een muur met oude verf', answer4: 'Zijdeglans', level: 'Beginner' };
const badkamerPlan = { project: 'badkamer-betegelen', width: 300, height: 240, answer3: 'Alleen de wand', answer4: 'Grijs', level: 'Beginner' };

const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const projectOf = (plan) => data.projects.find((p) => p.id === plan.project);
const advisorOf = (plan) => data.advisors.find((a) => a.id === projectOf(plan).advisorId);
const stepsOf = (plan) => {
  const { steps } = projectOf(plan);
  expect(steps, `steps of ${plan.project} in mockdata.json`).toBeInstanceOf(Array);
  return steps;
};
const follows = (w, first, second) => {
  const a = $(w, first);
  const b = $(w, second);
  expect(a, first).not.toBeNull();
  expect(b, second).not.toBeNull();
  return Boolean(a.compareDocumentPosition(b) & w.Node.DOCUMENT_POSITION_FOLLOWING);
};

async function open(plan) {
  const w = new JSDOM(htmlOf('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
  const { savePlan } = await load('plan-store.js');
  savePlan(w.localStorage, plan);
  const { initKlusplan } = await load('klusplan.js');
  await initKlusplan({ document: w.document, data, storage: w.localStorage });
  return w;
}

describe('steps in the mock data', () => {
  it.each(data.projects.map((p) => [p.id, p]))('%s has 5 or 6 steps with title, explanation, short text and tip', (_id, project) => {
    expect(project.steps, 'steps').toBeInstanceOf(Array);
    expect([5, 6]).toContain(project.steps.length);
    for (const step of project.steps) {
      for (const key of ['title', 'explanation', 'short', 'tip']) {
        expect(typeof step[key], key).toBe('string');
        expect(step[key].trim(), key).not.toBe('');
      }
      expect(step.short.length).toBeLessThan(step.explanation.length);
    }
  });

  it('painting a wall has the six steps of the wireframe', () => {
    expect(stepsOf(muurPlan)).toHaveLength(6);
  });
});

describe('steps for a beginner', () => {
  it('the steps come after the material list', async () => {
    const w = await open(muurPlan);
    expect(follows(w, 'table.plan-materials', 'section.plan-steps')).toBe(true);
  });

  it.each(['', 'Beginner'])('with level "%s" every step is a closed block named "Stap N: title"', async (level) => {
    const w = await open({ ...muurPlan, level });
    const blocks = $$(w, 'section.plan-steps details.plan-step');
    expect(blocks.map((d) => flat(d.querySelector('summary')?.textContent))).toEqual(stepsOf(muurPlan).map((s, i) => `Stap ${i + 1}: ${s.title}`));
    expect(blocks.every((d) => !d.open)).toBe(true);
  });

  it('every step holds its full explanation', async () => {
    const w = await open(muurPlan);
    const blocks = $$(w, 'section.plan-steps details.plan-step');
    const steps = stepsOf(muurPlan);
    expect(blocks).toHaveLength(steps.length);
    steps.forEach((s, i) => expect(flat(blocks[i].textContent)).toContain(flat(s.explanation)));
  });

  it('every step holds a tip from the advisor of the project', async () => {
    const w = await open(badkamerPlan);
    const steps = stepsOf(badkamerPlan);
    const tips = $$(w, 'section.plan-steps details.plan-step').map((d) => flat(d.querySelector('.plan-tip')?.textContent));
    expect(tips).toHaveLength(steps.length);
    steps.forEach((s, i) => {
      expect(tips[i]).toContain(flat(s.tip));
      expect(tips[i]).toContain(advisorOf(badkamerPlan).name);
    });
  });

  it('every step has a place for a subtitled video', async () => {
    const w = await open(muurPlan);
    const blocks = $$(w, 'section.plan-steps details.plan-step');
    expect(blocks).toHaveLength(stepsOf(muurPlan).length);
    for (const d of blocks) expect(d.querySelector('.plan-video')?.textContent).toMatch(/ondertit/i);
  });
});

describe('steps for an intermediate DIYer', () => {
  const plan = { ...muurPlan, level: 'Gemiddeld' };

  it('every step is a closed block with the short text', async () => {
    const w = await open(plan);
    const blocks = $$(w, 'section.plan-steps details.plan-step');
    const steps = stepsOf(plan);
    expect(blocks).toHaveLength(steps.length);
    steps.forEach((s, i) => {
      expect(blocks[i].open).toBe(false);
      expect(flat(blocks[i].textContent)).toContain(flat(s.short));
    });
  });

  it('every step has a place for a subtitled video', async () => {
    const w = await open(plan);
    const blocks = $$(w, 'section.plan-steps details.plan-step');
    expect(blocks).toHaveLength(stepsOf(plan).length);
    for (const d of blocks) expect(d.querySelector('.plan-video')?.textContent).toMatch(/ondertit/i);
  });

  it('there is no long explanation and no tip', async () => {
    const w = await open(plan);
    const section = $(w, 'section.plan-steps');
    expect(section).not.toBeNull();
    for (const s of stepsOf(plan)) expect(flat(section.textContent)).not.toContain(flat(s.explanation));
    expect(section.querySelector('.plan-tip')).toBeNull();
  });
});

describe('steps for an experienced DIYer', () => {
  const plan = { ...muurPlan, level: 'Gevorderd' };

  it('there is one closed block with only a numbered list of the titles', async () => {
    const w = await open(plan);
    const blocks = $$(w, 'section.plan-steps details');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].classList.contains('plan-steps-short')).toBe(true);
    expect(blocks[0].open).toBe(false);
    expect([...blocks[0].querySelectorAll('ol li')].map((li) => flat(li.textContent))).toEqual(stepsOf(plan).map((s) => s.title));
  });

  it('there is no explanation, short text or tip', async () => {
    const w = await open(plan);
    const section = $(w, 'section.plan-steps');
    expect(section).not.toBeNull();
    for (const s of stepsOf(plan)) {
      for (const key of ['explanation', 'short', 'tip']) expect(flat(section.textContent), key).not.toContain(flat(s[key]));
    }
    expect(section.querySelector('.plan-tip')).toBeNull();
  });
});

describe('changing the answers', () => {
  async function planner(saved) {
    const search = '?wijzig=1';
    const w = new JSDOM(htmlOf('klusplanner.html'), { url: 'http://localhost/klusplanner.html' + search }).window;
    const { savePlan } = await load('plan-store.js');
    if (saved) savePlan(w.localStorage, saved);
    const { initPlanner } = await load('planner.js');
    initPlanner({ document: w.document, data, search });
    return w;
  }
  const next = (w) => $$(w, 'button').find((b) => flat(b.textContent) === 'Volgende').click();

  it('the klusplan links to "Wijzig mijn antwoorden"', async () => {
    const w = await open(muurPlan);
    const link = $$(w, 'main#inhoud a').find((a) => flat(a.textContent) === 'Wijzig mijn antwoorden');
    expect(link?.getAttribute('href')).toBe('klusplanner.html?wijzig=1');
  });

  it('the planner opens at step 1 with the saved project and level filled in', async () => {
    const w = await planner({ ...muurPlan, level: 'Gemiddeld' });
    expect(flat($(w, '.step-count').textContent)).toBe('Stap 1 van 4');
    expect($(w, '#project').value).toBe('muur-schilderen');
    expect($(w, 'input[name="niveau"]:checked')?.value).toBe('Gemiddeld');
  });

  it('only the level has to change to reach a new klusplan', async () => {
    const w = await planner(muurPlan);
    const radio = $$(w, 'input[name="niveau"]').find((r) => r.value === 'Gevorderd');
    radio.checked = true;
    radio.dispatchEvent(new w.Event('change', { bubbles: true }));
    next(w);
    expect($(w, '#breedte')?.value).toBe('5,00');
    expect($(w, '#hoogte')?.value).toBe('2,60');
    next(w);
    expect($(w, 'input[name="antwoord3"]:checked')?.value).toBe(muurPlan.answer3);
    next(w);
    expect($(w, 'input[name="antwoord4"]:checked')?.value).toBe(muurPlan.answer4);
    w.document.addEventListener('click', (e) => e.preventDefault());
    $$(w, 'a').find((a) => flat(a.textContent) === 'Bekijk mijn klusplan').click();
    const { loadPlan } = await load('plan-store.js');
    expect(loadPlan(w.localStorage)).toEqual({ ...muurPlan, level: 'Gevorderd' });
  });

  it('without a saved plan it is a fresh planner', async () => {
    const w = await planner(null);
    expect(flat($(w, '.step-count').textContent)).toBe('Stap 1 van 4');
    expect($(w, '#project').value).toBe('');
    expect($(w, 'input[name="niveau"]:checked')).toBeNull();
  });
});

describe('price and actions', () => {
  it.each(['Reserveer mijn klusbox', 'Bewaar mijn plan'])('"%s" shows a concept notice and no form or payment fields (TC-03.5.c)', async (label) => {
    const w = await open(muurPlan);
    const button = $$(w, '.plan-actions button').find((b) => flat(b.textContent) === label);
    expect(button, label).toBeDefined();
    const notice = () => flat($$(w, 'main#inhoud [role="status"]').map((n) => n.textContent).join(' '));
    expect($(w, 'main#inhoud [role="status"]'), 'live region exists before the click').not.toBeNull();
    expect(notice()).not.toMatch(/voorbeeld|concept/i);
    button.click();
    expect(notice()).toMatch(/voorbeeld|concept/i);
    expect($$(w, 'main#inhoud form, main#inhoud input:not(.tool-item input[type=checkbox]), main#inhoud select, main#inhoud textarea, main#inhoud iframe')).toEqual([]);
  });

  it('"Vraag advies of vakman" links to the store page', async () => {
    const w = await open(muurPlan);
    const link = $$(w, '.plan-actions a').find((a) => flat(a.textContent) === 'Vraag advies of vakman');
    expect(link?.getAttribute('href')).toBe('winkel.html');
  });

  it('the guide price equals the total of the material list', async () => {
    const w = await open(muurPlan);
    const total = flat($(w, '.plan-total td').textContent);
    expect(total).toMatch(/€ \d+,\d{2}/);
    expect(flat($(w, '.plan-price')?.textContent)).toContain(total);
  });
});

describe('QR code', () => {
  it('the guest QR code with alt text stands above the material list (TC-03.5.d)', async () => {
    const w = await open(muurPlan);
    expect(follows(w, 'main#inhoud img.plan-qr', 'table.plan-materials')).toBe(true);
    const img = $(w, 'img.plan-qr');
    expect(img.getAttribute('src')).toBe('assets/images/qr-gast.svg');
    expect(img.getAttribute('alt')).toMatch(/QR/i);
    expect(existsSync(resolve(root, 'src/assets/images/qr-gast.svg'))).toBe(true);
  });
});

describe('"Doe het niet alleen"', () => {
  it('shows the advisor of the project after the steps', async () => {
    const w = await open(badkamerPlan);
    expect(follows(w, 'section.plan-steps', 'section.plan-help')).toBe(true);
    const help = $(w, 'section.plan-help');
    const advisor = advisorOf(badkamerPlan);
    expect(flat(help.querySelector('h2, h3')?.textContent)).toContain('Doe het niet alleen');
    expect(flat(help.textContent)).toContain(advisor.name);
    const img = help.querySelector(`img[src="${advisor.image.src}"]`);
    expect(img?.getAttribute('alt')).toBe(advisor.image.alt);
  });

  it('links to the store page to plan an appointment', async () => {
    const w = await open(muurPlan);
    const link = $$(w, 'section.plan-help a').find((a) => flat(a.textContent) === 'Plan een afspraak');
    expect(link?.getAttribute('href')).toBe('winkel.html');
  });

  it('HUBO Vision is a placeholder without invented prices or numbers', async () => {
    const w = await open(muurPlan);
    const text = flat($(w, 'section.plan-help .plan-placeholder')?.textContent);
    expect(text).toContain('HUBO Vision');
    expect(text).toMatch(/nog aan te leveren/i);
    expect(text).not.toMatch(/[€\d]/);
  });
});

describe('"Haal het op"', () => {
  it.each([muurPlan, badkamerPlan])('$project shows name, address and opening hours of the store of its advisor', async (plan) => {
    const w = await open(plan);
    const section = $(w, 'section.plan-store');
    expect(section, 'section.plan-store').not.toBeNull();
    const text = flat(section.textContent);
    const store = data.stores.find((s) => s.id === advisorOf(plan).storeId);
    expect(text).toContain('Haal het op');
    for (const value of [store.name, store.address, store.openingHours]) expect(text).toContain(value);
  });
});

describe('end result', () => {
  it('shows the wall with the saved sizes', async () => {
    const w = await open(muurPlan);
    const figure = $(w, 'main#inhoud figure.room-panel[data-final]');
    expect(figure, 'figure.room-panel[data-final]').not.toBeNull();
    expect(flat(figure.querySelector('.room-size')?.textContent)).toBe('5,00 × 2,60 m');
  });

  it('is a still image: no roller, no pause button, no style switch', async () => {
    const w = await open(muurPlan);
    expect($(w, 'figure.room-panel[data-final]'), 'figure.room-panel[data-final]').not.toBeNull();
    expect($$(w, '.paint-pause, .paint-switch, .paint-roller')).toEqual([]);
  });
});

describe('contrast of the step 4 link', () => {
  it('"Bekijk mijn klusplan" is large bold text, so white on brand red is readable', async () => {
    const html = htmlOf('klusplanner.html').replace('</head>', `<style>${htmlOf('css/styles.css')}</style></head>`);
    const w = new JSDOM(html, { url: 'http://localhost/klusplanner.html' }).window;
    const { initPlanner } = await load('planner.js');
    initPlanner({ document: w.document, data, search: '?project=muur-schilderen' });
    const next = () => $$(w, 'button').find((b) => flat(b.textContent) === 'Volgende').click();
    next();
    next();
    const radio = $(w, 'input[name="antwoord3"]');
    radio.checked = true;
    radio.dispatchEvent(new w.Event('change', { bubbles: true }));
    next();
    const link = $(w, '.planner a.btn-primary');
    expect(flat(link?.textContent)).toBe('Bekijk mijn klusplan');
    const style = w.getComputedStyle(link);
    expect(Number(style.fontWeight === 'bold' ? 700 : style.fontWeight)).toBeGreaterThanOrEqual(700);
    // jsdom resolves rem to px (1rem = 16px).
    const rem = parseFloat(style.fontSize) / (style.fontSize.endsWith('rem') ? 1 : 16);
    expect(rem).toBeGreaterThanOrEqual(1.1875);
  });
});
