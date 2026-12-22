// Feedback 22 dec, points 1 and 5: on a phone the room shrinks along with the scroll, its buttons only come back
// at the very top, and a job without colours leaves no empty row under the room.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { foldRoom } from '../src/js/room-fold.js';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');

function setup({ full = 220, height = () => 272 } = {}) {
  const w = new JSDOM('<div class="stage"><div class="room"></div><button>Bewaar</button></div>', { pretendToBeVisual: true }).window;
  const stage = w.document.querySelector('.stage');
  const room = w.document.querySelector('.room');
  Object.defineProperty(room, 'offsetHeight', { value: full });
  stage.getBoundingClientRect = () => ({ height: height(parseFloat(stage.style.getPropertyValue('--scrolled')) || 0) });
  const stop = new w.AbortController();
  foldRoom({ win: w, stage, room, signal: stop.signal });
  const scroll = (top) => { w.document.documentElement.scrollTop = top; w.dispatchEvent(new w.Event('scroll')); };
  return { w, stage, room, scroll, stop };
}

describe('the room follows the scroll', () => {
  const height = (scrolled) => Math.max(120, 272 - scrolled);
  it('passes on how far the page is scrolled, never less than zero (bounce at the top)', () => {
    const { stage, scroll } = setup();
    scroll(60);
    expect(stage.style.getPropertyValue('--scrolled')).toBe('60px');
    scroll(-30);
    expect(stage.style.getPropertyValue('--scrolled')).toBe('0px');
  });
  it('scales the picture to the height that is left, without a new canvas size', () => {
    const { room, scroll } = setup({ height });
    scroll(30); // only the colour row is gone
    expect(room.style.scale).toBe('');
    scroll(140);
    expect(Number(room.style.scale)).toBeCloseTo(0.6, 2);
    scroll(900);
    expect(Number(room.style.scale)).toBeCloseTo(120 / 220, 2);
    scroll(0);
    expect(room.style.scale).toBe('');
  });
  it('the buttons go soon, and only come back at the very top', () => {
    const { stage, scroll } = setup({ height });
    const folded = () => stage.hasAttribute('data-folded');
    scroll(10);
    expect(folded()).toBe(false);
    scroll(40);
    expect(folded()).toBe(true);
    scroll(12);
    expect(folded()).toBe(true);
    scroll(0);
    expect(folded()).toBe(false);
  });
  it('someone who uses the keyboard gets the buttons back when the focus comes to one', () => {
    const { w, stage, scroll } = setup({ height });
    scroll(300);
    stage.querySelector('button').focus();
    expect(w.document.documentElement.scrollTop).toBe(0);
  });
  it('stops when the planner starts again', () => {
    const { stage, scroll, stop } = setup();
    stop.abort();
    scroll(80);
    expect(stage.style.getPropertyValue('--scrolled')).toBe('0px');
  });
});

describe('the styles on a phone', () => {
  const phone = css.split('@media (max-width: 899px)').slice(1).join('');
  it('what the room loses in height it gets as margin, so the page does not jump', () => {
    const body = phone.match(/\.planner-app \.planner-stage \{([^}]*)\}/)[1];
    expect(body).toMatch(/height: max\(var\(--room-small\), calc\(var\(--stage-full\) - var\(--scrolled, 0px\)\)\)/);
    expect(body).toMatch(/margin-bottom: min\(var\(--scrolled, 0px\), calc\(var\(--stage-full\) - var\(--room-small\)\)\)/);
  });
  it('the folded room shows no buttons', () => {
    const body = phone.match(/\.planner-stage\[data-folded\] :is\(([^)]*)\)/)[1];
    for (const part of ['.room-axes', '.room-turns', '.paint-pause', '.room-furnish', '.room-scan', '.piece-fan', '.planner-view', '.planner-save', '.paint-colors']) expect(body).toContain(part);
  });
  it('only a job with colours gets a row for them', () => {
    expect(phone).toMatch(/--stage-bar: 0px/);
    expect(phone).toMatch(/:has\(\.paint-colors:not\(\[hidden\]\)\) \{ --stage-bar: 52px; \}/);
  });
});
