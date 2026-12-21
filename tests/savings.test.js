// Mijn klusplan explains how the amounts were calculated. Until 21 Dec this block showed an assumed saving in percent.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { materialReason } from '../src/js/planner-logic.js';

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
// Changed 21 Dec (optimalisaties, ronde 1): the calculation replaces the assumed saving in percent.
describe('Mijn klusplan: the calculation', () => {
  it.each([['Emma', emma], ['Karim', karim], ['Jeroen', jeroen]])('%s: explains the main material of the own sizes', async (_n, plan) => {
    const w = await klusplan(plan);
    expect(flat($(w, 'main#inhoud .plan-reason').textContent)).toBe(`Berekend op jouw maten. ${materialReason(plan)}`);
  });

  it('a plan without level explains the basic list', async () => {
    const { level, ...noLevel } = jeroen;
    expect(materialReason(noLevel)).not.toContain('reserve');
    const w = await klusplan(noLevel);
    expect(flat($(w, '.plan-reason').textContent)).toBe(`Berekend op jouw maten. ${materialReason(noLevel)}`);
  });

  it('makes no claims about money or time saved', async () => {
    const w = await klusplan(emma);
    expect(flat($(w, 'main').textContent)).not.toMatch(/minder uitgeven|overkoop|garandeert|gegarandeerd/i);
  });
});
