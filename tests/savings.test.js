// Mijn klusplan says that the amounts fit your sizes. Changed 22 Dec: short, without the calculation (feedback Ilian).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(root, 'src/js', f));
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);


async function klusplan(plan) {
  const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
  (await load('plan-store.js')).savePlan(w.localStorage, plan);
  await (await load('klusplan.js')).initKlusplan({ document: w.document, data, storage: w.localStorage });
  return w;
}
const emma = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Gemiddeld' };
const karim = { project: 'badkamer-betegelen', width: 300, height: 240, answer3: 'Alleen de wand', answer4: 'Grijs', level: 'Gevorderd' };
const jeroen = { project: 'laminaat-leggen', width: 500, height: 400, answer3: 'Een woonkamer', answer4: 'Eik', level: 'Beginner' };
describe('Mijn klusplan: the amounts', () => {
  it.each([['Emma', emma], ['Karim', karim], ['Jeroen', jeroen]])('%s: says it is calculated on your sizes', async (_n, plan) => {
    const w = await klusplan(plan);
    expect(flat($(w, 'main#inhoud .plan-reason').textContent)).toBe('Berekend op jouw maten.');
  });

  it('a plan without level says the same', async () => {
    const { level, ...noLevel } = jeroen;
    const w = await klusplan(noLevel);
    expect(flat($(w, '.plan-reason').textContent)).toBe('Berekend op jouw maten.');
  });

  it('makes no claims about money or time saved', async () => {
    const w = await klusplan(emma);
    expect(flat($(w, 'main').textContent)).not.toMatch(/minder uitgeven|overkoop|garandeert|gegarandeerd/i);
  });
});
