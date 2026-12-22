// Feedback 22 dec: first tap a piece, only then can you drag it. Dragging over a piece you did not choose
// turns the room, so nothing moves by accident.
import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';

const load = () => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/room-press.js'));

describe('a press on the room', () => {
  it('on a piece you did not choose turns the room', async () => {
    const { startPress } = await load();
    expect(startPress({ x: 0, y: 0 }, 'plant-1', null).action).toBe('turn');
    expect(startPress({ x: 0, y: 0 }, 'plant-1', 'zetel-2').action).toBe('turn');
  });
  it('on the chosen piece moves it, but only after a real drag', async () => {
    const { startPress } = await load();
    const press = startPress({ x: 10, y: 10 }, 'plant-1', 'plant-1');
    expect(press.action).toBe('move');
    expect(press.dragged({ x: 13, y: 12 })).toBe(false);
    expect(press.dragged({ x: 30, y: 10 })).toBe(true);
    expect(press.dragged({ x: 10, y: 10 })).toBe(true); // back at the start is still a drag
  });
  it('on an empty spot turns the room', async () => {
    const { startPress } = await load();
    expect(startPress({ x: 0, y: 0 }, null, 'plant-1').action).toBe('turn');
  });
});

describe('letting go', () => {
  it('a tap chooses the piece, or lets go of it on an empty spot', async () => {
    const { startPress } = await load();
    expect(startPress({ x: 0, y: 0 }, 'plant-1', null).choice()).toBe('plant-1');
    expect(startPress({ x: 0, y: 0 }, null, 'plant-1').choice()).toBeNull();
    expect(startPress({ x: 0, y: 0 }, 'plant-1', 'plant-1').choice()).toBe('plant-1');
  });
  it('a drag changes nothing about the choice', async () => {
    const { startPress } = await load();
    const press = startPress({ x: 0, y: 0 }, 'plant-1', 'zetel-2');
    press.dragged({ x: 40, y: 0 });
    expect(press.choice()).toBe('zetel-2');
  });
});
