// US-03.21: the room turns a full 360 degrees (TC-03.21.a, b, c).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8');

async function room() {
  const { window } = new JSDOM('<!doctype html><div class="room-stage"></div>');
  const { createRoom3d } = await import(/* @vite-ignore */ resolve(root, 'src/js/room3d.js'));
  const stage = window.document.querySelector('.room-stage');
  const r = createRoom3d(window.document, stage);
  stage.append(r.world);
  r.makeTurnable();
  return { window, stage, r };
}
const yawOf = (r) => parseFloat(r.world.style.getPropertyValue('--room-yaw'));
const facing = (r, name) => r.world.querySelector(`[data-face="${name}"]`)?.getAttribute('data-facing');
function pointer(window, stage, type, clientX) {
  const event = new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX, button: 0, buttons: type === 'pointerup' ? 0 : 1 });
  Object.defineProperties(event, { pointerId: { value: 1 }, isPrimary: { value: true } });
  stage.dispatchEvent(event);
}

describe('the room is a closed space (TC-03.21.a)', () => {
  it.each(['back', 'left', 'right', 'front'])('has a %s wall as a face', async (name) => {
    const { r } = await room();
    expect(r.world.querySelectorAll(`[data-face="${name}"]`)).toHaveLength(1);
  });
  it('has a ceiling', async () => {
    const { r } = await room();
    expect(r.world.querySelectorAll('[data-face="ceiling"]')).toHaveLength(1);
  });
});

describe('turning without a limit (TC-03.21.b)', () => {
  it.each([[200, -160], [720, 0], [-200, 160], [90, 90], [180, 180], [-180, 180], [370, 10]])('turnTo(%i) ends at %i degrees', async (input, expected) => {
    const { r } = await room();
    r.turnTo(input);
    expect(yawOf(r)).toBeCloseTo(expected, 5);
  });
  it('dragging 720 px or more goes around past the old 65 degree limit', async () => {
    const { window, stage, r } = await room();
    r.turnTo(0);
    pointer(window, stage, 'pointerdown', 0);
    pointer(window, stage, 'pointermove', 400);
    expect(Math.abs(yawOf(r))).toBeGreaterThan(65);
    pointer(window, stage, 'pointermove', 720);
    const value = yawOf(r);
    expect(value).toBeGreaterThan(-180);
    expect(value).toBeLessThanOrEqual(180);
    pointer(window, stage, 'pointerup', 720);
  });
  it('the arrow keys turn the focusable stage left and right', async () => {
    const { window, stage, r } = await room();
    expect(stage.getAttribute('tabindex')).toBe('0');
    r.turnTo(0);
    stage.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const right = yawOf(r);
    expect(right).toBeGreaterThan(0);
    stage.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    stage.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(yawOf(r)).toBeCloseTo(-right, 5);
  });
  it('the turn buttons still work and keep turning past 65 degrees', async () => {
    const { stage, r } = await room();
    r.turnTo(0);
    const right = stage.querySelector('[aria-label="Draai naar rechts"]');
    for (let i = 0; i < 6; i += 1) right.click();
    expect(Math.abs(yawOf(r))).toBeGreaterThan(65);
  });
});

describe('walls turning towards you are see-through (TC-03.21.c)', () => {
  it.each([
    [0, { front: 'front', back: 'back' }],
    [60, { front: 'front', back: 'back', left: 'front', right: 'back' }],
    [-60, { front: 'front', back: 'back', left: 'back', right: 'front' }],
    [150, { front: 'back', back: 'front', left: 'front', right: 'back' }],
    [180, { front: 'back', back: 'front' }],
  ])('at %i degrees the walls get data-facing', async (angle, expected) => {
    const { r } = await room();
    r.turnTo(angle);
    for (const [name, value] of Object.entries(expected)) expect(facing(r, name), `${name} at ${angle}`).toBe(value);
  });
  it('data-facing follows the room while it turns', async () => {
    const { r } = await room();
    r.turnTo(60);
    const before = facing(r, 'left');
    r.turnTo(-60);
    expect(facing(r, 'left')).not.toBe(before);
  });
  it('walls with data-facing="front" are see-through in the stylesheet', () => {
    const rule = css.match(/[^{}]*\.room-face\[data-facing="front"\][^{}]*\{[^}]*\}/g)?.join('\n') ?? '';
    expect(rule).toMatch(/opacity:\s*0(\.\d+)?\b|display:\s*none|visibility:\s*hidden/);
  });
});
