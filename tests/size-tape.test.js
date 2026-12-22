// Feedback 22 dec, points 6 and 7: the sizes are set with a tape measure you pull past a red line,
// like the wheel of the iPhone timer. The slider underneath stays for the keyboard and screen readers.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { createTape, rollOut, STEP_PX } from '../src/js/size-tape.js';

const root = process.cwd();
const read = (f) => readFileSync(resolve(root, 'src', f), 'utf8');
const css = read('css/styles.css');

function tape(value = 400, width = 240) {
  const w = new JSDOM('<main></main>', { pretendToBeVisual: true }).window;
  const picked = [];
  const t = createTape(w.document, { min: 50, max: 800, step: 5, onPick: (cm) => picked.push(cm) });
  const strip = t.element.querySelector('.tape-scroll');
  Object.defineProperty(strip, 'clientWidth', { get: () => width });
  t.show(value);
  w.document.querySelector('main').append(t.element);
  t.place();
  const pull = (left) => { strip.scrollLeft = left; strip.dispatchEvent(new w.Event('scroll')); };
  return { w, t, strip, picked, pull };
}

describe('the tape', () => {
  it('puts the size under the red line', () => {
    const { strip, t } = tape(400);
    expect(strip.scrollLeft).toBe(70 * STEP_PX);
    t.show(50);
    expect(strip.scrollLeft).toBe(0);
  });
  it('pulling it picks the nearest mark, once per mark', () => {
    const { pull, picked } = tape(400);
    pull(71 * STEP_PX + 2);
    pull(71 * STEP_PX + 3);
    pull(74 * STEP_PX);
    expect(picked).toEqual([405, 420]);
  });
  it('stays inside its limits, also when iOS bounces', () => {
    const { pull, picked } = tape(400);
    pull(-40);
    pull(99999);
    expect(picked).toEqual([50, 800]);
  });
  it('showing the size it just picked does not stop the roll', () => {
    const { t, strip, pull } = tape(400);
    pull(71 * STEP_PX + 3);
    t.show(405);
    expect(strip.scrollLeft).toBe(71 * STEP_PX + 3);
  });
  it('a size set from elsewhere picks nothing', () => {
    const { t, strip, picked, w } = tape(400);
    t.show(300);
    strip.dispatchEvent(new w.Event('scroll'));
    expect(picked).toEqual([]);
  });
  it('before it is on the page (no width) a scroll changes nothing', () => {
    const { picked, pull } = tape(400, 0);
    pull(0);
    expect(picked).toEqual([]);
  });
  it('has a mark every 5 cm, a number every 10 cm and the meters in words of their own', () => {
    const { t } = tape();
    expect(t.element.querySelectorAll('.tape-mark')).toHaveLength(151);
    const labels = [...t.element.querySelectorAll('.tape-mark b')].map((b) => b.textContent);
    expect(labels.slice(0, 7)).toEqual(['50', '60', '70', '80', '90', '1 m', '10']);
    expect(labels.at(-1)).toBe('8 m');
  });
  it('is hidden for screen readers and is no stop for the keyboard: they use the slider', () => {
    const { t, strip } = tape();
    expect(t.element.getAttribute('aria-hidden')).toBe('true');
    expect(strip.tabIndex).toBe(-1);
  });
});

describe('letting go with the mouse', () => {
  it('rolls on in the same direction, at most one meter, so a quick pull stays in hand', () => {
    expect(rollOut(0)).toBe(0);
    expect(rollOut(-200)).toBeGreaterThan(50);
    expect(rollOut(-9000)).toBe(20 * STEP_PX);
    expect(rollOut(9000)).toBe(-20 * STEP_PX);
  });
});

describe('the tape in step 2', () => {
  const data = JSON.parse(read('data/mockdata.json'));
  async function step2() {
    const w = new JSDOM(read('klusplanner.html'), { url: 'http://localhost/klusplanner.html?project=laminaat-leggen', pretendToBeVisual: true }).window;
    Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get: () => 240 });
    const { initPlanner } = await import(/* @vite-ignore */ resolve(root, 'src/js/planner.js'));
    initPlanner({ document: w.document, data, search: '?project=laminaat-leggen' });
    [...w.document.querySelectorAll('main button')].find((b) => b.textContent.trim() === 'Volgende').click();
    return w;
  }
  it('pulling the tape fills in the field and the slider', async () => {
    const w = await step2();
    const strips = w.document.querySelectorAll('.size-control .tape-scroll');
    expect(strips).toHaveLength(2);
    strips[0].scrollLeft = 90 * STEP_PX;
    strips[0].dispatchEvent(new w.Event('scroll'));
    expect(w.document.querySelector('#breedte').value).toBe('5,00');
    expect(w.document.querySelector('#breedte-schuif').value).toBe('500');
  });
  it('typing a size rolls the tape there', async () => {
    const w = await step2();
    const field = w.document.querySelector('#lengte');
    field.value = '2,5';
    field.dispatchEvent(new w.Event('input', { bubbles: true }));
    expect(w.document.querySelectorAll('.tape-scroll')[1].scrollLeft).toBe(40 * STEP_PX);
  });
  it('typing 12,5 (longer than the tape) keeps what you typed', async () => {
    const w = await step2();
    const field = w.document.querySelector('#breedte');
    field.value = '12,5';
    field.dispatchEvent(new w.Event('input', { bubbles: true }));
    const strip = w.document.querySelector('.tape-scroll');
    strip.dispatchEvent(new w.Event('scroll'));
    expect(field.value).toBe('12,5');
  });
});

describe('styles', () => {
  it('snaps to a mark and never scrolls the page sideways', () => {
    const body = css.match(/\.tape-scroll \{([^}]*)\}/)[1];
    expect(body).toMatch(/scroll-snap-type: x mandatory/);
    expect(body).toMatch(/overscroll-behavior-x: contain/);
  });
  it('shows where the keyboard is', () => {
    expect(css).toMatch(/\.size-control:has\(\.size-slider:focus-visible\) \.size-tape \{[^}]*outline: 3px solid var\(--color-blue\)/);
  });
  it('on a phone the furniture part comes after the sizes', () => {
    expect(css).toMatch(/\.is-sizes \.planner-nav, \.is-sizes \.planner-furniture, \.is-sizes \.planner-help \{ order: 4; \}/);
  });
});
