// Spike for the realistic 3D room (plan-3d-kamer.md, step 1): the logic behind the WebGL room.
// The drawing itself (three.js) cannot run in jsdom; it is checked in the browser.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const scene = () => import(/* @vite-ignore */ resolve(root, 'src/js/room-scene.js'));

describe('room size in meters', () => {
  it('a wall job keeps a fixed depth and uses the wall height', async () => {
    const { roomDimensions } = await scene();
    expect(roomDimensions({ width: 420, second: 260, isFloor: false })).toEqual({ width: 4.2, height: 2.6, depth: 3.4 });
  });
  it('a floor job uses the floor length as depth and a normal ceiling height', async () => {
    const { roomDimensions } = await scene();
    expect(roomDimensions({ width: 420, second: 350, isFloor: true })).toEqual({ width: 4.2, height: 2.6, depth: 3.5 });
  });
});

describe('walls between the viewer and the room are hidden', () => {
  it.each([
    [0, ['front']],
    [180, ['back']],
    [90, ['left']],
    [-90, ['right']],
  ])('at %i degrees: %j', async (yaw, hidden) => {
    const { hiddenWalls } = await scene();
    expect(hiddenWalls(yaw)).toEqual(hidden);
  });
});

describe('what each job shows in the room', () => {
  it('painting colours every wall with the chosen paint (Ilian, 22 dec)', async () => {
    const { surfacesFor } = await scene();
    const s = surfacesFor({ projectId: 'muur-schilderen', paintHex: '#8fa88b', pattern: 'recht' });
    expect(s.walls).toEqual({ kind: 'paint', color: '#8fa88b', finish: 'mat' });
    expect(s.floor.kind).toBe('floor');
  });
  it('laminate shows planks in the chosen pattern', async () => {
    const { surfacesFor } = await scene();
    expect(surfacesFor({ projectId: 'laminaat-leggen', pattern: 'visgraat' }).floor).toEqual({ kind: 'planks', pattern: 'visgraat' });
    expect(surfacesFor({ projectId: 'laminaat-leggen', pattern: 'recht' }).floor).toEqual({ kind: 'planks', pattern: 'recht' });
  });
  it('a satin finish is another paint than matt', async () => {
    const { surfacesFor } = await scene();
    const walls = (finish) => surfacesFor({ projectId: 'muur-schilderen', paintHex: '#8fa88b', finish }).walls;
    expect(walls('Mat').finish).toBe('mat');
    expect(walls('Zijdeglans').finish).toBe('zijdeglans');
  });
  it('the joints get the chosen colour', async () => {
    const { surfacesFor } = await scene();
    const grout = (finish) => surfacesFor({ projectId: 'badkamer-betegelen', finish }).walls.grout;
    expect(['Wit', 'Grijs', 'Zwart', 'zwarte voegen', '', null, 'constructor'].map(grout)).toEqual(['wit', 'grijs', 'zwart', 'zwart', 'grijs', 'grijs', 'grijs']);
  });
  it('tiling shows tiles on every wall', async () => {
    const { surfacesFor } = await scene();
    expect(surfacesFor({ projectId: 'badkamer-betegelen' }).walls.kind).toBe('tiles');
  });
  it('a shelf job puts a shelf on the back wall', async () => {
    const { surfacesFor } = await scene();
    expect(surfacesFor({ projectId: 'rek-ophangen' }).shelf).toBe(true);
    expect(surfacesFor({ projectId: 'muur-schilderen' }).shelf).toBe(false);
  });
});

describe('plank layout for the floor texture', () => {
  it('straight planks lie in rows with staggered joints', async () => {
    const { plankRects } = await scene();
    const rects = plankRects('recht', 8);
    expect(rects.length).toBeGreaterThan(8);
    expect(rects.every((r) => r.h === 1)).toBe(true);
    const firstJoint = (row) => rects.filter((r) => r.y === row).map((r) => r.x).sort((a, b) => a - b).find((x) => x > 0);
    expect(firstJoint(0)).not.toBe(firstJoint(1));
  });
  it('herringbone alternates horizontal and vertical planks of the same size', async () => {
    const { plankRects } = await scene();
    const rects = plankRects('visgraat', 16);
    const horizontal = rects.filter((r) => r.w > r.h);
    const vertical = rects.filter((r) => r.h > r.w);
    expect(horizontal.length).toBeGreaterThan(4);
    expect(vertical.length).toBe(horizontal.length);
    expect(horizontal[0].w).toBe(vertical[0].h);
  });
});

// Since 20 dec the WebGL room is on by default (Ilian). ?kamer=css goes back to the CSS room on purpose.
describe('the switch for the WebGL room', () => {
  it('is on by default with WebGL and without reduced motion; ?kamer=css turns it off', async () => {
    const { wantsWebglRoom } = await scene();
    expect(wantsWebglRoom({ search: '', hasWebgl: true, reducedMotion: false })).toBe(true);
    expect(wantsWebglRoom({ search: '?kamer=3d', hasWebgl: true, reducedMotion: false })).toBe(true);
    expect(wantsWebglRoom({ search: '?kamer=css', hasWebgl: true, reducedMotion: false })).toBe(false);
    expect(wantsWebglRoom({ search: '', hasWebgl: false, reducedMotion: false })).toBe(false);
    expect(wantsWebglRoom({ search: '', hasWebgl: true, reducedMotion: true })).toBe(false);
  });
  it('does not probe for WebGL when the CSS room is asked for, so no WebGL context is made', async () => {
    const { wantsWebglRoom } = await scene();
    let probed = 0;
    const hasWebgl = () => (probed += 1) > 0;
    expect(wantsWebglRoom({ search: '?kamer=css', hasWebgl, reducedMotion: false })).toBe(false);
    expect(probed).toBe(0);
    expect(wantsWebglRoom({ search: '', hasWebgl, reducedMotion: false })).toBe(true);
    expect(probed).toBe(1);
  });
});

describe('the CSS room tells a WebGL view what to draw', () => {
  async function panel() {
    const { window } = new JSDOM('<!doctype html><body></body>');
    const { createRoomPanel } = await import(/* @vite-ignore */ resolve(root, 'src/js/panel.js'));
    const p = createRoomPanel(window.document, { color: 'salie' });
    window.document.body.append(p.element);
    const states = [];
    p.attachView({ render: (state) => states.push(state) });
    return { p, states, window };
  }
  it('marks the stage so the CSS room hides', async () => {
    const { p } = await panel();
    expect(p.element.querySelector('.room-stage').getAttribute('data-view')).toBe('webgl');
  });
  it('sends size, job, colour, pattern and turn', async () => {
    const { p, states } = await panel();
    p.update('4,20', '2,60', 'muur-schilderen');
    expect(states.at(-1)).toMatchObject({ size: { width: 420, second: 260, isFloor: false }, projectId: 'muur-schilderen', paintHex: '#8fa88b' });
    p.setPattern('visgraat');
    expect(states.at(-1).pattern).toBe('visgraat');
    p.turnTo(40);
    expect(states.at(-1).yaw).toBe(40);
  });
  it('turning with the arrow keys also turns the WebGL view', async () => {
    const { p, states, window } = await panel();
    const stage = p.element.querySelector('.room-stage');
    stage.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(states.at(-1).yaw).not.toBe(states[0].yaw);
  });
});

describe('three.js is vendored without a build step', () => {
  it('has the module, its core and the licence in src/vendor/three', () => {
    for (const file of ['three.module.js', 'three.core.js', 'LICENSE']) expect(existsSync(resolve(root, 'src/vendor/three', file))).toBe(true);
  });
  it('the planner page maps "three" in an import map', () => {
    const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
    expect(html).toMatch(/<script type="importmap">[\s\S]*"three":\s*"\.\/vendor\/three\/three\.module\.js"/);
  });
  it('the CSS room is hidden when the WebGL view is on', () => {
    const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8');
    expect(css).toMatch(/\.room-stage\[data-view="webgl"\][^{]*\.room-world[^{]*\{[^}]*display:\s*none/);
  });
});
