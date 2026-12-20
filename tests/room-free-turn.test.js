// Feedback 20 dec: the realistic room turns freely around the x, y and z axes (plan-3d-kamer.md, step 2).
// The turning itself is drawn by three.js; the logic (which faces to hide, input to angles) is tested here.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const scene = () => import(/* @vite-ignore */ resolve(root, 'src/js/room-scene.js'));
const dims = { width: 4, height: 2.6, depth: 3.4 };
const DISTANCE = 12;
const identity = (v) => v;
// Turned +90 degrees around x: you look down on the floor from above.
const fromAbove = ([x, y, z]) => [x, -z, y];
// Turned 180 degrees around x: the room is upside down and turned around.
const upsideDown = ([x, y, z]) => [x, -y, -z];
// Turned 90 degrees around z: the room lies on its side.
const onItsSide = ([x, y, z]) => [-y, x, z];

describe('faces between you and the room are hidden, from any side', () => {
  it('straight from the front only the front wall hides', async () => {
    const { hiddenFaces } = await scene();
    expect(hiddenFaces(identity, dims, DISTANCE)).toEqual(['front']);
  });
  it('from above the ceiling hides and the floor stays', async () => {
    const { hiddenFaces } = await scene();
    const hidden = hiddenFaces(fromAbove, dims, DISTANCE);
    expect(hidden).toContain('ceiling');
    expect(hidden).not.toContain('floor');
  });
  it('upside down the back wall hides and the front wall shows', async () => {
    const { hiddenFaces } = await scene();
    const hidden = hiddenFaces(upsideDown, dims, DISTANCE);
    expect(hidden).toContain('back');
    expect(hidden).not.toContain('front');
  });
  it('on its side the front wall still hides and the floor, ceiling and back stay', async () => {
    const { hiddenFaces } = await scene();
    expect(hiddenFaces(onItsSide, dims, DISTANCE)).toEqual(['front']);
  });
});

describe('input turns the room around the axes of the screen', () => {
  it('dragging sideways turns around y, dragging up or down around x', async () => {
    const { dragAngles } = await scene();
    const sideways = dragAngles(100, 0);
    expect(sideways.y).toBeGreaterThan(0);
    expect(sideways.x).toBe(0);
    const down = dragAngles(0, 100);
    expect(down.x).toBeGreaterThan(0);
    expect(down.y).toBe(0);
  });
  it('dragging with Shift rolls around z', async () => {
    const { dragAngles } = await scene();
    const roll = dragAngles(100, 0, { roll: true });
    expect(roll.z).not.toBe(0);
    expect(roll.x).toBe(0);
    expect(roll.y).toBe(0);
  });
  it.each([
    ['ArrowUp', false, 'x', -15],
    ['ArrowDown', false, 'x', 15],
    ['ArrowLeft', true, 'z', 15],
    ['ArrowRight', true, 'z', -15],
  ])('%s (Shift: %s) turns 15 degrees around %s', async (key, shiftKey, axis, degrees) => {
    const { keyAngles } = await scene();
    expect(keyAngles({ key, shiftKey })).toMatchObject({ [axis]: degrees });
  });
  it.each(['altKey', 'ctrlKey', 'metaKey'])('arrows with %s are left to the browser', async (modifier) => {
    const { keyAngles } = await scene();
    expect(keyAngles({ key: 'ArrowUp', [modifier]: true })).toBeNull();
    expect(keyAngles({ key: 'ArrowLeft', shiftKey: true, [modifier]: true })).toBeNull();
  });
  it('a finger drag on the WebGL room turns it instead of scrolling the page', () => {
    const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8');
    expect(css).toMatch(/\.room-webgl\s*\{[^}]*touch-action:\s*none/);
  });
  it('plain left and right stay with the panel (turning around y)', async () => {
    const { keyAngles } = await scene();
    expect(keyAngles({ key: 'ArrowLeft', shiftKey: false })).toBeNull();
    expect(keyAngles({ key: 'ArrowRight', shiftKey: false })).toBeNull();
  });
});

describe('the room environment for realistic reflections is vendored', () => {
  it('has RoomEnvironment as a three.js add-on and maps three/addons/', () => {
    expect(existsSync(resolve(root, 'src/vendor/three/addons/environments/RoomEnvironment.js'))).toBe(true);
    const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
    expect(html).toMatch(/"three\/addons\/":\s*"\.\/vendor\/three\/addons\/"/);
  });
});
