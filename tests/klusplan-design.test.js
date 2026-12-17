// US-03.14: "Mijn klusplan" in the new design: the room with four angles, price and buttons next to it.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const load = (f) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', f));
const plan = { project: 'muur-schilderen', width: 400, height: 300, answer3: 'Een muur met oude verf', answer4: 'Mat', level: 'Gemiddeld', color: 'oker' };

async function open() {
  const w = new JSDOM(read('klusplan.html'), { url: 'http://localhost/klusplan.html' }).window;
  const { savePlan } = await load('plan-store.js');
  savePlan(w.localStorage, plan);
  const { initKlusplan } = await load('klusplan.js');
  await initKlusplan({ document: w.document, data, storage: w.localStorage });
  return w;
}
const $ = (w, sel) => w.document.querySelector(sel);
const room = (w) => $(w, '.plan-overview .plan-visual figure.room-panel[data-final]');
function angle(w, id) {
  const button = $(w, `.plan-visual .plan-angles button[data-angle="${id}"]`);
  expect(button, `angle button ${id}`).not.toBeNull();
  return button;
}
const pressed = (w) => [...w.document.querySelectorAll('.plan-angles button[aria-pressed="true"]')].map((b) => b.dataset.angle);

describe('US-03.14 overview of the plan', () => {
  it('the page is marked as the plan screen', () => {
    expect(new JSDOM(read('klusplan.html')).window.document.body.classList.contains('plan-app')).toBe(true);
  });

  it('shows the finished room once, in the overview', async () => {
    const w = await open();
    expect(room(w)).not.toBeNull();
    expect(w.document.querySelectorAll('figure.room-panel')).toHaveLength(1);
  });

  it('TC-03.14.a: the total price stands in the block next to the room', async () => {
    const w = await open();
    const { buildMaterials } = await load('planner-logic.js');
    const { total } = buildMaterials(plan.project, plan.width, plan.height, data);
    const side = $(w, '.plan-overview .plan-side');
    expect(side, '.plan-side in .plan-overview').not.toBeNull();
    expect(side.textContent).toContain(`€ ${total.toFixed(2).replace('.', ',')}`);
  });

  it('TC-03.14.a: "Toon in de winkel" stands in the block next to the room', async () => {
    const w = await open();
    const link = [...w.document.querySelectorAll('.plan-overview .plan-side a')].find((a) => a.textContent.trim() === 'Toon in de winkel');
    expect(link?.getAttribute('href')).toBe('in-de-winkel.html');
  });

  it('offers the angles Voor, Schuin, Recht and Boven, with Voor chosen', async () => {
    const w = await open();
    const buttons = [...w.document.querySelectorAll('.plan-visual .plan-angles button')];
    expect(buttons.map((b) => [b.dataset.angle, b.textContent.trim()]))
      .toEqual([['voor', 'Voor'], ['schuin', 'Schuin'], ['recht', 'Recht'], ['boven', 'Boven']]);
    expect(pressed(w)).toEqual(['voor']);
    expect(room(w).hasAttribute('data-top')).toBe(false);
  });

  it('TC-03.14.b: choosing Boven shows the room from above', async () => {
    const w = await open();
    angle(w, 'boven').click();
    expect(room(w).hasAttribute('data-top')).toBe(true);
    expect(pressed(w)).toEqual(['boven']);
  });

  it('TC-03.14.b: choosing Voor afterwards puts the room back', async () => {
    const w = await open();
    angle(w, 'boven').click();
    angle(w, 'voor').click();
    expect(room(w).hasAttribute('data-top')).toBe(false);
    expect(pressed(w)).toEqual(['voor']);
  });

  it.each(['schuin', 'recht'])('choosing %s after Boven leaves the view from above', async (id) => {
    const w = await open();
    angle(w, 'boven').click();
    angle(w, id).click();
    expect(room(w).hasAttribute('data-top')).toBe(false);
    expect(pressed(w)).toEqual([id]);
  });

  it('the rest of the plan follows below the overview: steps, help and store', async () => {
    const w = await open();
    const overview = $(w, '.plan-overview');
    expect(overview).not.toBeNull();
    for (const sel of ['.plan-steps', '.plan-help', '.plan-store']) {
      expect(overview.compareDocumentPosition($(w, sel)), sel).toBe(w.Node.DOCUMENT_POSITION_FOLLOWING);
    }
    expect($(w, 'img.plan-qr')).not.toBeNull();
    expect($(w, 'table.plan-materials')).not.toBeNull();
  });
});
