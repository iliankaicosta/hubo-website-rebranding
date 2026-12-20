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

// Feedback 20 dec (2): the floor always stays level, wherever you grab the room. So the room turns around
// its own vertical axis (yaw) and you look at it from higher or lower (tilt), but it never rolls.
describe('the floor always stays level', () => {
  it.each([
    [0, 0],
    [37, 24],
    [-120, 80],
    [200, -60],
    [90, 90],
  ])('turned %i degrees and tilted %i degrees, the room stays upright on screen', async (yaw, tilt) => {
    const { orientation } = await scene();
    const [x, y] = orientation(yaw, tilt)([0, 1, 0]);
    expect(Math.abs(x)).toBeLessThan(1e-9); // the vertical of the room never leans left or right
    expect(y).toBeGreaterThanOrEqual(-1e-9); // and never points down (no upside down)
  });
  it('tilting 90 degrees looks straight down on the floor, -90 straight up at the ceiling', async () => {
    const { orientation, hiddenFaces } = await scene();
    expect(hiddenFaces(orientation(0, 90), dims, DISTANCE)).toContain('ceiling');
    expect(hiddenFaces(orientation(0, -90), dims, DISTANCE)).toContain('floor');
  });
  it('the tilt stops at straight down and straight up', async () => {
    const { clampTilt } = await scene();
    expect(clampTilt(130)).toBe(90);
    expect(clampTilt(-200)).toBe(-90);
    expect(clampTilt(24)).toBe(24);
  });
});

describe('input turns around the vertical axis and tilts, never rolls', () => {
  it('dragging sideways turns around the vertical axis, up or down tilts', async () => {
    const { dragAngles } = await scene();
    expect(dragAngles(100, 0)).toEqual({ yaw: 35, tilt: 0 });
    expect(dragAngles(0, 100)).toEqual({ yaw: 0, tilt: 35 });
  });
  it.each([
    ['ArrowUp', -15],
    ['ArrowDown', 15],
  ])('%s tilts by %i degrees', async (key, tilt) => {
    const { keyAngles } = await scene();
    expect(keyAngles({ key })).toEqual({ yaw: 0, tilt });
  });
  it.each([
    ['ArrowLeft', false],
    ['ArrowRight', false],
    ['ArrowLeft', true],
    ['ArrowRight', true],
  ])('%s (Shift: %s) stays with the panel: no roll', async (key, shiftKey) => {
    const { keyAngles } = await scene();
    expect(keyAngles({ key, shiftKey })).toBeNull();
  });
  it.each(['altKey', 'ctrlKey', 'metaKey'])('arrows with %s are left to the browser', async (modifier) => {
    const { keyAngles } = await scene();
    expect(keyAngles({ key: 'ArrowUp', [modifier]: true })).toBeNull();
  });
  it('a finger drag on the WebGL room turns it instead of scrolling the page', () => {
    const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8');
    expect(css).toMatch(/\.room-webgl\s*\{[^}]*touch-action:\s*none/);
  });
  it('there are no roll buttons', () => {
    const js = readFileSync(resolve(root, 'src/js/room-webgl.js'), 'utf8');
    expect(js).not.toMatch(/Rol naar/);
  });
});

describe('the room environment for realistic reflections is vendored', () => {
  it('has RoomEnvironment as a three.js add-on and maps three/addons/', () => {
    expect(existsSync(resolve(root, 'src/vendor/three/addons/environments/RoomEnvironment.js'))).toBe(true);
    const html = readFileSync(resolve(root, 'src/klusplanner.html'), 'utf8');
    expect(html).toMatch(/"three\/addons\/":\s*"\.\/vendor\/three\/addons\/"/);
  });
});
