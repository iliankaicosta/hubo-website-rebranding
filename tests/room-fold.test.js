// Feedback 22 dec, points 1 and 5: on a phone the room shrinks along with the scroll, its buttons only come back
// at the very top, and a job without colours leaves no empty row under the room.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { foldRoom, spanOnStage } from '../src/js/room-fold.js';

const css = readFileSync(resolve(process.cwd(), 'src/css/styles.css'), 'utf8');

function setup({ svh = 660, coarse = true, kept = null } = {}) {
  const w = new JSDOM('<div class="planner-stage"><div class="room-stage" tabindex="0"><button>Kies</button></div><div class="room-tools"><button>Zoom in</button></div><div class="paint-colors"><button>Salie</button></div></div>', { pretendToBeVisual: true, url: 'http://localhost/' }).window;
  if (kept) w.sessionStorage.setItem('hubo-screen', JSON.stringify(kept));
  const screen = { svh };
  Object.defineProperty(w.HTMLElement.prototype, 'offsetHeight', { get() { return this.style.height === '100svh' ? screen.svh : 0; } });
  w.matchMedia = () => ({ matches: coarse });
  const stage = w.document.querySelector('.planner-stage');
  const room = w.document.querySelector('.room-stage');
  const stop = new w.AbortController();
  const html = w.document.documentElement;
  foldRoom({ win: w, stage, room, signal: stop.signal });
  const scroll = (top) => { html.scrollTop = top; w.dispatchEvent(new w.Event('scroll')); };
  const resize = (width, height) => { w.innerWidth = width; screen.svh = height; w.dispatchEvent(new w.Event('resize')); };
  const again = (height) => { screen.svh = height; foldRoom({ win: w, stage, room, signal: stop.signal }); };
  return { w, stage, room, scroll, stop, html, resize, again };
}

// Changed 22 Dec (late): the browser scrolls everything itself; a script that follows the scroll always lags behind.
describe('scrolling', () => {
  it('only lets the buttons fade that slide over the room, and moves nothing', () => {
    const { stage, room, scroll } = setup();
    const shown = () => Number(stage.style.getPropertyValue('--tools'));
    expect(shown()).toBe(1);
    scroll(12);
    expect(shown()).toBeGreaterThan(0.3);
    expect(shown()).toBeLessThan(0.9);
    scroll(300);
    expect(shown()).toBe(0);
    expect(stage.hasAttribute('data-folded')).toBe(true);
    scroll(-20); // iOS bounces past the top
    expect(shown()).toBe(1);
    expect(stage.hasAttribute('data-folded')).toBe(false);
    expect(room.getAttribute('style')).toBeNull();
    expect(stage.style.getPropertyValue('--scrolled')).toBe('');
  });
  it('the keyboard gets the buttons back, but touching the room keeps the page where it is', () => {
    const { stage, room, scroll, html } = setup();
    scroll(300);
    room.focus();
    expect(html.scrollTop).toBe(300);
    stage.querySelector('.room-tools button').focus();
    expect(html.scrollTop).toBe(0);
  });
  it('a tap on a colour that is still in view does not jump to the top', () => {
    const { stage, scroll, html } = setup();
    scroll(70);
    stage.querySelector('.paint-colors button').focus();
    expect(html.scrollTop).toBe(70);
  });
  // Seen in Safari on an iPhone (23 dec): without this the pinned room gets no touches once the page has scrolled.
  it('listens for touches on the whole page, so the pinned room can still be turned on an iPhone', () => {
    const w = new JSDOM('<div class="stage"><div class="room"></div></div>', { url: 'http://localhost/' }).window;
    const heard = [];
    const add = w.addEventListener.bind(w);
    w.addEventListener = (type, fn, options) => { heard.push({ type, options }); add(type, fn, options); };
    const { signal } = new w.AbortController();
    foldRoom({ win: w, stage: w.document.querySelector('.stage'), room: w.document.querySelector('.room'), signal });
    expect(heard.find(({ type }) => type === 'touchstart')?.options).toMatchObject({ passive: true, signal });
  });
  it('stops when the planner starts again', () => {
    const { stage, scroll, stop } = setup();
    stop.abort();
    scroll(80);
    expect(stage.style.getPropertyValue('--tools')).toBe('1');
  });
});

describe('the room keeps its size', () => {
  it('when the bar of the browser folds away while scrolling (another height, same width)', () => {
    const { html, resize } = setup();
    expect(html.style.getPropertyValue('--screen')).toBe('660px');
    resize(1024, 760);
    expect(html.style.getPropertyValue('--screen')).toBe('660px');
  });
  it('also when the planner starts again or the page opens while that bar is folded away', () => {
    const { html, again } = setup();
    again(760);
    expect(html.style.getPropertyValue('--screen')).toBe('660px');
    const opened = setup({ svh: 760, kept: { 1024: 660 } });
    expect(opened.html.style.getPropertyValue('--screen')).toBe('660px');
  });
  it('but a really low window (split screen) does not stay', () => {
    const { html, again } = setup();
    again(330);
    expect(html.style.getPropertyValue('--screen')).toBe('330px');
    again(660);
    expect(html.style.getPropertyValue('--screen')).toBe('660px');
    expect(html.hasAttribute('data-low')).toBe(false);
  });
  it('without a measured screen the size follows the width, never the height that a browser changes', () => {
    expect(css).not.toMatch(/--screen, 100svh/);
    expect(css).toMatch(/--room-full: clamp\(110px, calc\(var\(--screen, 165vw\) - 486px\), calc\(var\(--screen, 165vw\) \* \.46\)\)/);
  });
  it('and measures again when you turn the phone', () => {
    const { html, resize } = setup();
    resize(800, 390);
    expect(html.style.getPropertyValue('--screen')).toBe('390px');
    expect(html.hasAttribute('data-low')).toBe(true);
  });
  it('a window on a computer may change its height', () => {
    const { html, resize } = setup({ coarse: false });
    resize(1024, 760);
    expect(html.style.getPropertyValue('--screen')).toBe('760px');
  });
});

describe('the buttons leave together (Ilian, 22 dec, 23.10 h)', () => {
  it('all of them are gone after a short scroll', () => {
    const { stage, scroll } = setup();
    scroll(24);
    expect(stage.hasAttribute('data-folded')).toBe(true);
  });
  it('every button of the room fades, also the scan, the save button and the ones at the top', () => {
    const rule = css.match(/:is\(([^{}]*)\) \{ opacity: var\(--tools, 1\); \}/)[1];
    for (const part of ['.room-axes', '.room-turns', '.room-furnish', '.room-scan', '.paint-pause', '.planner-view', '.planner-save']) expect(rule).toContain(part);
  });
});

describe('the white space around the room', () => {
  it('goes as soon as the room says where it is drawn, with a little air', () => {
    const { w, stage, room } = setup();
    const said = (top, bottom, height) => room.dispatchEvent(new w.CustomEvent('room-span', { bubbles: true, detail: { top, bottom, height } }));
    said(40, 170, 220);
    expect(stage.style.getPropertyValue('--room-top')).toBe('32px');
    expect(stage.style.getPropertyValue('--room-spare')).toBe('42px');
    said(2, 219, 220); // the room fills the stage: nothing to cut off
    expect(stage.style.getPropertyValue('--room-top')).toBe('0px');
    expect(stage.style.getPropertyValue('--room-spare')).toBe('0px');
  });
});

describe('where the room is drawn', () => {
  it('goes from its corners on the screen (1 is the top, -1 the bottom) to pixels, never outside the stage', () => {
    expect(spanOnStage([0.5, -0.25, 0], 200)).toEqual({ top: 50, bottom: 125 });
    expect(spanOnStage([1.4, -1.2], 200)).toEqual({ top: 0, bottom: 200 });
  });
  it('the 3D room tells it, for every direction it can turn to, so it does not jump while you turn it', () => {
    const js = readFileSync(resolve(process.cwd(), 'src/js/room-webgl.js'), 'utf8');
    expect(js).toMatch(/new win\.CustomEvent\('room-span'/);
    expect(js).toMatch(/of spanSpots\(dims, centre\)/); // its sizes: tests/upstairs.test.js
  });
});

describe('found in the review of 22 dec (late)', () => {
  it('the options of a piece lie over the buttons of the room', () => {
    expect(css).toMatch(/\.planner-app \.planner-stage \.room-stage\[data-view="webgl"\] \{ perspective: none; \}/);
    expect(css).toMatch(/\.planner-stage:has\(\.piece-fan:not\(\[data-docked\], \[hidden\], \[data-moving\]\)\) :is\(\.room-axes, \.room-turns, \.paint-pause, \.room-furnish\) \{ visibility: hidden; \}/);
  });
  it('after scrolling the options of a piece stand under the room, not over the piece', () => {
    expect(css).toMatch(/\.planner-stage\[data-folded\] \.piece-fan\[data-docked\] \{[^}]*bottom: calc\(var\(--room-spare, 0px\) - 48px\)/);
    expect(css).toMatch(/\.planner-stage\[data-folded\] \.room-stage:has\(\.piece-fan\[data-docked\]:not\(\[hidden\]\)\) \{ overflow: visible; \}/);
  });
  it('choosing a piece does not move the room', () => {
    const open = css.split('.room-stage:has(.piece-fan[data-docked]:not([hidden])) {')[1].split('}')[0];
    expect(open).not.toMatch(/top:/);
  });
  it('the message of the scan lies over the turn buttons, and the arrow keys work on the buttons too', async () => {
    const { createRoomPanel } = await import('../src/js/panel.js');
    const w = new JSDOM('<main></main>', { pretendToBeVisual: true }).window;
    const panel = createRoomPanel(w.document, { toolLayer: true });
    w.document.querySelector('main').append(panel.element);
    const parts = [...panel.tools.children].map((n) => n.className);
    expect(parts.findIndex((c) => c.includes('room-status'))).toBeGreaterThan(parts.findIndex((c) => c.includes('room-turns')));
    const event = new w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
    panel.tools.querySelector('.room-turn').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
  });
});

describe('the styles on a phone', () => {
  const phone = css.split('@media (max-width: 899px)').slice(1).join('');
  const rule = (selector) => phone.split(`\n  ${selector} {`)[1]?.split('}')[0] ?? '';
  it('only the picture of the room is pinned; the browser scrolls the rest', () => {
    expect(rule('.planner-app .planner-stage')).toMatch(/display: contents/);
    const room = rule('.planner-app .planner-stage .room-stage');
    expect(room).toMatch(/position: sticky; top: calc\(var\(--planner-header\) - var\(--room-top, 0px\)\)/);
    expect(room).toMatch(/clip-path: inset\(0 0 var\(--room-spare, 0px\)\)/);
    expect(room).toMatch(/height: var\(--room-full\)/);
    expect(rule('.planner-app .planner-stage .room-tools')).toMatch(/position: absolute/);
    expect(phone).not.toMatch(/--scrolled/);
  });
  it('the pinned room can still be turned: nothing lies over it', () => {
    expect(phone).not.toMatch(/data-folded\]::after/);
    expect(phone).toMatch(/\.planner-stage\[data-folded\] :is\([^{]*\.room-turns, \.room-furnish, \.room-scan,[^{]*\{ pointer-events: none; \}/);
  });
  it('measures with the fixed height of the screen', () => {
    expect(phone).toMatch(/--room-full: clamp\(110px, calc\(var\(--screen, 165vw\) - \d+px\), calc\(var\(--screen, 165vw\) \* \.46\)\)/);
  });
  it('on a small iPhone the buttons do not overlap: no arrows in step 2, a higher room in the other steps', () => {
    expect(phone).toMatch(/:root\[data-low\] \.planner-app \.is-sizes \.planner-stage :is\(\.room-axes, \.room-turns\) \{ display: none; \}/);
    expect(phone).toMatch(/:root\[data-low\] \.planner-app:not\(:has\(\.is-sizes\)\) \{ --room-full: 156px; \}/);
  });
  it('the scan button lies over the picture, not behind it', () => {
    expect(phone).toMatch(/\.planner-stage \.room-scan\.room-scan:not\(\[hidden\]\) \{[^}]*z-index: 4/);
  });
  it('only a job with colours gets a row for them', () => {
    expect(rule('.planner-app .planner-stage .paint-colors')).toMatch(/position: static;.*height: 52px/); // no colours, no row
  });
});
