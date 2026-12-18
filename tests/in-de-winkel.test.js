// Ronde 5, story 2 (US-05.1 + US-05.2): show the plan to an expert and walk the route through the store.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { buildMaterials } from '../src/js/planner-logic.js';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (file) => import(/* @vite-ignore */ resolve(src, 'js', file));

const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const windowFor = (file = 'in-de-winkel.html') => new JSDOM(read(file), { url: `http://localhost/${file}` }).window;
const visible = (w, sel) => [...w.document.querySelectorAll(sel)].filter((el) => !el.closest('[hidden]'));
const find = (w, sel, text) => visible(w, sel).find((el) => flat(el.textContent) === text);
const main = (w) => w.document.querySelector('main');

const savedPlan = { project: 'muur-schilderen', width: 500, height: 250, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Beginner' };

function go(w, hash) {
  w.history.replaceState(null, '', `${w.location.pathname}${hash}`);
  w.dispatchEvent(new w.Event('hashchange'));
}

async function open({ profile, plan, search = '', hash = '', mockdata = data } = {}) {
  const w = windowFor();
  if (profile) w.localStorage.setItem('hubo-profile', profile);
  if (plan) w.localStorage.setItem(`hubo-plan:${profile ?? 'gast'}`, JSON.stringify(plan));
  if (hash) w.history.replaceState(null, '', hash);
  (await load('profile-menu.js')).initProfileMenu(w.document, w.localStorage, mockdata);
  const { initInStorePage } = await load('in-de-winkel.js');
  await initInStorePage({ document: w.document, data: mockdata, storage: w.localStorage, search });
  return w;
}

// Jeroen's first project is the laminate job: three products (p06, p07, p08).
function withProducts(changes) {
  const copy = structuredClone(data);
  for (const product of copy.products) Object.assign(product, changes[product.id]);
  return copy;
}
const route = (mockdata = withProducts({ p06: { aisle: '5' }, p07: { aisle: '2' }, p08: { aisle: '9' } })) =>
  open({ profile: 'jeroen', hash: '#route', mockdata });
const nameOf = (id) => data.products.find((p) => p.id === id).name;
const listedNames = (w) => {
  const items = visible(w, 'main .route-list li');
  return items.map((li) => data.products.find((p) => li.textContent.includes(p.name))?.name);
};
const next = (w) => flat(visible(w, 'main .route-next')[0]?.textContent);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('the page in-de-winkel.html', () => {
  it('has the same header and footer as the store page, without a current menu item', () => {
    const w = windowFor();
    const store = windowFor('winkel.html');
    store.document.querySelector('[aria-current]').removeAttribute('aria-current');
    for (const sel of ['body > header', 'body > footer']) {
      expect(flat(w.document.querySelector(sel).outerHTML)).toBe(flat(store.document.querySelector(sel).outerHTML));
    }
  });

  it('starts by itself with data/mockdata.json', async () => {
    const w = windowFor();
    w.localStorage.setItem('hubo-profile', 'karim');
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => data }));
    for (const [key, value] of Object.entries({ window: w, document: w.document, localStorage: w.localStorage, location: w.location, fetch: fetchMock })) vi.stubGlobal(key, value);
    vi.resetModules();
    expect(w.document.querySelector('main#inhoud[data-page="in-de-winkel"]')).not.toBeNull();
    expect(w.document.querySelector('script[type="module"][src="js/in-de-winkel.js"]')).not.toBeNull();
    await load('in-de-winkel.js');
    await vi.waitFor(() => expect(flat(main(w).textContent)).toContain('Toon je plan aan een expert'));
    expect(fetchMock).toHaveBeenCalledWith('data/mockdata.json');
  });
});

describe('which plan is shown', () => {
  const total = (project, width, height, level) => buildMaterials(project, width, height, data, level).total.toFixed(2).replace('.', ',');

  it('shows the saved plan of the active profile when there is one', async () => {
    const w = await open({ profile: 'karim', plan: savedPlan });
    expect(flat(main(w).textContent)).toContain(total('muur-schilderen', 500, 250, 'Beginner'));
  });

  it('TC-05.1.e: without a saved plan, ?profiel=karim shows the example plan of Karim', async () => {
    const w = await open({ search: '?profiel=karim' });
    expect(w.localStorage.getItem('hubo-profile')).toBe('karim');
    expect(flat(main(w).textContent)).toMatch(/betegelen/i);
    expect(flat(main(w).textContent)).toContain(total('badkamer-betegelen', 300, 250, 'Gevorderd'));
  });

  it('uses the answers of a draft when the first project is not finished', async () => {
    const w = await open({ profile: 'emma' });
    expect(flat(main(w).textContent)).toMatch(/schilderen/i);
    expect(flat(main(w).textContent)).toContain(total('muur-schilderen', 460, 260, 'Beginner'));
  });

  it('ignores an unknown profile id in the link', async () => {
    const w = await open({ profile: 'emma', search: '?profiel=hacker' });
    expect(w.localStorage.getItem('hubo-profile')).toBe('emma');
    expect(flat(main(w).textContent)).toMatch(/schilderen/i);
  });

  it('without a profile and without a plan there is a link to the klusplanner', async () => {
    const w = await open();
    expect(visible(w, 'main a[href="klusplanner.html"]')).toHaveLength(1);
    expect(visible(w, 'main img[src*="qr-"]')).toHaveLength(0);
  });

  it('switching profile in the header shows the plan of that profile', async () => {
    const w = await open({ search: '?profiel=karim' });
    w.document.querySelector('header button[data-profile="jeroen"]').click();
    expect(flat(main(w).textContent)).toMatch(/laminaat/i);
    expect(flat(main(w).textContent)).not.toMatch(/betegelen/i);
  });
});

describe('screen 1: show the plan to an expert', () => {
  const sizes = (w) => flat(visible(w, 'main .expert-sizes').map((el) => el.textContent).join(' '));
  const toggle = (w) => visible(w, 'main input[type="checkbox"][role="switch"]')[0];

  it('TC-05.1.a: shows the heading and a summary with job, number of products and total price', async () => {
    const w = await open({ profile: 'karim' });
    expect(visible(w, 'h1').map((h) => flat(h.textContent))).toEqual(['Toon je plan aan een expert']);
    const { lines, total } = buildMaterials('badkamer-betegelen', 300, 250, data, 'Gevorderd');
    const text = flat(main(w).textContent);
    expect(text).toMatch(/betegelen/i);
    expect(text).toContain(`${lines.length} producten`);
    expect(text).toContain(total.toFixed(2).replace('.', ','));
  });

  it.each(['emma', 'jeroen', 'karim'])('TC-05.1.a: shows the QR code of %s, with alt text', async (profile) => {
    const w = await open({ profile });
    const img = visible(w, `main img[src="assets/images/qr-${profile}.svg"]`)[0];
    expect(flat(img?.getAttribute('alt'))).toMatch(/QR/i);
    expect(existsSync(resolve(src, img.getAttribute('src')))).toBe(true);
  });

  it('TC-05.1.a: a guest with a saved plan gets the guest QR code', async () => {
    const w = await open({ plan: savedPlan });
    expect(visible(w, 'main img[src="assets/images/qr-gast.svg"]')).toHaveLength(1);
  });

  it('TC-05.1.a: has a field for my question to the expert', async () => {
    const w = await open({ profile: 'karim' });
    const field = visible(w, 'main textarea')[0];
    expect(flat(field?.labels[0]?.textContent)).toBe('Mijn vraag voor de expert');
  });

  it('TC-05.1.b: "Deel mijn maten" is off at the start and no sizes are shown', async () => {
    const w = await open({ profile: 'karim' });
    expect(flat(toggle(w)?.labels[0]?.textContent)).toBe('Deel mijn maten');
    expect(toggle(w).checked).toBe(false);
    expect(sizes(w)).toBe('');
    expect(flat(main(w).textContent)).not.toMatch(/3,00|2,50 m/);
    expect(visible(w, 'main img[src*="foto"], main img[src*="photo"]')).toHaveLength(0);
  });

  it.each([
    ['karim', 'hoogte', '3,00', '2,50'],
    ['jeroen', 'lengte', '5,00', '4,00'],
  ])('TC-05.1.b: turning it on shows width and second size for %s (%s), turning it off hides them again', async (profile, name, width, second) => {
    const w = await open({ profile });
    toggle(w).click();
    expect(sizes(w)).toMatch(/breedte/i);
    expect(sizes(w).toLowerCase()).toContain(name);
    expect(sizes(w)).toContain(width);
    expect(sizes(w)).toContain(second);
    toggle(w).click();
    expect(sizes(w)).toBe('');
  });

  it('TC-05.1.c: "Roep een expert" shows a concept confirmation and sends nothing', async () => {
    const w = await open({ profile: 'karim' });
    const sent = vi.fn();
    w.fetch = sent;
    vi.stubGlobal('fetch', sent);
    expect(main(w).textContent).not.toMatch(/concept/i);
    find(w, 'main button', 'Roep een expert').click();
    expect(flat(visible(w, 'main [role="status"]').map((el) => el.textContent).join(' '))).toMatch(/concept/i);
    expect(sent).not.toHaveBeenCalled();
  });

  it('"Start mijn looproute" leads to the route', async () => {
    const w = await open({ profile: 'karim' });
    expect(find(w, 'main a', 'Start mijn looproute')?.getAttribute('href')).toBe('#route');
  });
});

describe('QR code on Mijn klusplan', () => {
  async function openPlan(profile) {
    const w = windowFor('klusplan.html');
    if (profile) w.localStorage.setItem('hubo-profile', profile);
    w.localStorage.setItem(`hubo-plan:${profile ?? 'gast'}`, JSON.stringify(savedPlan));
    const { initKlusplan } = await load('klusplan.js');
    await initKlusplan({ document: w.document, data, storage: w.localStorage });
    return w;
  }

  it.each([['emma', 'emma'], [undefined, 'gast']])('TC-05.1.d: with profile %s the QR code is qr-%s.svg and no longer says it does not work', async (profile, id) => {
    const w = await openPlan(profile);
    expect(w.document.querySelector('img.plan-qr')?.getAttribute('src')).toBe(`assets/images/qr-${id}.svg`);
    expect(main(w).textContent).not.toMatch(/werkt nog niet/i);
  });

  it('TC-05.1.d: there is also a link "Toon in de winkel"', async () => {
    const w = await openPlan('emma');
    expect(find(w, 'main a', 'Toon in de winkel')?.getAttribute('href')).toBe('in-de-winkel.html');
  });
});

describe('sortRoute', () => {
  const sorted = async (lines) => (await load('in-de-winkel.js')).sortRoute(lines);
  const line = (aisle, shelf) => ({ aisle, shelf });

  it('TC-05.2.c: sorts aisles as numbers, so 9 comes before 10', async () => {
    expect((await sorted([line('10', 'A1'), line('9', 'A1')])).map((l) => l.aisle)).toEqual(['9', '10']);
  });

  it('sorts shelves naturally within an aisle, so B2 comes before B10', async () => {
    const result = await sorted([line('3', 'B10'), line('3', 'C1'), line('3', 'B2')]);
    expect(result.map((l) => l.shelf)).toEqual(['B2', 'B10', 'C1']);
  });

  it('does not change the list it receives', async () => {
    const lines = [line('5', 'A1'), line('2', 'A1')];
    await sorted(lines);
    expect(lines).toEqual([line('5', 'A1'), line('2', 'A1')]);
  });
});

describe('screen 2: the route', () => {
  it('opens with the heading "Jouw route"', async () => {
    const w = await route();
    expect(visible(w, 'h1').map((h) => flat(h.textContent))).toEqual(['Jouw route']);
  });

  it('follows the hash: #route opens the route and an empty hash goes back to the plan', async () => {
    const w = await open({ profile: 'jeroen' });
    go(w, '#route');
    expect(visible(w, 'h1').map((h) => flat(h.textContent))).toEqual(['Jouw route']);
    go(w, '');
    expect(visible(w, 'h1').map((h) => flat(h.textContent))).toEqual(['Toon je plan aan een expert']);
  });

  it('TC-05.2.a: lists the products in aisles 5, 2 and 9 in the order 2, 5, 9', async () => {
    const w = await route();
    expect(listedNames(w)).toEqual(['p07', 'p06', 'p08'].map(nameOf));
  });

  it('TC-05.2.b: the next product shows name, aisle, shelf and stock', async () => {
    const w = await route();
    const product = data.products.find((p) => p.id === 'p07');
    for (const text of [product.name, 'Gang 2', `rek ${product.shelf}`, `${product.stock} op voorraad`]) expect(next(w)).toContain(text);
  });

  it('"Volgend product" moves to the next product in the route', async () => {
    const w = await route();
    find(w, 'main button', 'Volgend product').click();
    expect(next(w)).toContain(nameOf('p06'));
    expect(next(w)).toContain('Gang 5');
  });

  it('after the last product it says that you have had everything', async () => {
    const w = await route();
    for (let i = 0; i < 3; i += 1) {
      expect(main(w).textContent).not.toMatch(/alles gehad/i);
      find(w, 'main button', 'Volgend product').click();
    }
    expect(flat(main(w).textContent)).toMatch(/alles gehad/i);
  });

  it('going back to the plan after the last product and opening the route again starts at product 1', async () => {
    const w = await route();
    for (let i = 0; i < 3; i += 1) find(w, 'main button', 'Volgend product').click();
    go(w, '');
    go(w, '#route');
    expect(next(w)).toContain(nameOf('p07'));
    expect(main(w).textContent).not.toMatch(/alles gehad/i);
  });

  it('keeps the focus on "Volgend product" after a click, and moves it to the end message or heading after the last', async () => {
    const w = await route();
    for (let i = 0; i < 2; i += 1) {
      find(w, 'main button', 'Volgend product').click();
      expect(w.document.activeElement).toBe(find(w, 'main button', 'Volgend product'));
    }
    find(w, 'main button', 'Volgend product').click();
    expect(w.document.activeElement?.matches('main .route-done, main h1')).toBe(true);
  });

  it('marks the current product in the list with aria-current="step" and the finished ones with "(gehad)"', async () => {
    const w = await route();
    find(w, 'main button', 'Volgend product').click();
    const items = visible(w, 'main .route-list li');
    expect(items.map((li) => li.getAttribute('aria-current'))).toEqual([null, 'step', null]);
    expect(items.map((li) => li.textContent.includes('(gehad)'))).toEqual([true, false, false]);
  });

  it('"Niet gevonden? Vraag hulp" links to the store page at every product and at the end', async () => {
    const w = await route();
    for (let i = 0; i < 4; i += 1) {
      expect(find(w, 'main a', 'Niet gevonden? Vraag hulp')?.getAttribute('href'), `position ${i}`).toBe('winkel.html');
      find(w, 'main button', 'Volgend product')?.click();
    }
  });

  it('TC-05.2.d: a product with stock 0 says "Niet op voorraad" and "Vraag hulp" when it is its turn', async () => {
    const w = await route(withProducts({ p06: { aisle: '5' }, p07: { aisle: '2', stock: 0 }, p08: { aisle: '9' } }));
    expect(next(w)).toContain('Niet op voorraad');
    expect(next(w)).toContain('Vraag hulp');
  });

  it('has a link back to the plan', async () => {
    const w = await route();
    const back = visible(w, 'main a').find((a) => /terug/i.test(a.textContent) && /plan/i.test(a.textContent));
    expect(['#', 'in-de-winkel.html']).toContain(back?.getAttribute('href'));
  });
});
