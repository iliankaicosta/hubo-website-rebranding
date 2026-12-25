// Feedback Ilian, 24 Dec: after a scan you can correct the bare room by hand: lengths, corners, degrees, heights.
import { describe, it, expect } from 'vitest';
import * as edit from '../src/js/room-edit.js';
import { roomFromScan } from '../src/js/room-scanned.js';
import { readRoom, scaledRoom } from '../src/js/room-shape.js';
import { ATTIC_SCAN } from './attic-scan.js';
import { L_SCAN } from './l-scan.js';

const own = (room) => ({ width: room.width * 100, second: room.length * 100, isFloor: true });
const start = (scan, id = 's1') => {
  const { room } = roomFromScan(scan, id);
  return edit.editableRoom(room, own(room));
};
const flat = () => start({ ...L_SCAN, corners: [[0, 0], [5, 0], [5, 4], [0, 4]], area: 20, openings: [{ kind: 'door', x: 1, y: 0, width: 0.9, bottom: 0, top: 2 }, { kind: 'window', x: 4, y: 0, width: 1, bottom: 1, top: 2 }] });
const attic = () => start(ATTIC_SCAN);
const lengths = (room) => edit.wallLengths(room).map((v) => +v.toFixed(3));
const close = (a, b) => expect(a).toBeCloseTo(b, 2);

describe('walls and corners', () => {
  it('starts with the room as it stands in the planner, also after a change of size', () => {
    const { room } = roomFromScan(ATTIC_SCAN, 's1');
    const wide = edit.editableRoom(room, { width: 1000, second: 400, isFloor: true });
    expect(lengths(wide)).toEqual([10, 4, 10, 4]);
    expect([wide.width, wide.length, wide.height]).toEqual([10, 4, 4]);
    expect(readRoom(wide)).toEqual(wide);
    close(edit.slopeOf(wide, 0).degrees, 26.57);
  });
  it('a longer wall keeps the room straight', () => {
    const room = edit.setWall(flat(), 0, 6);
    expect(lengths(room)).toEqual([6, 4, 6, 4]);
    expect(edit.anglesOf(room).map(Math.round)).toEqual([90, 90, 90, 90]);
    expect(room.width).toBe(6);
  });
  it('one wall of an L does not bend the others', () => {
    const room = edit.setWall(start(L_SCAN), 0, 5.5);
    expect(lengths(room)[0]).toBe(5.5);
    expect(edit.anglesOf(room).every((angle) => Math.abs(angle % 90) < 0.01)).toBe(true);
  });
  it('an angle in degrees turns the next wall and keeps its length', () => {
    const room = edit.setAngle(flat(), 1, 100);
    expect(edit.anglesOf(room)[1]).toBeCloseTo(100, 1); // corners are kept in whole millimeters
    close(lengths(room)[1], 4);
  });
  it('a corner can be moved, added and taken away; doors and windows stay in place', () => {
    const more = edit.addCorner(flat(), 0);
    expect(more.corners).toHaveLength(5);
    expect(more.openings.map(({ wall, at }) => [wall, at])).toEqual([[0, 1], [1, 1.5]]);
    const moved = edit.moveCorner(more, 1, [0, -3]);
    expect(moved.corners[1]).toEqual([0, -3]);
    const back = edit.removeCorner(more, 1);
    expect(back.corners).toHaveLength(4);
    expect(back.openings.map(({ wall, at }) => [wall, at])).toEqual([[0, 1], [0, 4]]);
  });
  it('taking away the first corner keeps the openings on their walls', () => {
    const room = edit.removeCorner(edit.addCorner(flat(), 3), 0);
    expect(room.corners).toHaveLength(4);
    expect(room.openings.every(({ wall }) => wall >= 0 && wall < 4)).toBe(true);
  });
  it('refuses a room that cannot exist', () => {
    expect(edit.moveCorner(flat(), 0, [9, 9])).toBeNull(); // the walls would cross
    expect(edit.setWall(flat(), 0, 0)).toBeNull();
    expect(edit.setWall(flat(), 0, 30)).toBeNull();
    expect(edit.setAngle(flat(), 0, 400)).toBeNull();
    const triangle = edit.removeCorner(flat(), 0);
    expect(edit.removeCorner(triangle, 0)).toBeNull();
  });
});

describe('the height and the roof', () => {
  it('a flat ceiling goes up and down', () => close(edit.setHeight(flat(), 2.8).height, 2.8));
  it('a pointed roof goes up as a whole', () => {
    const room = edit.setHeight(attic(), 4.5);
    close(room.height, 4.5);
    close(edit.slopeOf(room, 0).low, 1.5);
  });
  it('the degrees of a slope turn it around its highest edge', () => {
    const before = attic();
    close(edit.slopeOf(before, 0).degrees, 45);
    const room = edit.setSlope(before, 0, 50);
    close(edit.slopeOf(room, 0).degrees, 50);
    close(room.height, 4);
    close(edit.slopeOf(room, 0).low, 4 - 3 * Math.tan((50 * Math.PI) / 180));
  });
  it('the low side goes up with the same degrees', () => {
    const room = edit.setLow(attic(), 0, 1.4);
    close(edit.slopeOf(room, 0).low, 1.4);
    close(edit.slopeOf(room, 0).degrees, 45);
    expect(room.height).toBeGreaterThan(4);
  });
  it('a bend makes the lower half less steep', () => {
    const room = edit.addBend(attic(), 0);
    expect(edit.slopesOf(room).filter(({ seen }) => seen)).toHaveLength(3);
    close(edit.slopeOf(room, 0).degrees, 45);
    close(edit.slopeOf(room, 1).degrees, 22.5);
    close(room.height, 4);
    expect(edit.slopesOf(edit.removeSlope(room, 1))).toHaveLength(2);
  });
  it('a flat room can get a slope, and lose it again', () => {
    const room = edit.addSlope(flat(), 3);
    close(room.height, 2.5);
    close(edit.slopeOf(room, 0).low, 1);
    close(edit.slopeOf(room, 0).degrees, 45);
    close(edit.setHeight(room, 2.8).height, 2.8);
    close(edit.slopeOf(edit.setHeight(room, 2.8), 0).low, 1);
    const none = edit.removeSlope(room, 0);
    expect(none).not.toHaveProperty('roof');
    close(none.height, 2.5);
  });
  it('every change gives a room that can be saved', () => {
    for (const room of [edit.setSlope(attic(), 1, 40), edit.addSlope(flat(), 1), edit.setWall(attic(), 1, 5), edit.addBend(attic(), 1)]) {
      expect(readRoom(JSON.parse(JSON.stringify(room)))).toEqual(room);
      expect(room.wallShare).toBeGreaterThan(0);
    }
  });
});

describe('what is in the room', () => {
  it('an extra floor, a roof window, a door: change, add and take away', () => {
    const wider = edit.setItem(attic(), 'lofts', 0, { depth: 2, height: 2.3 });
    expect(wider.lofts[0]).toMatchObject({ width: 5, depth: 2, height: 2.3 });
    expect(edit.removeItem(wider, 'lofts', 0)).not.toHaveProperty('lofts');
    expect(edit.addItem(flat(), 'lofts').lofts).toHaveLength(1);
    expect(edit.addItem(attic(), 'skylights', 1).skylights).toHaveLength(2);
    const door = edit.addItem(flat(), 'openings', 2, 'door');
    expect(door.openings.at(-1)).toMatchObject({ kind: 'door', wall: 2, bottom: 0 });
    expect(edit.removeItem(door, 'openings', 0).openings).toHaveLength(2);
    expect(edit.setItem(flat(), 'openings', 0, { width: -1 })).toBeNull();
    expect(edit.setItem(flat(), 'openings', 0, { width: 9 })).toBeNull();
  });
});

describe('ready', () => {
  it('gives a new room with the furniture still in its place', () => {
    const { pieces } = roomFromScan({ ...L_SCAN, objects: [{ kind: 'sofa', form: '', x: 2, y: 2, turn: 0, width: 1.9, depth: 0.9, height: 0.8, bottom: 0 }] }, 's1');
    const before = start(L_SCAN);
    const wide = edit.setWall(before, 0, 6);
    const { room, pieces: [sofa] } = edit.finishRoom(wide, pieces, 's2');
    expect(room.id).toBe('s2');
    expect(sofa.scan).toBe('s2');
    expect(sofa.uid).not.toBe(pieces[0].uid);
    // As far from the back left corner as before.
    const corner = (shape) => { const { outline } = scaledRoom(shape, own(shape)); return [Math.min(...outline.map((p) => p.x)), Math.min(...outline.map((p) => p.z))]; };
    close(sofa.x - corner(room)[0], pieces[0].x - corner(before)[0]);
    close(sofa.z - corner(room)[1], pieces[0].z - corner(before)[1]);
  });
  it('without a roof the longest wall comes first, with its door', () => {
    const { room } = edit.finishRoom(edit.setWall(flat(), 1, 7), [], 's2');
    expect(lengths(room)[0]).toBe(7);
    expect(room.wall).toBe(7);
    const door = room.openings.find(({ kind }) => kind === 'door');
    expect(lengths(room)[door.wall]).toBe(5);
  });
});

// Findings of the review of 24 Dec.
describe('what must not go wrong', () => {
  const cabinet = { uid: 'k', id: 'hangkast', wall: 'w2', along: 0.5, x: 0, z: 2 };
  const plant = { uid: 'p', id: 'plant', x: 1, z: -1.77, rot: 0 };
  const spotOf = (room, { wall, along }) => {
    const i = Number(wall.slice(1));
    const [a, b] = [room.corners[i], room.corners[(i + 1) % room.corners.length]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [0, 1].map((k) => (a[k] + b[k]) / 2 + ((b[k] - a[k]) / long) * along);
  };
  it.each([
    ['another wall becomes the longest', (room) => edit.setWall(room, 1, 6)],
    ['a corner more', (room) => edit.addCorner(room, 0)],
    ['a corner less', (room) => edit.removeCorner(edit.addCorner(room, 0), 1)],
    ['nothing moves', (room) => edit.setHeight(room, 2.6)],
  ])('your own cabinet stays on its wall, your plant on its spot: %s', (_, change) => {
    const before = flat();
    const changed = change(before);
    const { room, pieces } = edit.finishRoom(changed, [cabinet, plant], 's2', before);
    const front = Math.max(...changed.corners.map(([, z]) => z));
    const [x, z] = spotOf(room, pieces[0]);
    close(x, -0.5); // wall 2 runs from right to left
    close(z, front);
    expect(pieces[0]).toMatchObject({ uid: 'k' });
    expect(pieces[0]).not.toHaveProperty('scan');
    const middle = [0, 1].map((k) => (Math.min(...changed.corners.map((c) => c[k])) + Math.max(...changed.corners.map((c) => c[k]))) / 2);
    close(pieces[1].x + middle[0], 1);
    close(pieces[1].z + middle[1], -1.77);
  });
  it('a room with a very short wall can be corrected too', () => {
    const corners = [[0, 0], [5, 0], [5, 4], [2, 4], [2, 3.92], [0, 3.92]];
    const room = start({ ...L_SCAN, corners, openings: [] });
    expect(room).not.toBeNull();
    expect(edit.setWall(room, 0, 5.5)).not.toBeNull();
    expect(edit.setHeight(room, 2.7).height).toBe(2.7);
    expect(edit.setWall(room, 1, 0.05)).toBeNull();
    expect(edit.setHeight(room, 25)).toBeNull();
  });
  it('a pointed roof always goes up, however the height was rounded', () => {
    for (let degrees = 5; degrees < 60; degrees += 5) {
      for (let width = 3; width < 6; width += 0.31) {
        const steep = Math.tan((degrees * Math.PI) / 180);
        const height = 2 + (steep * width) / 2;
        const room = start({ ...ATTIC_SCAN, width, corners: [[0, 0], [width, 0], [width, 4], [0, 4]], height, roof: [[steep, 0, 2], [-steep, 0, 2 + steep * width]], lofts: [], openings: [] });
        expect(edit.setHeight(room, room.height + 0.5).height).toBeCloseTo(height + 0.5, 1);
      }
    }
  });
  it('a door or window stays inside a wall that got shorter', () => {
    const room = edit.setWall(flat(), 0, 2);
    for (const { at, width } of room.openings) expect(at + width / 2).toBeLessThanOrEqual(2.001);
  });
  it('an extra floor never sticks through a lower ceiling', () => {
    const room = edit.setHeight(edit.setItem(edit.addItem(flat(), 'lofts'), 'lofts', 0, { height: 2.3 }), 2);
    expect(room.lofts[0].height).toBeLessThan(2);
  });
});

// Feedback Ilian, 25 Dec: the width and the height of every surface.
describe('the width and height of every surface', () => {
  const heights = (room) => room.corners.map((_, i) => +edit.wallHeight(room, i).toFixed(2));
  it('under a flat ceiling all walls are as high as the room', () => {
    expect(heights(flat())).toEqual([2.5, 2.5, 2.5, 2.5]);
    expect(edit.setWallHeight(flat(), 2, 2.7).height).toBe(2.7);
  });
  it('a low wall under a slope gets higher, and the ridge stays', () => {
    const room = attic();
    const low = heights(room).indexOf(Math.min(...heights(room)));
    const to = heights(room)[low] + 0.3;
    const higher = edit.setWallHeight(room, low, to);
    close(edit.wallHeight(higher, low), to);
    close(higher.height, room.height);
    expect(lengths(higher)).toEqual(lengths(room));
    expect(edit.setWallHeight(room, low, 9)).toBeNull(); // higher than the ridge: that is no slope any more
  });
  it('the wall under the point lifts the whole roof', () => {
    const room = attic();
    const top = heights(room).indexOf(Math.max(...heights(room)));
    close(edit.setWallHeight(room, top, room.height + 0.2).height, room.height + 0.2);
  });
  it('a wall that ends just beside the ridge takes the whole roof along', () => {
    // 4 wide with the ridge in the middle; wall 1 runs from front to back 5 cm beside it.
    const room = start({ ...L_SCAN, corners: [[0, 0], [2.05, 0], [2.05, 2], [4, 2], [4, 4], [0, 4]], openings: [], height: 3, area: 12, wall: 4, width: 4, length: 4, roof: [[1, 0, 1], [-1, 0, 5]] });
    const wall = heights(room).findIndex((h, i) => Math.abs(h - 2.95) < 0.001 && Math.abs(room.corners[i][0] - room.corners[i + 1][0]) < 0.001);
    const higher = edit.setWallHeight(room, wall, 3.05);
    close(edit.wallHeight(higher, wall), 3.05);
    close(higher.height, 3.1);
  });
  it('a slope is measured along the roof', () => {
    const room = attic();
    const { width, long } = edit.slopeSize(room, 0);
    const longer = edit.setSlopeLong(room, 0, long + 0.2);
    close(edit.slopeSize(longer, 0).long, long + 0.2);
    close(longer.height, room.height);
    const wider = edit.setSlopeWidth(room, 0, width + 0.5);
    close(edit.slopeSize(wider, 0).width, width + 0.5);
    expect(edit.setSlopeLong(room, 0, 0.5)).toBeNull(); // shorter than the floor under it
  });
  it('works for a slope with a bend too', () => {
    const room = edit.addBend(attic(), 0);
    for (const n of [0, 1]) {
      const { long } = edit.slopeSize(room, n);
      const changed = edit.setSlopeLong(room, n, long + 0.05);
      if (changed) expect(Math.abs(edit.slopeSize(changed, n).long - long - 0.05)).toBeLessThan(0.01);
    }
    expect(edit.setSlopeLong(room, 0, edit.slopeSize(room, 0).long + 0.05)).not.toBeNull();
  });
  it('the floor stretches with everything on its walls and above it', () => {
    const room = edit.setFloor(flat(), 0, 6);
    expect([room.width, room.length]).toEqual([6, 4]);
    expect(room.openings.map(({ at }) => at)).toEqual([1.2, 4.8]);
    const tall = attic();
    const wide = edit.setFloor(tall, 0, tall.width + 1);
    expect(wide.width).toBe(tall.width + 1);
    close(wide.height, tall.height);
    expect(heights(wide)).toEqual(heights(tall));
    expect(edit.setFloor(flat(), 1, 25)).toBeNull();
  });
  it('gives the size you asked for, or refuses: a slope never disappears', () => {
    const room = edit.addSlope(flat(), 1);
    for (const v of [0.5, 1.4, 2, 2.4, 2.6, 3, 5]) {
      const changed = edit.setLow(room, 0, v);
      if (changed) {
        expect(edit.slopeOf(changed, 0).seen).toBe(true);
        close(edit.slopeOf(changed, 0).low, v);
      }
    }
    expect(edit.setLow(room, 0, 5)).toBeNull();
    expect(edit.setLow(room, 0, 1.4)).not.toBeNull();
    room.corners.forEach((_, i) => [0.4, 1, 2, 3, 5].forEach((v) => {
      const changed = edit.setWallHeight(room, i, v);
      if (changed) close(edit.wallHeight(changed, i), v);
    }));
  });
  it('the lower edge above a bend goes to the height you asked for', () => {
    const room = edit.addBend(attic(), 0);
    const { low } = edit.slopeOf(room, 0);
    for (const v of [low - 0.05, low + 0.05, low + 0.2]) close(edit.slopeOf(edit.setLow(room, 0, v), 0).low, v);
  });
});
