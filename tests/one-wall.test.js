// Ilian, 23 dec: the room shows paint or tiles on all four walls, but the area, the materials and the price are
// for one wall. The pages say so; a floor or a shelf needs no such words.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initPlanner } from '../src/js/planner.js';
import { initKlusplan } from '../src/js/klusplan.js';
import { savePlan } from '../src/js/plan-store.js';

const read = (path) => readFileSync(resolve(process.cwd(), 'src', path), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const flat = (node) => node.textContent.replace(/\s+/g, ' ').trim();

function lastStep(project) {
  const search = `?project=${project}`;
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  w.document.body.classList.add('planner-app');
  initPlanner({ document: w.document, data, search });
  const next = () => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Volgende').click();
  next();
  next();
  const radio = w.document.querySelector('input[name="antwoord3"]');
  radio.checked = true;
  radio.dispatchEvent(new w.Event('change', { bubbles: true }));
  next();
  return (selector) => flat(w.document.querySelector(selector));
}
async function planPage(project) {
  const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
  savePlan(w.localStorage, { project, width: 400, height: 300, answer3: '', answer4: '', level: 'Gemiddeld' });
  await initKlusplan({ document: w.document, data, storage: w.localStorage });
  return (selector) => flat(w.document.querySelector(selector));
}

describe.each(['muur-schilderen', 'badkamer-betegelen'])('%s is for one wall', (project) => {
  it('in the planner', () => {
    const text = lastStep(project);
    expect(text('#plan-result')).toContain('Voor 1 muur van 12,0 m²:');
    expect(text('.planner-price small')).toBe('richtprijs, 1 muur');
    expect(text('.room-area')).toBe('1 muur: 12,0 m²');
  });
  it('on the plan page', async () => {
    const text = await planPage(project);
    expect(text('.plan-chips')).toContain('1 muur: 12,0 m²');
    // The total may also hold tools and loose products, so the words stand with the materials.
    expect(text('.plan-price-note')).toContain('Materiaal voor 1 muur');
    expect(text('.plan-price')).not.toContain('1 muur');
  });
});

describe.each(['laminaat-leggen', 'rek-ophangen'])('%s says nothing about one wall', (project) => {
  it('in the planner and on the plan page', async () => {
    const text = lastStep(project);
    const plan = await planPage(project);
    expect(text('.planner-price small')).toBe('richtprijs');
    for (const words of [text('#plan-result'), text('.room-area'), plan('.plan-chips'), plan('.plan-price-note')]) expect(words).not.toContain('1 muur');
  });
});

describe('around it', () => {
  it('the project cards use the same words', () => {
    expect(read('js/projects-page.js')).toMatch(/areaLabel\(/);
  });
  it('the button next to the price keeps room for "Bekijk mijn klusplan" on a phone of 320 px', () => {
    expect(read('css/styles.css')).toMatch(/--next-left: calc\(120px \+ var\(--dock-gap\)\)/);
  });
});
