// Feedback 20 dec: the furniture part lives in the right-hand planner panel, not over the room.
// The planner keeps one fixed place for it there, which the WebGL room fills (on by default; not without WebGL).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));

async function planner(search = '?project=muur-schilderen') {
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  w.document.body.classList.add('planner-app');
  const { initPlanner } = await import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/planner.js'));
  initPlanner({ document: w.document, data, search });
  return w;
}
const click = (w, text) => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === text).click();

describe('a fixed place for the furniture in the right-hand panel', () => {
  it('is in the panel with the questions, empty and hidden without the WebGL room', async () => {
    const w = await planner();
    const slot = w.document.querySelector('.planner-main .planner-furniture');
    expect(slot).not.toBeNull();
    expect(slot.hidden).toBe(true);
    expect(slot.children).toHaveLength(0);
  });
  it('stays the same element when you go to the next step, so what is in it is kept', async () => {
    const w = await planner();
    const slot = w.document.querySelector('.planner-furniture');
    slot.append(w.document.createElement('p'));
    click(w, 'Volgende');
    expect(w.document.querySelector('.planner-main .planner-furniture')).toBe(slot);
    expect(slot.children).toHaveLength(1);
  });
  it('the furniture is no longer drawn over the room', () => {
    const js = readFileSync(resolve(process.cwd(), 'src/js/room-webgl.js'), 'utf8');
    expect(js).not.toMatch(/stage\.append\([^)]*panel\.element/);
  });
});
