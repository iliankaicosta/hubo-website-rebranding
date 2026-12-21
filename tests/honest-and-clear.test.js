// Round 1 of docs/project/optimalisaties.md (21 Dec): nothing that feels fake or unfinished, one price, one red button.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { buildMaterials, materialReason } from '../src/js/planner-logic.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const pages = readdirSync(resolve(root, 'src')).filter((f) => f.endsWith('.html'));
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const euro = (n) => `€ ${n.toFixed(2).replace('.', ',')}`;
const floor = { project: 'laminaat-leggen', width: 400, height: 300, answer3: '', answer4: '', level: 'Gemiddeld' };

async function klusplan({ plan = floor, cart = [], extra = {}, search = '' } = {}) {
  const w = new JSDOM(read('klusplan.html'), { url: `http://localhost/klusplan.html${search}` }).window;
  if (plan) w.localStorage.setItem('hubo-plan:gast', JSON.stringify(plan));
  w.localStorage.setItem('hubo-kar:gast', JSON.stringify({ ids: cart, total: 0 }));
  for (const [k, v] of Object.entries(extra)) w.localStorage.setItem(k, v);
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage, stores, search });
  return w;
}
const text = (w, sel) => flat(w.document.querySelector(sel)?.textContent);

describe('nothing unfinished on Mijn klusplan (A2, A6)', () => {
  it('shows no empty HUBO Vision block and no promise of a video', async () => {
    const w = await klusplan();
    expect(text(w, 'main')).not.toMatch(/HUBO Vision|aan te leveren|komt een korte video/i);
  });
  it('has no buttons that only say they are a concept; the plan is really saved and says so', async () => {
    const w = await klusplan();
    expect(text(w, 'main')).not.toMatch(/klusbox|Bewaar mijn plan/i);
    expect(text(w, '.plan-saved')).toBe('Bewaard op dit toestel');
  });
  it('an example project is not saved, so it does not say so', async () => {
    const w = await klusplan({ plan: null, extra: { 'hubo-profile': 'karim' }, search: '?voorbeeld=badkamer-betegelen' });
    expect(w.document.querySelector('.plan-price')).not.toBeNull();
    expect(w.document.querySelector('.plan-saved')).toBeNull();
  });
});

describe('facts instead of invented quotes on the home (A3)', () => {
  const doc = new JSDOM(read('index.html')).window.document;
  it('has no quotes and no names of invented customers', () => {
    expect(doc.querySelector('blockquote, .home-project-by')).toBeNull();
    expect(flat(doc.querySelector('.home-projects').textContent)).not.toMatch(/Emma|Jeroen|Karim|klantverhalen/);
  });
  it('the amounts on the cards are those of the planner for 12 m²', () => {
    for (const card of doc.querySelectorAll('.home-project')) {
      const id = new URL(card.querySelector('a.btn-secondary').href, 'http://x/').searchParams.get('project');
      const project = data.projects.find((p) => p.id === id);
      const { lines, total } = buildMaterials(id, 400, 300, data, project.level);
      const facts = flat(card.querySelector('.home-project-facts').textContent);
      expect(facts, id).toContain(`${lines.length} materialen voor 12 m²`);
      expect(facts, id).toContain(euro(total));
      expect(facts, id).toContain(`${project.steps.length} stappen`);
    }
  });
});

describe('one honest sentence instead of labels everywhere (A5)', () => {
  it.each(pages)('%s says in the footer that this is a school project with examples', (page) => {
    const doc = new JSDOM(read(page)).window.document;
    expect(flat(doc.querySelector('.site-footer .footer-note')?.textContent)).toBe("Dit is een schoolproject. Prijzen, voorraad, foto's, personen en lokale zaken zijn voorbeelden.");
    expect(doc.querySelector('.store-note')).toBeNull();
  });
  it('products and the plan no longer repeat it', async () => {
    const w = await klusplan();
    expect(text(w, 'main')).not.toMatch(/voorbeeldprij|voorbeeldgegevens|voorbeeldberekening/i);
    expect(read('js/producten-page.js')).not.toContain('voorbeeldprijs');
    expect(read('producten.html')).not.toContain('voor de demo');
  });
  it('ordering still says that nothing is really ordered', async () => {
    const w = await klusplan();
    w.document.querySelector('.plan-order').click();
    w.document.querySelector('.check-anyway').click();
    expect(text(w, '.plan-order-status')).toContain('Dit is een demo');
  });
});

describe('the calculation instead of an assumed saving (A7)', () => {
  it('shows no percentage saved', async () => {
    const w = await klusplan();
    expect(w.document.querySelector('.plan-savings')).toBeNull();
    expect(text(w, 'main')).not.toMatch(/bespaar|minder uitgeven/i);
    // Changed: round 2, B2: one paragraph with the materials.
    expect(text(w, '.plan-reason')).toBe(`Berekend op jouw maten. ${materialReason(floor)}`);
  });
  it.each([
    [floor, '6 pakken laminaat: 12 m² plus 10% zaagverlies is 13,2 m², en in een pak zit 2,2 m².'],
    [{ ...floor, level: 'Beginner' }, '7 pakken laminaat: 12 m² plus 10% zaagverlies is 13,2 m², en in een pak zit 2,2 m². Eén pak is reserve.'],
    [{ project: 'muur-schilderen', width: 400, height: 300, level: 'Gemiddeld' }, '1 pot muurverf: met 10 L verf je tot 50 m², jouw muur is 12 m².'],
    [{ project: 'muur-schilderen', width: 2000, height: 300, level: 'Gemiddeld' }, '2 potten muurverf: met 10 L verf je tot 50 m², jouw muur is 60 m².'],
    [{ project: 'rek-ophangen', width: 150, height: 200, level: 'Gemiddeld' }, '2 wandrekken: een rek is 80 cm breed, jouw muur 1,50 m.'],
    [{ project: 'badkamer-betegelen', width: 300, height: 240, level: 'Gevorderd' }, '8 m² tegels: 7,2 m² plus 10% snijverlies, naar boven afgerond.'],
  ])('explains the main material of %o', (plan, expected) => {
    expect(materialReason(plan)).toBe(expected);
  });
  it('names the same number as the material list', () => {
    for (const { id } of data.projects) for (const level of ['Beginner', 'Gemiddeld', 'Gevorderd']) for (const width of [90, 400, 1300]) {
      const { lines } = buildMaterials(id, width, 300, data, level);
      expect(materialReason({ project: id, width, height: 300, level }).startsWith(`${lines[0].quantity} `), `${id} ${level} ${width}`).toBe(true);
    }
  });
});

describe('one price (B1)', () => {
  // Changed: round 2, B2: the status line no longer repeats the price.
  const totals = (w) => [text(w, '.plan-price strong'), text(w, '.plan-total td')];
  it('top and table agree, with tools in the cart', async () => {
    const w = await klusplan({ cart: ['tool:meetlint'] });
    const [first, ...rest] = totals(w);
    expect(rest).toEqual([first]);
    expect(text(w, '.plan-price-note')).toMatch(/^Materiaal € [\d,]+ · gereedschap € [\d,]+$/);
  });
  it('the table shows how the total is made up when there are tools', async () => {
    const rows = (w) => [...w.document.querySelectorAll('.plan-materials tfoot tr')].map((r) => flat(r.textContent));
    const withTools = rows(await klusplan({ cart: ['tool:meetlint'] }));
    expect(withTools).toHaveLength(3);
    expect(withTools[0]).toMatch(/^Materiaal ?€ 212,20$/);
    expect(withTools[1]).toMatch(/^Gereedschap ?€ /);
    expect(rows(await klusplan())).toHaveLength(1);
  });
  it('follows when a tool goes into the cart', async () => {
    const w = await klusplan();
    const before = text(w, '.plan-price strong');
    w.document.querySelector('.tool-cart').click();
    const [first, ...rest] = totals(w);
    expect(first).not.toBe(before);
    expect(rest).toEqual([first]);
  });
  it('uses amounts changed in the cart, and shows what the plan asked', async () => {
    const extra = { 'hubo-aantallen:gast': JSON.stringify({ materials: { 'laminaat-leggen': { p06: { n: 8, need: 6 } } }, tools: {} }) };
    const w = await klusplan({ extra });
    expect(text(w, '.plan-materials tbody tr')).toContain('8× plan: 6');
    const [first, ...rest] = totals(w);
    expect(rest).toEqual([first]);
    w.document.querySelector('.plan-order').click();
    w.document.querySelector('.check-anyway').click();
    expect(text(w, '.plan-order-status')).toContain(first);
  });
  it('Mijn projecten shows that same price for your own plan', async () => {
    const plan = await klusplan({ cart: ['tool:meetlint'] });
    const w = new JSDOM(read('mijn-projecten.html'), { url: 'http://localhost/mijn-projecten.html' }).window;
    for (const [k, v] of Object.entries({ ...plan.localStorage })) w.localStorage.setItem(k, v);
    const { totalCost, loadProjects } = await load('project-state.js');
    const item = loadProjects(data, w.localStorage).find((p) => p.own);
    expect(totalCost(item, data, w.localStorage)).toBe(totals(plan)[0]);
  });
});

describe('review of round 1', () => {
  it('an example project does not count tools you picked for another job, the same as on Mijn projecten', async () => {
    const w = await klusplan({ plan: null, extra: { 'hubo-profile': 'karim', 'hubo-kar:karim': JSON.stringify({ ids: ['tool:meetlint'], total: 0 }) }, search: '?voorbeeld=muur-schilderen' });
    const { totalCost, loadProjects } = await load('project-state.js');
    const cost = totalCost(loadProjects(data, w.localStorage).find((p) => p.projectId === 'muur-schilderen'), data, w.localStorage);
    expect([text(w, '.plan-price strong'), text(w, '.plan-total td')]).toEqual([cost, cost]);
    w.document.querySelector('.plan-order').click();
    expect(text(w, '.plan-order-status')).toContain(cost);
  });
  it('the note under the price is also true when you took materials out', async () => {
    expect(text(await klusplan(), '.plan-price-note')).toBe('Materiaal, zonder gereedschap');
  });
  it('the calculation never contradicts itself by rounding', () => {
    expect(materialReason({ project: 'laminaat-leggen', width: 51, height: 393, level: 'Gemiddeld' })).toContain('is 2,21 m²');
    expect(materialReason({ project: 'muur-schilderen', width: 516, height: 969, level: 'Gemiddeld' })).toContain('is 50,01 m²');
  });
  it('the planner hides the footer, so it says itself that prices and the room scan are examples', async () => {
    const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html' }).window;
    await (await load('planner.js')).initPlanner({ document: w.document, data, storage: w.localStorage, search: '' });
    expect(text(w, '.planner .planner-note')).toBe('Schoolproject: de prijzen en de kamerscan zijn voorbeelden.');
  });
});

describe('you see where you are (B5)', () => {
  it('underlines the current page in the menu in brand red', () => {
    expect(css).toMatch(/\.menu a\[aria-current="page"\] \{[^}]*underline 3px var\(--color-accent\)/);
  });
});

describe('phone (B8, B9)', () => {
  it('the advisor button moves to the top bar, away from the answers', () => {
    expect(css).toMatch(/@media \(max-width: 899px\) \{[^@]*\.advisor-fab \{[^}]*top:[^}]*bottom: auto/);
  });
  it('shows the QR code on a wide screen and the walking route on a phone', async () => {
    const w = await klusplan();
    expect(w.document.querySelector('.plan-route-link').getAttribute('href')).toBe('in-de-winkel.html#route');
    expect(css).toMatch(/\.plan-route-link \{[^}]*display: none/);
    expect(css).toMatch(/@media \(max-width: 47\.99em\) \{[^@]*\.plan-qr-row \{ display: none; \}[^@]*\.plan-route-link \{ display: flex; \}/);
  });
});

describe('one red button (C1)', () => {
  it('the button in the header is brand blue, so red is for the main action of the page', () => {
    expect(css).toMatch(/\.btn-start \{[^}]*background: var\(--color-blue\)/);
    expect(css).toMatch(/\.menu-start a \{[^}]*background: var\(--color-blue\)/);
  });
  it('Mijn klusplan has one: order', async () => {
    const w = await klusplan();
    expect([...w.document.querySelectorAll('main .btn-primary')].map((b) => flat(b.textContent))).toEqual(['Ik ga bestellen']);
  });
  it('repeated buttons on cards are secondary', () => {
    expect(read('js/inspiratie-page.js')).toContain("className: 'btn-secondary', href: `klusplanner.html?project=");
    expect(read('js/winkel-page.js')).toContain("button('btn-secondary', 'Maak een afspraak'");
  });
  it('Mijn projecten has one: the first running job', async () => {
    const w = new JSDOM(read('mijn-projecten.html'), { url: 'http://localhost/mijn-projecten.html' }).window;
    w.localStorage.setItem('hubo-profile', 'jeroen');
    await (await load('projects-page.js')).initProjectsPage({ document: w.document, data, storage: w.localStorage });
    const red = [...w.document.querySelectorAll('main .btn-primary')];
    expect(red).toHaveLength(1);
    expect(red[0].closest('.project-card')).toBe(w.document.querySelector('.project-card'));
  });
});
