// Feedback 20 dec (3): zoom in and out on the WebGL room: two fingers up zooms in, down zooms out,
// plus two magnifier buttons (and + and - keys for the keyboard).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const scene = () => import(/* @vite-ignore */ resolve(root, 'src/js/room-scene.js'));

describe('zoom level', () => {
  it('stays between the closest and the farthest view', async () => {
    const { clampZoom, ZOOM_MIN, ZOOM_MAX } = await scene();
    expect(ZOOM_MIN).toBeLessThan(1);
    expect(ZOOM_MAX).toBeGreaterThan(1);
    expect(clampZoom(100)).toBe(ZOOM_MAX);
    expect(clampZoom(0.01)).toBe(ZOOM_MIN);
    expect(clampZoom(1.2)).toBe(1.2);
  });
  it('starts a little farther away than before, so the room is not so big', async () => {
    const { START_ZOOM } = await scene();
    expect(START_ZOOM).toBeLessThan(1);
  });
});

describe('two fingers up zooms in, down zooms out', () => {
  it('on a phone: two fingers moving up (negative dy) zoom in', async () => {
    const { swipeZoomFactor } = await scene();
    expect(swipeZoomFactor(-40)).toBeGreaterThan(1);
    expect(swipeZoomFactor(40)).toBeLessThan(1);
    expect(swipeZoomFactor(0)).toBe(1);
  });
  it('on a trackpad: two fingers up (natural scrolling, positive deltaY) zoom in', async () => {
    const { wheelZoomFactor } = await scene();
    expect(wheelZoomFactor({ deltaY: 30 })).toBeGreaterThan(1);
    expect(wheelZoomFactor({ deltaY: -30 })).toBeLessThan(1);
  });
  it('a wheel that counts in lines (Firefox) zooms as much as one that counts in pixels', async () => {
    const { wheelZoomFactor } = await scene();
    expect(wheelZoomFactor({ deltaY: 3, deltaMode: 1 })).toBeCloseTo(wheelZoomFactor({ deltaY: 48 }), 5);
  });
  it('buttons and keys use one zoom step', async () => {
    const { keyZoomFactor, ZOOM_STEP } = await scene();
    expect(keyZoomFactor({ key: '+' })).toBe(ZOOM_STEP);
    expect(keyZoomFactor({ key: '-' })).toBeCloseTo(1 / ZOOM_STEP, 10);
    const js = readFileSync(resolve(root, 'src/js/room-webgl.js'), 'utf8');
    expect(js).not.toMatch(/zoomBy\((1\.25|0\.8)\)/);
  });
  it('a pinch on the trackpad (Ctrl with the wheel) zooms in when spreading', async () => {
    const { wheelZoomFactor } = await scene();
    expect(wheelZoomFactor({ deltaY: -10, ctrlKey: true })).toBeGreaterThan(1);
    expect(wheelZoomFactor({ deltaY: 10, ctrlKey: true })).toBeLessThan(1);
  });
});

describe('keys and buttons', () => {
  it.each([['+', true], ['=', true], ['-', false]])('key %s zooms in: %s', async (key, zoomsIn) => {
    const { keyZoomFactor } = await scene();
    expect(keyZoomFactor({ key }) > 1).toBe(zoomsIn);
  });
  it('other keys and shortcuts do not zoom', async () => {
    const { keyZoomFactor } = await scene();
    expect(keyZoomFactor({ key: 'a' })).toBeNull();
    expect(keyZoomFactor({ key: '+', metaKey: true })).toBeNull();
    expect(keyZoomFactor({ key: '-', ctrlKey: true })).toBeNull();
  });
  it('the WebGL room has a zoom in and a zoom out button', () => {
    const js = readFileSync(resolve(root, 'src/js/room-webgl.js'), 'utf8');
    expect(js).toMatch(/'Zoom in'/);
    expect(js).toMatch(/'Zoom uit'/);
  });
});
