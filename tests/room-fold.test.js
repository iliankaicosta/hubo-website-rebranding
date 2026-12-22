// Feedback 22 dec, points 1 and 5: on a phone the room shrinks along with the scroll, its buttons only come back
// at the very top, and a job without colours leaves no empty row under the room.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { foldRoom, spanOnStage } from '../src/js/room-fold.js';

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
  // Changed 22 Dec (evening): the room keeps its size; only the white space around it goes.
  it('never scales the room', () => {
    const { room, scroll } = setup({ height });
    scroll(900);
    expect(room.style.scale).toBe('');
    expect(readFileSync(resolve(process.cwd(), 'src/js/room-fold.js'), 'utf8')).not.toMatch(/style\.scale/);
  });
  it('leaves just the room, with a little air, as soon as the room says where it is drawn', () => {
    const { w, stage, room, scroll } = setup({ height });
    const said = (top, bottom) => room.dispatchEvent(new w.CustomEvent('room-span', { bubbles: true, detail: { top, bottom } }));
    said(40, 170);
    scroll(300);
    expect(stage.style.getPropertyValue('--room-top')).toBe('32px');
    expect(stage.style.getPropertyValue('--room-crop')).toBe('146px');
    said(2, 219); // the room fills the stage: nothing outside it
    expect(stage.style.getPropertyValue('--room-top')).toBe('0px');
    expect(stage.style.getPropertyValue('--room-crop')).toBe('220px');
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

describe('where the room is drawn', () => {
  it('goes from its corners on the screen (1 is the top, -1 the bottom) to pixels, never outside the stage', () => {
    expect(spanOnStage([0.5, -0.25, 0], 200)).toEqual({ top: 50, bottom: 125 });
    expect(spanOnStage([1.4, -1.2], 200)).toEqual({ top: 0, bottom: 200 });
  });
  it('the 3D room tells it after every drawing that is finished', () => {
    const js = readFileSync(resolve(process.cwd(), 'src/js/room-webgl.js'), 'utf8');
    expect(js).toMatch(/new win\.CustomEvent\('room-span'/);
  });
});

describe('the styles on a phone', () => {
  const phone = css.split('@media (max-width: 899px)').slice(1).join('');
  const stageRule = phone.match(/\.planner-app \.planner-stage \{([^}]*)\}/)[1];
  it('what the stage loses in height it gets as margin, so the page does not jump', () => {
    expect(stageRule).toMatch(/--stage-small: var\(--room-crop, var\(--room-full\)\)/);
    expect(stageRule).toMatch(/height: max\(var\(--stage-small\), calc\(var\(--stage-full\) - var\(--scrolled, 0px\)\)\)/);
    expect(stageRule).toMatch(/margin-bottom: min\(var\(--scrolled, 0px\), calc\(var\(--stage-full\) - var\(--stage-small\)\)\)/);
  });
  it('the white space above the room scrolls away first, then the room stays where it is', () => {
    expect(phone).toMatch(/\.planner-stage \.room-stage \{[^}]*translate: 0 calc\(-1 \* min\(var\(--room-top, 0px\), var\(--scrolled, 0px\)\)\)/);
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
