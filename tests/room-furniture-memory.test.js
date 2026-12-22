// Feedback 22 dec: a smaller room never throws furniture away. Each piece moves along as far as needed, is
// hidden when it really does not fit, and goes back to exactly where you put it when the room grows again.
import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';

const load = () => import(/* @vite-ignore */ resolve(process.cwd(), 'src/js/room-furniture.js'));
const ROOM = { width: 4, height: 2.6, depth: 3.4 };
const fill = (logic, ids, dims = ROOM) => ids.reduce((layout, id) => logic.addPiece(layout, id, dims), []);
const uids = (layout) => layout.map((item) => item.uid);

describe('the room gets smaller and larger again', () => {
  it('a ceiling that is too low hides the tall cabinet; it comes back at the same spot', async () => {
    const logic = await load();
    const wished = fill(logic, ['hogekast', 'zetel']);
    expect(logic.fitLayout(wished, { ...ROOM, height: 1.5 }).map((i) => i.id)).toEqual(['zetel']);
    expect(logic.fitLayout(wished, ROOM)).toEqual(wished);
  });
  it('a piece against a side wall moves along with the wall and back to where it was', async () => {
    const logic = await load();
    const start = logic.addPiece([], 'plant', ROOM);
    const wished = logic.moveTo(start, start[0].uid, { x: 10, z: 1.2 }, ROOM);
    const [small] = logic.fitLayout(wished, { ...ROOM, width: 3 });
    expect(small.x).toBeCloseTo(1.5 - 0.225);
    expect(logic.fitLayout(wished, ROOM)).toEqual(wished);
    expect(logic.fitLayout(wished, { ...ROOM, width: 6 })[0].x).toBeCloseTo(wished[0].x); // not further than before
  });
  it('a piece pushed into another one goes to the nearest free spot instead of away', async () => {
    const logic = await load();
    const wished = [
      { uid: 'plant-1', id: 'plant', size: 1, x: 0.7, z: 1, rot: 0 },
      { uid: 'plant-2', id: 'plant', size: 1, x: 1.7, z: 1, rot: 0 },
    ];
    const small = logic.fitLayout(wished, { ...ROOM, width: 2 });
    expect(uids(small)).toEqual(['plant-1', 'plant-2']);
    for (const item of small) expect(logic.canStand(small, item, { ...ROOM, width: 2 })).toBe(true);
    expect(logic.fitLayout(wished, ROOM)).toEqual(wished);
  });
  it('a piece that can stay where it is never makes way for one that is pushed', async () => {
    const logic = await load();
    const wished = [
      { uid: 'plant-1', id: 'plant', size: 1, x: 1.7, z: 1, rot: 0 },
      { uid: 'plant-2', id: 'plant', size: 1, x: 0.7, z: 1, rot: 0 },
    ];
    const small = logic.fitLayout(wished, { ...ROOM, width: 2 });
    expect(small.find((i) => i.uid === 'plant-2')).toEqual(wished[1]);
    expect(uids(small)).toEqual(['plant-1', 'plant-2']);
  });
});

describe('changes you make while the room is small', () => {
  const small = { ...ROOM, height: 1.5, width: 3 };
  async function setup() {
    const logic = await load();
    const start = fill(logic, ['hogekast', 'plant', 'zetel']);
    const wished = logic.moveTo(start, 'plant-2', { x: 10, z: 1.2 }, ROOM);
    return { logic, wished, layout: logic.fitLayout(wished, small) };
  }
  it('keep the hidden pieces and the old spots of the other pieces', async () => {
    const { logic, wished, layout } = await setup();
    const next = logic.nudge(layout, 'zetel-3', -1, small);
    expect(next).not.toBe(layout);
    const kept = logic.keepWishes(wished, layout, next);
    expect(uids(kept)).toEqual(uids(wished));
    expect(kept[0]).toEqual(wished[0]);
    expect(kept[1]).toEqual(wished[1]);
    expect(kept[2].x).toBe(next.find((i) => i.uid === 'zetel-3').x);
  });
  it('another colour does not change where a pushed piece goes back to', async () => {
    const { logic, wished, layout } = await setup();
    const kept = logic.keepWishes(wished, layout, logic.recolor(layout, 'plant-2', 'zwart'));
    expect(kept[1]).toEqual({ ...wished[1], color: 'zwart' });
  });
  it('another size or a turn does not either, but in a room where nothing was pushed the new spot counts', async () => {
    const { logic, wished } = await setup();
    const narrow = { ...ROOM, width: 3 };
    const layout = logic.fitLayout(wished, narrow);
    const { x, z } = wished[1];
    expect(logic.keepWishes(wished, layout, logic.resize(layout, 'plant-2', 2, narrow))[1]).toMatchObject({ x, z, size: 2 });
    expect(logic.keepWishes(wished, layout, logic.turn(layout, 'plant-2', narrow))[1]).toMatchObject({ x, z, rot: 90 });
    const bigger = logic.resize(wished, 'plant-2', 2, ROOM);
    expect(bigger[1].x).not.toBe(x);
    expect(logic.keepWishes(wished, wished, bigger)).toEqual(bigger);
  });
  it('a cabinet on a side wall was not pushed when only that wall moved: its new spot counts', async () => {
    const logic = await load();
    const narrow = { ...ROOM, width: 3 };
    const wished = [
      { uid: 'onderkast-1', id: 'onderkast', size: 0, wall: 'left', along: -1.5, x: -1.7, z: -1.5 },
    ];
    const layout = logic.fitLayout(wished, narrow);
    const next = logic.resize(layout, 'onderkast-1', 2, narrow);
    expect(next[0].along).not.toBe(-1.5);
    expect(logic.keepWishes(wished, layout, next)[0].along).toBe(next[0].along);
  });
  it('a removed piece stays away and a new one is added', async () => {
    const { logic, wished, layout } = await setup();
    expect(uids(logic.keepWishes(wished, layout, logic.removePiece(layout, 'plant-2')))).toEqual(['hogekast-1', 'zetel-3']);
    const more = logic.addPiece(layout, 'tapijt', small, wished);
    expect(uids(logic.keepWishes(wished, layout, more))).toEqual([...uids(wished), 'tapijt-4']);
  });
  it('a new piece never gets the number of a hidden piece', async () => {
    const logic = await load();
    const wished = fill(logic, ['hogekast']);
    const layout = logic.fitLayout(wished, small);
    expect(layout).toEqual([]);
    expect(logic.addPiece(layout, 'hogekast', ROOM, wished)[0].uid).toBe('hogekast-2');
  });
});
