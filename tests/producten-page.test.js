// Ronde 5, story 4 (US-02.5): the page "Producten" with all products and a filter per job.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { productsOf } from '../src/js/planner-logic.js';

const src = resolve(process.cwd(), 'src');
const read = (file) => readFileSync(resolve(src, file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = () => import(/* @vite-ignore */ resolve(src, 'js', 'producten-page.js'));

const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const windowFor = () => new JSDOM(read('producten.html'), { url: 'http://localhost/producten.html' }).window;

async function open() {
  const w = windowFor();
  const { initProductenPage } = await load();
  await initProductenPage({ document: w.document, data });
  return w;
}

// What the visitor sees: cards that are in the page and not hidden.
const shownIds = (w) =>
  $$(w, 'main .product-card[data-product]').filter((c) => !c.closest('[hidden]')).map((c) => c.dataset.product).sort();
const card = (w, id) => flat($(w, `main .product-card[data-product="${id}"]`)?.textContent);
const filters = (w) => $$(w, 'main .product-filters button');
const filter = (w, label) => filters(w).find((b) => flat(b.textContent) === label);
const active = (w) => filters(w).filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => flat(b.textContent));
const planLinks = (w) =>
  $$(w, 'main a')
    .filter((a) => !a.closest('[hidden]') && flat(a.textContent) === 'Maak mijn plan')
    .map((a) => a.getAttribute('href'));

const jobs = [
  ['Schilderen', 'muur-schilderen'],
  ['Laminaat', 'laminaat-leggen'],
  ['Tegelen', 'badkamer-betegelen'],
  ['Wandrek', 'rek-ophangen'],
];
const materialIds = (projectId) => productsOf(projectId).sort(); // Changed 1 Jan: with the products of every answer
const allIds = data.products.map((p) => p.id).sort();

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('the page producten.html', () => {
  it('has one heading "Producten" and no "komt eraan"', () => {
    const w = windowFor();
    expect($$(w, 'h1').map((h) => flat(h.textContent))).toEqual(['Producten']);
    expect($(w, 'main').textContent).not.toMatch(/komt eraan/i);
  });

  it('loads its script as a module for main[data-page="producten"]', () => {
    const w = windowFor();
    expect($(w, 'main#inhoud[data-page="producten"]')).not.toBeNull();
    expect($(w, 'script[type="module"][src="js/producten-page.js"]')).not.toBeNull();
  });

  it('the script starts by itself with data/mockdata.json', async () => {
    const w = windowFor();
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => data }));
    vi.stubGlobal('window', w);
    vi.stubGlobal('document', w.document);
    vi.stubGlobal('fetch', fetchMock);
    vi.resetModules();
    await load();
    await vi.waitFor(() => expect(shownIds(w)).toEqual(allIds));
    expect(fetchMock).toHaveBeenCalledWith('data/mockdata.json');
  });
});

describe('the product cards', () => {
  it('TC-02.5.a: there is one card for every product in the mockdata', async () => {
    const w = await open();
    expect(shownIds(w)).toEqual(allIds);
  });

  it('every card shows the name, the price in euros, the aisle and the shelf', async () => {
    const w = await open();
    for (const p of data.products) {
      const text = card(w, p.id);
      for (const part of [p.name, `€ ${p.price.toFixed(2).replace('.', ',')}`, `Gang ${p.aisle}, rek ${p.shelf}`]) {
        expect(text, p.id).toContain(part);
      }
    }
  });

  it('a product in stock shows how many there are', async () => {
    const w = await open();
    for (const p of data.products.filter((p) => p.stock > 0)) {
      expect(card(w, p.id), p.id).toContain(`€ ${p.price.toFixed(2).replace('.', ',')}${p.stock} op voorraad`);
    }
  });

  it('a product without stock says "Niet op voorraad"', async () => {
    const w = windowFor();
    const changed = structuredClone(data);
    changed.products[0].stock = 0;
    await (await load()).initProductenPage({ document: w.document, data: changed });
    expect(card(w, changed.products[0].id)).toContain('Niet op voorraad');
    expect(card(w, changed.products[0].id)).not.toContain('0 op voorraad');
  });

  it('TC-02.5.d: the page says that prices and stock are examples', async () => {
    const w = await open();
    // Changed 21 Dec (optimalisaties, ronde 1): one sentence in the footer, not a label per product.
    expect(flat($(w, '.footer-note').textContent)).toMatch(/prijzen, voorraad.*zijn voorbeelden/i);
  });
});

describe('the filter per job', () => {
  it('offers "Alles" and one button per job, with only "Alles" active at the start', async () => {
    const w = await open();
    expect(filters(w).map((b) => flat(b.textContent)).sort()).toEqual(['Alles', ...jobs.map(([l]) => l)].sort());
    expect(filters(w).map((b) => b.getAttribute('aria-pressed')).sort()).toEqual(['false', 'false', 'false', 'false', 'true']);
    expect(active(w)).toEqual(['Alles']);
    for (const [label, id] of jobs) expect(filter(w, label).dataset.project).toBe(id);
  });

  it.each(jobs)('TC-02.5.b: "%s" shows only the material of that job and becomes the active button', async (label, id) => {
    const w = await open();
    filter(w, label).click();
    expect(shownIds(w)).toEqual(materialIds(id));
    expect(active(w)).toEqual([label]);
  });

  it('"Alles" shows every product again after a job was chosen', async () => {
    const w = await open();
    filter(w, 'Laminaat').click();
    filter(w, 'Alles').click();
    expect(shownIds(w)).toEqual(allIds);
    expect(active(w)).toEqual(['Alles']);
  });

  it('a status message says how many products are shown', async () => {
    const w = await open();
    const status = () => flat($(w, 'main [role="status"]')?.textContent);
    expect(status()).toMatch(new RegExp(`\\b${data.products.length} producten\\b`));
    filter(w, 'Laminaat').click();
    expect(status()).toMatch(new RegExp(`\\b${materialIds('laminaat-leggen').length} producten\\b`));
  });
});

describe('the link to the planner', () => {
  it('with "Alles" the link "Maak mijn plan" opens the planner without a job', async () => {
    const w = await open();
    expect(planLinks(w)).toEqual(['klusplanner.html']);
  });

  it.each(jobs)('TC-02.5.c: with "%s" chosen, "Maak mijn plan" opens the planner with %s', async (label, id) => {
    const w = await open();
    filter(w, label).click();
    expect(planLinks(w)).toEqual([`klusplanner.html?project=${id}`]);
  });
});

describe('the layout', () => {
  it('puts the products in columns from 48em', () => {
    const css = read('css/styles.css');
    const blocks = css.split(/@media/).filter((b) => /^\s*\(min-width:\s*48em\)/.test(b));
    expect(blocks.some((b) => /\.product-grid[^{}]*\{[^}]*grid-template-columns/.test(b))).toBe(true);
  });
});
