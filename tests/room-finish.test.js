// Feedback 22 dec (23.10 h): paint and tiles on every wall, and the chosen finish is visible in the room.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { createRoomPanel } from '../src/js/panel.js';

const read = (path) => readFileSync(resolve(process.cwd(), path), 'utf8');
const css = read('src/css/styles.css');

describe('the finish of step 4', () => {
  it('goes to the 3D room and stands on the panel for the drawn room', () => {
    const w = new JSDOM('<main></main>', { pretendToBeVisual: true }).window;
    const panel = createRoomPanel(w.document, {});
    w.document.querySelector('main').append(panel.element);
    const seen = [];
    panel.update('4,00', '3,00', 'muur-schilderen');
    panel.attachView({ render: (state) => seen.push(state) });
    panel.setFinish('Zijdeglans');
    expect(seen.at(-1).finish).toBe('Zijdeglans');
    expect(panel.element.dataset.finish).toBe('zijdeglans');
    panel.setFinish('');
    expect(seen.at(-1).finish).toBe('');
    expect(panel.element.hasAttribute('data-finish')).toBe(false);
  });
  it('is on the walls as soon as you choose it in the planner', async () => {
    const search = '?project=muur-schilderen';
    const w = new JSDOM(read('src/klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
    w.document.body.classList.add('planner-app');
    const { initPlanner } = await import('../src/js/planner.js');
    initPlanner({ document: w.document, data: JSON.parse(read('src/data/mockdata.json')), search });
    const next = () => [...w.document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Volgende').click();
    const pick = (name, value) => {
      const radio = w.document.querySelector(`input[name="${name}"][value="${value}"]`);
      radio.checked = true;
      radio.dispatchEvent(new w.Event('change', { bubbles: true }));
    };
    next();
    next();
    pick('antwoord3', 'Een muur met oude verf');
    next();
    pick('antwoord4', 'Zijdeglans');
    expect(w.document.querySelector('.room-panel').dataset.finish).toBe('zijdeglans');
    pick('antwoord4', 'Mat');
    expect(w.document.querySelector('.room-panel').dataset.finish).toBe('mat');
  });
  it('the plan page shows it too', () => {
    expect(read('src/js/klusplan.js')).toMatch(/setFinish\(plan\.answer4\)/);
  });
});

describe('the drawn room (without 3D)', () => {
  it('has the shine on the wall, not on the window and the door', () => {
    expect(css).toMatch(/\.room-window, \.room-door \{[^}]*z-index: 1/);
  });
  it('has tiles of one size on every wall', () => {
    expect(css).toMatch(/calc\(var\(--wall-width\) \/ 8\)/);
  });
  it('has paint and tiles on the side walls too', () => {
    expect(css).toMatch(/\.room-panel:has\(\.paint-lane, \.paint-wall\) \.room-face:is\([^{]*\) \{ background-color: var\(--color-product-paint\)/);
    expect(css).toMatch(/\.room-panel:has\(\.room-tiles\) \.room-face:is\([^{]*\) \{ background/);
  });
});

describe('the 3D room', () => {
  it('has one material for all four walls, and tiles of the same size on each', () => {
    const js = read('src/js/room-webgl.js');
    expect(js).not.toMatch(/materials\.back/);
    expect(js).toMatch(/wallPlane\(D, H\)/);
  });
});
