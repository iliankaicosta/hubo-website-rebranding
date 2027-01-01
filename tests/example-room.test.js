// Feedback Ilian 28 Dec: "Start deze klus" opens in the room of the photo, as an example, and asks to scan your own room.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { initPlanner } from '../src/js/planner.js';
import { PHOTO_ROOMS } from '../src/js/photo-rooms.js';
import { createRoomPanel } from '../src/js/panel.js';
import { loadWorks } from '../src/js/plan-store.js';
import { L_SCAN } from './l-scan.js';

const read = (file) => readFileSync(resolve(process.cwd(), 'src', file), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const ids = data.projects.map((p) => p.id);
const flat = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const $ = (w, sel) => w.document.querySelector(sel);
const button = (w, name) => [...w.document.querySelectorAll('.planner-main button')].find((b) => flat(b.textContent) === name);
const card = (w) => $(w, '.example-room');
const isPhoto = (w) => $(w, '.room-panel').hasAttribute('data-photo');

function open(search, answer) {
  const w = new JSDOM(read('klusplanner.html'), { url: `http://localhost/klusplanner.html${search}` }).window;
  const postMessage = vi.fn(answer);
  if (answer) w.webkit = { messageHandlers: { huboScan: { postMessage } } };
  initPlanner({ document: w.document, data, search });
  return { w, postMessage };
}
const type = (w, id, value) => {
  const input = w.document.getElementById(id);
  input.value = value;
  input.dispatchEvent(new w.Event('input', { bubbles: true }));
};

describe('starting a job shows the room of its photo as an example', () => {
  it.each(ids)('%s', (id) => {
    const { w } = open(`?project=${id}`);
    expect(isPhoto(w)).toBe(true);
    expect(flat(card(w).textContent)).toMatch(/voorbeeldkamer/);
    expect(flat(card(w).querySelector('button').textContent)).toBe('Scan mijn kamer');
  });
  it('without a job there is no example', () => {
    const { w } = open('?klus=iets');
    if ($(w, '#project').value) return;
    expect(isPhoto(w)).toBe(false);
    expect(card(w)).toBeNull();
  });
  it('follows the job you pick', () => {
    const { w } = open('?project=muur-schilderen');
    const select = $(w, '#project');
    select.value = 'laminaat-leggen';
    select.dispatchEvent(new w.Event('change', { bubbles: true }));
    expect(isPhoto(w)).toBe(true);
    expect(card(w)).not.toBeNull();
  });
  it('stays in step 2 until you change a size: then it is your own room', () => {
    const { w } = open('?project=laminaat-leggen');
    button(w, 'Volgende').click();
    expect(isPhoto(w)).toBe(true);
    expect(card(w)).not.toBeNull();
    expect($(w, '.room-scan').hidden).toBe(true); // one scan button at a time
    type(w, 'breedte', '5,00');
    expect(isPhoto(w)).toBe(false);
    expect(card(w)).toBeNull();
    expect($(w, '.room-scan').hidden).toBe(false);
  });
  it('is gone once you go on with the sizes', () => {
    const { w } = open('?project=muur-schilderen');
    button(w, 'Volgende').click();
    button(w, 'Volgende').click();
    expect(isPhoto(w)).toBe(false);
    button(w, 'Terug').click();
    expect(isPhoto(w)).toBe(false);
    expect(card(w)).toBeNull();
  });
  it('is never kept with your work', () => {
    const { w } = open('?project=muur-schilderen');
    button(w, 'Volgende').click();
    expect(JSON.stringify({ ...w.localStorage })).not.toMatch(/foto-/);
  });
});

describe('the question to scan your own room', () => {
  // Changed 1 Jan (feedback Ilian): you stay on step 1, so you see which level to choose.
  it('starts the real scan from step 1, in your own room, and brings you to the levels', async () => {
    const { w, postMessage } = open('?project=laminaat-leggen', async () => L_SCAN);
    const scrolled = [];
    w.Element.prototype.scrollIntoView = function into() { scrolled.push(this); };
    card(w).querySelector('button').click();
    expect(postMessage).toHaveBeenCalledTimes(1);
    await new Promise((r) => setTimeout(r, 0));
    expect(isPhoto(w)).toBe(false);
    expect(card(w)).toBeNull();
    const click = (name) => [...w.document.querySelectorAll('button')].find((b) => flat(b.textContent) === name).click();
    click('Klaar');
    click('Bewaar project');
    const levels = $(w, '.planner-main fieldset');
    expect(levels.textContent).toMatch(/Wat is jouw niveau/);
    expect(levels.contains(w.document.activeElement)).toBe(true);
    expect(levels.contains(scrolled.at(-1))).toBe(true);
    button(w, 'Volgende').click();
    expect(w.document.getElementById('breedte').value).toBe('5,00');
    expect(card(w)).toBeNull();
  });
  it('keeps the scan at once, also on step 1', async () => {
    const { w } = open('?project=laminaat-leggen', async () => L_SCAN);
    card(w).querySelector('button').click();
    await new Promise((r) => setTimeout(r, 0));
    expect(loadWorks(w.localStorage)).toMatchObject([{ project: 'laminaat-leggen', step: 1, width: 500 }]);
  });
  it('with only sizes you also stay on step 1, with the card gone on every step', async () => {
    const { w } = open('?project=laminaat-leggen', async () => ({ width: 5, length: 4, wall: 5, height: 2.5 }));
    card(w).querySelector('button').click();
    await new Promise((r) => setTimeout(r, 0));
    expect($(w, '.planner-main fieldset').contains(w.document.activeElement)).toBe(true);
    for (let step = 1; step <= 3; step += 1) {
      expect(card(w), `step ${step}`).toBeNull();
      button(w, 'Volgende').click();
      if (step === 2) expect($(w, '[name="antwoord3"]')).not.toBeNull();
    }
  });
  it('a computer has no scanner: there the card points to the app on your phone, and says what works best', () => {
    const { w } = open('?project=laminaat-leggen');
    const away = card(w).querySelector('.example-away');
    expect(flat(away.textContent)).toMatch(/HUBO-app op je gsm/);
    expect(flat(away.textContent)).toMatch(/werkt het best met .*LiDAR/i);
    const here = card(w).querySelector('.example-here');
    expect(here.contains(card(w).querySelector('button'))).toBe(true);
    const css = read('css/styles.css');
    const mouse = /@media \(min-width: 900px\) and \(hover: hover\) and \(pointer: fine\) \{([\s\S]*?)\n\}/.exec(css)[1];
    expect(css).toMatch(/\n\.example-away \{ display: none; \}/);
    expect(mouse).toMatch(/\.example-here,[^{]*\.room-scan[^{]*\{ display: none; \}/);
    expect(mouse).toMatch(/\.example-away \{ display: block; \}/);
  });
  it('keeps the example when you stop the scan', async () => {
    const { w } = open('?project=laminaat-leggen', async () => null);
    card(w).querySelector('button').click();
    expect(card(w).querySelector('button').disabled).toBe(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(isPhoto(w)).toBe(true);
    expect(card(w).querySelector('button').disabled).toBe(false);
  });
});

describe('the focus after a scan from the card', () => {
  // A browser drops the focus of a button that is switched off; jsdom does not, so blur() stands for that.
  async function scanFrom(answer) {
    const { w } = open('?project=laminaat-leggen', answer);
    button(w, 'Volgende').click();
    const own = card(w).querySelector('button');
    own.focus();
    own.click();
    own.blur();
    await new Promise((r) => setTimeout(r, 0));
    return { w, own };
  }
  it('goes to "Scan opnieuw" when only sizes came back', async () => {
    const { w } = await scanFrom(async () => ({ width: 5, length: 4, wall: 5, height: 2.5 }));
    expect(card(w)).toBeNull();
    expect(w.document.activeElement).toBe($(w, '.room-scan'));
  });
  it('comes back to the card when you stop the scan', async () => {
    const { w, own } = await scanFrom(async () => null);
    expect(w.document.activeElement).toBe(own);
  });
});

describe('the wall colour in the example', () => {
  const panelWith = (color) => {
    const { document } = new JSDOM('<main></main>').window;
    const panel = createRoomPanel(document, { color });
    document.body.append(panel.element);
    const target = { render: vi.fn() };
    panel.attachView(target);
    panel.update('4,00', '3,00', 'muur-schilderen');
    const pressed = () => [...panel.element.querySelectorAll('.paint-colors [aria-pressed="true"]')].map((b) => b.dataset.paint);
    return { panel, last: () => target.render.mock.calls.at(-1)[0], pressed };
  };
  it('is the colour of the photo until you choose one', () => {
    const { panel, last, pressed } = panelWith();
    panel.setPhoto(PHOTO_ROOMS['muur-schilderen']);
    expect(last()).toMatchObject({ photo: PHOTO_ROOMS['muur-schilderen'], painted: false });
    expect(pressed()).toEqual([]);
    panel.element.querySelector('[data-paint="oker"]').click();
    expect(last().painted).toBe(true);
    expect(pressed()).toEqual(['oker']);
    panel.setPhoto(null);
    expect(last().photo).toBeNull();
    expect(pressed()).toEqual(['oker']);
  });
  it('without the 3D room the chosen colour stays marked: that wall is drawn in it', () => {
    const { document } = new JSDOM('<main></main>').window;
    const panel = createRoomPanel(document);
    panel.update('4,00', '3,00', 'muur-schilderen');
    panel.setPhoto(PHOTO_ROOMS['muur-schilderen']);
    const marked = () => panel.element.querySelectorAll('.paint-colors [aria-pressed="true"]').length;
    const text = () => panel.element.querySelector('.room-description').textContent;
    expect(marked()).toBe(1);
    expect(text()).toMatch(/4,00 m breed/);
    panel.attachView({ render() {} });
    expect(marked()).toBe(0);
    expect(text()).toMatch(/voorbeeldkamer/); // the sizes are not of this room
    panel.setPhoto(null);
    expect(marked()).toBe(1);
    expect(text()).toMatch(/4,00 m breed/);
  });
  it('is your own colour when the link already names one', () => {
    const { panel, last, pressed } = panelWith('nachtblauw');
    panel.setPhoto(PHOTO_ROOMS['muur-schilderen'], { painted: true });
    expect(last().painted).toBe(true);
    expect(pressed()).toEqual(['nachtblauw']);
  });
});
