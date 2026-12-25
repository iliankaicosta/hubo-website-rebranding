// Feedback Ilian, 24 Dec: his room under a pointed roof, with a straight and a sloping side and an extra floor.
import { describe, it, expect } from 'vitest';
import { roomFromScan } from '../src/js/room-scanned.js';
import { readRoom, wallsOf, heightAt, wallTop, roofFaces, mainWall, scannedSizes } from '../src/js/room-shape.js';
import { roomDimensions, hiddenFaces, orientation } from '../src/js/room-scene.js';
import { canStand, addPiece, fitLayout } from '../src/js/room-furniture.js';
import { surfaceArea } from '../src/js/planner-logic.js';
import { ATTIC_SCAN } from './attic-scan.js';
import { L_SCAN } from './l-scan.js';

const { room } = roomFromScan(ATTIC_SCAN, 's1');
const dims = roomDimensions({ width: 500, second: 400, isFloor: true }, room);
const close = (a, b) => expect(a).toBeCloseTo(b, 4);
const areaOf = (spots) => Math.abs(spots.reduce((s, p, i) => s + p.x * spots[(i + 1) % spots.length].z - spots[(i + 1) % spots.length].x * p.z, 0)) / 2;

describe('the pointed roof', () => {
  it('has its real height at every spot', () => {
    close(heightAt(dims, { x: -2.5, z: 0 }), 1);
    close(heightAt(dims, { x: 0.5, z: 0 }), 4);
    close(heightAt(dims, { x: 2.5, z: 0 }), 3);
  });
  it('gives the end wall a point, and the sides their own height', () => {
    const [back, right, , left] = wallsOf(dims).map((wall) => wallTop(dims, wall));
    expect(back.map(([, y]) => +y.toFixed(3))).toEqual([1, 4, 3]);
    close(back[1][0], 0.5);
    expect(right.map(([, y]) => +y.toFixed(3))).toEqual([3, 3]);
    expect(left.map(([, y]) => +y.toFixed(3))).toEqual([1, 1]);
  });
  it('covers the whole floor with two sloping sides', () => {
    const faces = roofFaces(dims);
    expect(faces.map(({ id }) => id)).toEqual(['roof0', 'roof1']);
    close(faces.reduce((sum, { spots }) => sum + areaOf(spots), 0), 20);
    for (const { spots } of faces) for (const p of spots) close(p.y, heightAt(dims, p));
  });
  it('grows with the size fields', () => {
    const big = roomDimensions({ width: 1000, second: 200, isFloor: false }, room);
    close(heightAt(big, { x: 1, z: 0 }), 2);
    close(heightAt(big, { x: -5, z: 0 }), 0.5);
    close(big.lofts[0].height, 1.1);
  });
  it('shows the slope across from you and hides the one you look through', () => {
    const hidden = hiddenFaces(orientation(60, 10), dims, 12);
    const other = hiddenFaces(orientation(-60, 10), dims, 12);
    expect([hidden, other].map((h) => ['roof0', 'roof1'].filter((id) => h.includes(id)).length)).toEqual([1, 1]);
    expect(hidden).not.toEqual(other);
  });
  it('ends at the floor when a slope runs down past it', () => {
    const low = roomDimensions({ width: 500, second: 400, isFloor: true }, roomFromScan({ ...ATTIC_SCAN, roof: [[1, 0, -1], [0, 0, 4]] }, 's2').room);
    expect(heightAt(low, { x: -2.5, z: 0 })).toBe(0);
    expect(wallTop(low, wallsOf(low)[0]).map(([, y]) => +y.toFixed(3))).toEqual([0, 0, 4]);
    expect(roofFaces(low).every(({ spots }) => spots.every((p) => p.y > -1e-6))).toBe(true);
  });
  it('works in a room with a corner left out', () => {
    const l = roomDimensions({ width: 500, second: 400, isFloor: true }, roomFromScan({ ...L_SCAN, roof: [[0, 0.5, 1], [0, 0, 2.5]] }, 's3').room);
    close(roofFaces(l).reduce((sum, { spots }) => sum + areaOf(spots), 0), 17);
  });
});

describe('what is in the attic', () => {
  it('a window in the slope is a roof window; the door stays in its wall', () => {
    expect(dims.openings.map(({ kind }) => kind)).toEqual(['door']);
    expect(dims.skylights).toEqual([{ x: -1.5, z: 0.5, width: 0.8, long: 1 }]);
  });
  // Feedback Ilian, 25 Dec: Apple misses the windows in his slope, the app finds their frames in the raw surface.
  it('roof windows the app found itself join the one Apple named', () => {
    const more = (skylights) => roomFromScan({ ...ATTIC_SCAN, skylights }, 's9').room.skylights;
    const own = { x: 1.2, y: 3.1, width: 0.75, length: 1.09 };
    expect(more([own])).toEqual([room.skylights[0], { x: 1.2, z: 3.1, width: 0.75, long: 1.09 }]);
    for (const broken of [undefined, 'x', [null, 5, { x: 1 }, { ...own, width: 0 }]]) expect(more(broken)).toEqual(room.skylights);
  });
  it('without a roof there is nothing to put a roof window in', () => {
    expect(roomFromScan({ ...L_SCAN, skylights: [{ x: 1, y: 1, width: 0.75, length: 1 }] }, 's9').room).not.toHaveProperty('skylights');
  });
  it('the extra floor is there at its height', () => {
    expect(dims.lofts).toEqual([{ x: 0, z: -1.25, width: 5, depth: 1.5, height: 2.2 }]);
  });
  it('a high cabinet does not fit under the low side, a rug does', () => {
    const [, , , left] = wallsOf(dims);
    const [, right] = wallsOf(dims);
    expect(canStand([], { uid: 'a', id: 'hogekast', wall: left.id, along: 0 }, dims)).toBe(false);
    expect(canStand([], { uid: 'a', id: 'hogekast', wall: right.id, along: 0 }, dims)).toBe(true);
    expect(canStand([], { uid: 'b', id: 'tapijt', x: -1.3, z: 0.8, rot: 0 }, dims)).toBe(true);
    const [cabinet] = addPiece([], 'hogekast', dims);
    expect(cabinet.wall).not.toBe(left.id);
    expect(fitLayout([{ uid: 'a', id: 'hogekast', wall: left.id, along: 0 }], dims)).toEqual([]);
  });
  it('nothing goes through the extra floor', () => {
    const kader = { uid: 'k', id: 'kader', wall: 'w0', along: 0.5 };
    expect(canStand([], { ...kader, lift: 1.4 }, dims)).toBe(true);
    expect(canStand([], { ...kader, lift: 2 }, dims)).toBe(false);
    expect(canStand([], { ...kader, lift: 2.5 }, dims)).toBe(true);
  });
});

describe('the plan of an attic', () => {
  it('a wall job counts the real wall with its point, not a rectangle', () => {
    expect(mainWall(dims).id).toBe('w0');
    expect(scannedSizes(room, 'hoogte')).toEqual([500, 400]);
    close(surfaceArea('muur-schilderen', 500, 400, room), 14.5);
    close(surfaceArea('muur-schilderen', 1000, 400, room), 29);
  });
  it('a side under the slope is not the measured wall, even when it is the longest', () => {
    const long = roomFromScan({ ...ATTIC_SCAN, roof: [[0, 1, 0.5]], height: 4.5, lofts: [] }, 's4').room;
    const back = roomDimensions({ width: 500, second: 450, isFloor: false }, long);
    expect(mainWall(back).id).toBe('w2');
  });
  it('the measured wall grows with the width field, also when it runs from back to front', () => {
    // The ridge along the longest wall: low sides of 1 m, and the end walls of 4 m wide with a point of 3,5 m.
    const ridge = roomFromScan({ ...ATTIC_SCAN, roof: [[0, 1.25, 1], [0, -1.25, 6]], height: 3.5, lofts: [], openings: [] }, 's5').room;
    expect(ridge.wall).toBe(4);
    for (const width of [400, 500, 800, 150]) {
      const now = roomDimensions({ width, second: 350, isFloor: false }, ridge);
      expect(mainWall(now).id).toBe('w1');
      close(mainWall(now).length, width / 100);
      expect(now.width).toBe(5);
      const edge = wallTop(now, mainWall(now));
      const area = edge.slice(1).reduce((sum, [t, y], i) => sum + ((t - edge[i][0]) * (y + edge[i][1])) / 2, 0);
      close(surfaceArea('muur-schilderen', width, 350, ridge), area);
    }
  });
  it('one broken roof window does not take the others along', () => {
    const [good] = room.skylights;
    expect(readRoom({ ...room, skylights: [{ x: 1 }, good] }).skylights).toEqual([good]);
  });
  it('a room without a roof stays as it was', () => {
    const plain = roomFromScan(L_SCAN, 's1').room;
    expect(plain).not.toHaveProperty('roof');
    const flat = roomDimensions({ width: 500, second: 400, isFloor: true }, plain);
    expect(heightAt(flat, { x: 0, z: 0 })).toBe(2.5);
    expect(roofFaces(flat)).toEqual([]);
    expect(mainWall(flat).id).toBe('w0');
  });
  it('is saved with the plan; a broken roof or floor is left out, the room stays', () => {
    expect(readRoom(JSON.parse(JSON.stringify(room)))).toEqual(room);
    const broken = readRoom({ ...room, roof: [[1, 'a', 2]], lofts: [{ x: 1 }], skylights: 'x' });
    expect(broken.corners).toEqual(room.corners);
    for (const key of ['roof', 'lofts', 'skylights']) expect(broken).not.toHaveProperty(key);
  });
});
