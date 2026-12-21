// Round 2, B2 (21 Dec): on "Mijn klusplan" your plan and price come first.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const stores = JSON.parse(read('data/stores.json'));
const css = read('css/styles.css').replace(/\/\*[\s\S]*?\*\//g, '');
const load = (file) => import(/* @vite-ignore */ resolve(root, 'src/js', file));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const floor = { project: 'laminaat-leggen', width: 400, height: 300, answer3: '', answer4: '', level: 'Gemiddeld' };

async function open(search = '') {
  const w = new JSDOM(read('klusplan.html'), { url: `http://localhost/klusplan.html${search}` }).window;
  if (search) w.localStorage.setItem('hubo-profile', 'karim');
  else w.localStorage.setItem('hubo-plan:gast', JSON.stringify(floor));
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage, stores, search });
  return w;
}
const example = '?voorbeeld=badkamer-betegelen';
const $ = (w, sel) => w.document.querySelector(sel);
const text = (w, sel) => flat($(w, sel)?.textContent);
const cartChanged = (w) => w.document.dispatchEvent(new w.CustomEvent('hubo-cart-changed'));

describe('B2: your plan and price come first', () => {
  it('order: title, one status line, plan and price, contents, materials, tools, order, steps, help, store', async () => {
    const kids = [...$(await open(example), 'main#inhoud').children].map((k) => k.className.replace('plan-section ', ''));
    expect(kids).toEqual(['', 'plan-chips', 'plan-edit', 'plan-status', 'plan-overview', 'plan-toc', 'plan-materials-section', 'plan-tools', 'plan-order-section', 'plan-steps', 'plan-help', 'plan-store', '']);
  });

  it('the status is one line: state, progress and a link to the rest on Mijn projecten', async () => {
    const w = await open(example);
    const line = $(w, '.plan-status .plan-status-line');
    expect(flat(line.textContent)).toBe('Vastgelopen 45% Mijn projecten');
    expect(line.querySelector('a').getAttribute('href')).toBe('mijn-projecten.html');
    expect($(w, '.plan-status').getAttribute('aria-label')).toBe('Status van deze klus');
    expect(text(w, '.plan-status')).not.toMatch(/Totale kost|Overschot/);
  });

  it('the calculation stands with the materials it explains, also after a change in the cart', async () => {
    const w = await open();
    const { materialReason } = await load('planner-logic.js');
    const reason = `Berekend op jouw maten. ${materialReason(floor)}`;
    expect(text(w, '.plan-materials-section .plan-reason')).toBe(reason);
    cartChanged(w);
    expect(text(w, '.plan-materials-section .plan-reason')).toBe(reason);
  });

  it('the contents link to Materiaal, Gereedschap and Stappen, also after a change in the cart', async () => {
    const w = await open();
    const nav = $(w, 'nav.plan-toc');
    expect(nav.getAttribute('aria-label')).toBe('Op deze pagina');
    const links = [...nav.querySelectorAll('a')];
    expect(links.map((a) => flat(a.textContent))).toEqual(['Materiaal', 'Gereedschap', 'Stappen']);
    cartChanged(w);
    expect(links.map((a) => $(w, a.getAttribute('href')).matches('section.plan-section'))).toEqual([true, true, true]);
  });

  it('the contents show where you are while you scroll', async () => {
    const w = await open();
    const tops = { materiaal: -900, gereedschap: 40, stappen: 1500 };
    for (const [id, top] of Object.entries(tops)) w.document.getElementById(id).getBoundingClientRect = () => ({ top });
    w.dispatchEvent(new w.Event('scroll'));
    const current = [...w.document.querySelectorAll('.plan-toc a[aria-current="true"]')];
    expect(current.map((a) => a.getAttribute('href'))).toEqual(['#gereedschap']);
  });

  it('the contents stay on screen on a phone and are not needed on a wide screen', () => {
    expect(css).toMatch(/\.plan-toc \{[^}]*position: sticky/);
    expect(css).toMatch(/@media \(min-width: 1024px\) \{\s*\.plan-toc \{ display: none/);
  });
});
