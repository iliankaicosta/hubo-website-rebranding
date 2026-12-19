// US-03.20 / TC-03.20.a: the line "Niveau van deze klus: ... Geschatte tijd: ..." is gone from step 1;
// the level choice (Beginner, Gemiddeld, Gevorderd) stays.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
const data = JSON.parse(readFileSync(resolve(root, 'src/data/mockdata.json'), 'utf8'));

async function open(search) {
  const dom = new JSDOM(html, { url: 'http://localhost/klusplanner.html' + search });
  const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
  initPlanner({ document: dom.window.document, data, search });
  return dom.window;
}
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();

describe('step 1 without the level line (TC-03.20.a)', () => {
  it('does not show "Niveau van deze klus" anymore', async () => {
    const w = await open('?project=laminaat-leggen');
    expect(flat(w.document.body.textContent)).not.toContain('Niveau van deze klus');
  });

  it('still shows the level choice with Beginner, Gemiddeld and Gevorderd', async () => {
    const w = await open('?project=laminaat-leggen');
    const radios = [...w.document.querySelectorAll('input[type="radio"][name="niveau"]')];
    expect(radios.map((r) => flat(r.labels?.[0]?.textContent))).toEqual(['Beginner', 'Gemiddeld', 'Gevorderd']);
  });
});
