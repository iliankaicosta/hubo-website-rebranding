// Apple-design round 3: the illustrated room keeps turning after release, and a new grab stops it.
import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const load = (file) => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js', file));

async function setup({ reduced = false } = {}) {
  const w = new JSDOM('<body><div id="stage"></div></body>', { pretendToBeVisual: true }).window;
  w.matchMedia = (q) => ({ matches: reduced && q.includes('reduce') });
  const stage = w.document.getElementById('stage');
  const { createRoom3d } = await load('room3d.js');
  const room = createRoom3d(w.document, stage);
  stage.append(room.world);
  room.makeTurnable();
  const fire = (type, x, t) => {
    const e = new w.MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: 0 });
    Object.defineProperty(e, 'timeStamp', { value: t });
    stage.dispatchEvent(e);
  };
  const yawOf = () => parseFloat(room.world.style.getPropertyValue('--room-yaw'));
  return { w, stage, room, fire, yawOf };
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

describe('illustrated room coasting', () => {
  it('keeps turning after a fast release', async () => {
    const s = await setup();
    s.fire('pointerdown', 0, 0);
    s.fire('pointermove', 20, 20);
    s.fire('pointermove', 40, 40);
    s.fire('pointerup', 40, 40);
    const atRelease = s.yawOf();
    await wait(120);
    expect(Math.abs(s.yawOf() - atRelease)).toBeGreaterThan(1);
  });
  it('stops when you grab it again', async () => {
    const s = await setup();
    s.fire('pointerdown', 0, 0);
    s.fire('pointermove', 20, 20);
    s.fire('pointermove', 40, 40);
    s.fire('pointerup', 40, 40);
    await wait(60);
    s.fire('pointerdown', 40, 100);
    const held = s.yawOf();
    await wait(100);
    expect(s.yawOf()).toBe(held);
  });
  it('does not roll with reduced motion', async () => {
    const s = await setup({ reduced: true });
    s.fire('pointerdown', 0, 0);
    s.fire('pointermove', 20, 20);
    s.fire('pointermove', 40, 40);
    s.fire('pointerup', 40, 40);
    const atRelease = s.yawOf();
    await wait(100);
    expect(s.yawOf()).toBe(atRelease);
    expect(s.stage.hasAttribute('data-dragging')).toBe(false);
  });
});

describe('buttons and keys take over from a rolling room', () => {
  it('stops the roll when a turn button or an arrow key is used', async () => {
    const s = await setup();
    const roll = () => { s.fire('pointerdown', 0, 0); s.fire('pointermove', 20, 20); s.fire('pointermove', 40, 40); s.fire('pointerup', 40, 40); };
    roll();
    s.stage.querySelector('.room-turns button').click();
    const after = s.yawOf();
    await wait(100);
    expect(s.yawOf()).toBe(after);
    roll();
    s.stage.dispatchEvent(new s.w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    const afterKey = s.yawOf();
    await wait(100);
    expect(s.yawOf()).toBe(afterKey);
  });
});
