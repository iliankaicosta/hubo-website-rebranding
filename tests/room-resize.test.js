// Feedback 22 dec: the room flickered while scrolling. Giving a canvas a size wipes it, so that only happens
// when the size really changed, and the room is drawn again at once (not one frame later).
import { describe, it, expect, vi } from 'vitest';
import { resolve } from 'node:path';

const load = () => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/room-lifecycle.js'));

describe('the size of the room canvas', () => {
  it('is set and drawn in one go, in that order', async () => {
    const { createResizer } = await load();
    const calls = [];
    const resize = createResizer({ setSize: (w, h) => calls.push(['size', w, h]), draw: () => calls.push(['draw']) });
    resize(375, 325);
    expect(calls).toEqual([['size', 375, 325], ['draw']]);
  });
  it('is left alone when nothing changed or the room is not on screen', async () => {
    const { createResizer } = await load();
    const setSize = vi.fn();
    const resize = createResizer({ setSize, draw: () => {} });
    resize(375, 325);
    resize(375, 325);
    resize(0, 325);
    resize(375, 0);
    expect(setSize).toHaveBeenCalledTimes(1);
    resize(375, 331);
    expect(setSize).toHaveBeenCalledTimes(2);
  });
});
