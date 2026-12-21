// Ronde 4, story 2 part A (US-03.5): the page "Mijn klusplan" with summary and material list.
// Steps per level, QR code, action buttons and HUBO Vision are NOT covered here (part B).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const htmlOf = (file) => readFileSync(resolve(root, 'src', file), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));

const emmaPlan = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Gemiddeld' };
const karimPlan = { project: 'badkamer-betegelen', width: 300, height: 240, answer3: 'Alleen de wand', answer4: 'Grijs', level: 'Gevorderd' };

const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const page = () => new JSDOM(htmlOf('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;

async function open(plan) {
  const w = page();
  if (plan) {
    const { savePlan } = await load('plan-store.js');
    savePlan(w.localStorage, plan);
  }
  const { initKlusplan } = await load('klusplan.js');
  await initKlusplan({ document: w.document, data, storage: w.localStorage });
  return w;
}
const rows = (w) => $$(w, 'main#inhoud table.plan-materials tbody tr').map((tr) => flat([...tr.children].map((c) => c.textContent).join(' ')));
const chips = (w) => {
  const el = $(w, 'main#inhoud .plan-chips');
  expect(el, '.plan-chips').not.toBeNull();
  return flat([...el.children].map((c) => c.textContent).join(' | '));
};

describe('Mijn klusplan with a saved plan', () => {
  it('the heading says "Jouw klusplan" and names the job', async () => {
    const w = await open(emmaPlan);
    const headings = $$(w, 'main#inhoud h1');
    expect(headings.length).toBe(1);
    expect(flat(headings[0].textContent)).toContain('Jouw klusplan');
    expect(flat(headings[0].textContent).toLowerCase()).toContain('muur schilderen');
  });

  it('the placeholder announcement is gone', async () => {
    const w = await open(emmaPlan);
    expect(flat($(w, 'main#inhoud').textContent)).not.toMatch(/volgende ronde/i);
  });

  it.each([
    ['the area', '12,0 m²'],
    ['the answer of step 3', 'Een muur met oude verf'],
    ['the answer of step 4', 'Mat'],
    ['the chosen level', 'Gemiddeld'],
  ])('the summary shows %s', async (_what, text) => {
    expect(chips(await open(emmaPlan))).toContain(text);
  });

  it('an unanswered step 4 leaves no chip behind', async () => {
    const withAnswer = (await open(emmaPlan)).document.querySelector('.plan-chips')?.children.length;
    const w = await open({ ...emmaPlan, answer4: '' });
    expect(chips(w)).not.toContain('Mat');
    expect($(w, '.plan-chips').children.length).toBe(withAnswer - 1);
  });

  it('no chosen level counts as Beginner', async () => {
    expect(chips(await open({ ...emmaPlan, level: '' }))).toContain('Beginner');
  });

  it('there is one row per material', async () => {
    expect(rows(await open(emmaPlan))).toHaveLength(5);
  });

  it.each([
    ['name', 'Muurverf mat wit 10 L'],
    ['quantity', '1×'],
    ['place in the shop', 'Gang 3, B2'],
    ['price', '€ 54,95'],
    ['stock', 'wit 10 L 24 1×'], // only the number (Ilian, 21 dec)
  ])('a material row shows the %s (TC-03.5.a)', async (_what, text) => {
    expect(rows(await open(emmaPlan))[0]).toContain(text);
  });

  it('the price of a row is the price for the whole quantity', async () => {
    const roller = rows(await open(emmaPlan))[2];
    expect(roller).toContain('2×');
    expect(roller).toContain('€ 13,90');
  });

  it('a product without stock shows 0 (Ilian, 21 dec: only the number)', async () => {
    const grout = rows(await open(karimPlan)).find((r) => r.includes('Voegmortel'));
    expect(grout).toContain('grijs 5 kg 0 1×');
    expect(grout).not.toContain('0 op voorraad');
  });

  it.each([
    ['4 x 3 m', emmaPlan, '€ 108,27'],
    ['12 x 5 m', { ...emmaPlan, width: 1200, height: 500 }, '€ 193,17'],
  ])('the total for a wall of %s is the sum of the rows (TC-03.5.b)', async (_size, plan, total) => {
    const w = await open(plan);
    expect(flat($(w, 'main#inhoud .plan-total')?.textContent)).toContain(total);
  });

  it('starting the page twice shows the plan once', async () => {
    const w = await open(emmaPlan);
    const { initKlusplan } = await load('klusplan.js');
    await initKlusplan({ document: w.document, data, storage: w.localStorage });
    expect($$(w, 'main#inhoud h1').length).toBe(1);
    expect($$(w, 'main#inhoud table.plan-materials').length).toBe(1);
  });
});

describe('Mijn klusplan without a saved plan', () => {
  it('says there is no plan yet and links to the planner', async () => {
    const w = await open(null);
    const main = $(w, 'main#inhoud');
    expect(flat(main.textContent)).toMatch(/nog geen (klus)?plan/i);
    expect(main.querySelector('a[href="klusplanner.html"]')).not.toBeNull();
  });

  it('shows no material list and no total', async () => {
    const w = await open(null);
    expect($(w, 'table.plan-materials')).toBeNull();
    expect($(w, '.plan-total')).toBeNull();
  });
});

describe('switching profile on Mijn klusplan', () => {
  async function twoPlans() {
    const w = page();
    const { savePlan } = await load('plan-store.js');
    const { setStoredProfileId } = await load('profile.js');
    setStoredProfileId(w.localStorage, 'karim');
    savePlan(w.localStorage, karimPlan);
    setStoredProfileId(w.localStorage, 'emma');
    savePlan(w.localStorage, emmaPlan);
    const { initProfileMenu } = await load('profile-menu.js');
    const { initKlusplan } = await load('klusplan.js');
    initProfileMenu(w.document, w.localStorage, data);
    await initKlusplan({ document: w.document, data, storage: w.localStorage });
    return w;
  }

  it('shows the plan of the other profile', async () => {
    const w = await twoPlans();
    $(w, 'button[data-profile="karim"]').click();
    await vi.waitFor(() => expect(flat($(w, 'main#inhoud h1').textContent).toLowerCase()).toContain('betegelen'));
    expect(flat($(w, 'main#inhoud').textContent)).not.toContain('Muurverf');
  });

  it('shows the empty state for a profile without a plan', async () => {
    const w = await twoPlans();
    $(w, 'button[data-profile="jeroen"]').click();
    await vi.waitFor(() => expect($(w, 'table.plan-materials')).toBeNull());
    expect($(w, 'main#inhoud a[href="klusplanner.html"]')).not.toBeNull();
  });
});

describe('from the planner to Mijn klusplan', () => {
  it('clicking "Bekijk mijn klusplan" saves the project, sizes, answers and level', async () => {
    const search = '?project=muur-schilderen';
    const w = new JSDOM(htmlOf('klusplanner.html'), { url: 'http://localhost/klusplanner.html' + search }).window;
    const { initPlanner } = await load('planner.js');
    initPlanner({ document: w.document, data, search });
    const next = () => $$(w, 'button').find((b) => flat(b.textContent) === 'Volgende').click();
    const choose = (name, value) => {
      const radio = $$(w, `input[name="${name}"]`).find((r) => r.value === value);
      radio.checked = true;
      radio.dispatchEvent(new w.Event('change', { bubbles: true }));
    };
    choose('niveau', 'Gevorderd');
    next();
    const width = $(w, '#breedte');
    width.value = '5,25';
    width.dispatchEvent(new w.Event('input', { bubbles: true }));
    next();
    choose('antwoord3', 'Een muur met oude verf');
    next();
    choose('antwoord4', 'Zijdeglans');
    w.document.addEventListener('click', (e) => e.preventDefault());
    $$(w, 'a').find((a) => flat(a.textContent) === 'Bekijk mijn klusplan').click();
    const { loadPlan } = await load('plan-store.js');
    expect(loadPlan(w.localStorage)).toEqual({ project: 'muur-schilderen', width: 525, height: 300, answer3: 'Een muur met oude verf', answer4: 'Zijdeglans', level: 'Gevorderd' });
  });
});

describe('klusplan.html in the browser', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('loads js/klusplan.js as a module', () => {
    expect($(page(), 'script[type="module"][src="js/klusplan.js"]')).not.toBeNull();
  });

  it('the script starts by itself with data/mockdata.json', async () => {
    const w = page();
    const { savePlan } = await load('plan-store.js');
    savePlan(w.localStorage, emmaPlan);
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => data }));
    vi.stubGlobal('window', w);
    vi.stubGlobal('document', w.document);
    vi.stubGlobal('localStorage', w.localStorage);
    vi.stubGlobal('fetch', fetchMock);
    vi.resetModules();
    await load('klusplan.js');
    await vi.waitFor(() => expect($(w, 'table.plan-materials')).not.toBeNull());
    expect(fetchMock).toHaveBeenCalledWith('data/mockdata.json');
  });
});
