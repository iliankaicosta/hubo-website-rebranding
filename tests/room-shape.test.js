// Feedback Ilian, 23 Dec: the 3D room takes the shape of the scan, with its doors, windows and furniture.
import { describe, it, expect } from 'vitest';
import { roomFromScan } from '../src/js/room-scanned.js';
import { readRoom, scannedSizes, scaledRoom, wallsOf, insideOutline, middleOf } from '../src/js/room-shape.js';
import { roomDimensions, hiddenFaces, orientation } from '../src/js/room-scene.js';
import { buildMaterials, buildPlan, floorArea } from '../src/js/planner-logic.js';
import { savePlan, loadPlan } from '../src/js/plan-store.js';
import { L_SCAN } from './l-scan.js';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync('src/data/mockdata.json', 'utf8'));
const close = (a, b) => expect(a).toBeCloseTo(b, 6);

describe('the room from a scan', () => {
  const { room } = roomFromScan(L_SCAN, 's1');
  it('keeps the outline, the height and an id', () => {
    expect(room).toMatchObject({ id: 's1', width: 5, length: 4, wall: 5, height: 2.5 });
    expect(room.corners).toEqual(L_SCAN.corners);
  });
  it('puts every door and window on the nearest wall, measured along it', () => {
    expect(room.openings).toEqual([
      { kind: 'window', wall: 0, at: 2, width: 1.4, bottom: 0.9, top: 2.1 },
      { kind: 'door', wall: 5, at: 1, width: 0.9, bottom: 0, top: 2.05 },
    ]);
  });
  it('turns the order of the corners when they run the other way, with the same first wall', () => {
    const other = roomFromScan({ ...L_SCAN, corners: [[5, 0], [0, 0], [0, 4], [3, 4], [3, 2.5], [5, 2.5]] }, 's2').room;
    expect(other.corners).toEqual(L_SCAN.corners);
  });
  it('a scan without corners (an older app) gives no room', () => {
    expect(roomFromScan({ width: 5, length: 4, wall: 5, height: 2.5 }, 's3').room).toBeNull();
  });
  it.each([null, 'x', {}, { ...room, corners: [[0, 0], [1, 'a'], [2, 2]] }, { ...room, height: null }, { ...room, corners: [[0, 0], [1, 0]] }, { ...room, width: 0 }])('a broken saved room is ignored (%#)', (broken) => {
    expect(readRoom(broken)).toBeNull();
  });
  it('gives a wall job the longest wall and a floor job width and length, in cm', () => {
    expect(scannedSizes(room, 'hoogte')).toEqual([500, 250]);
    expect(scannedSizes(room, 'lengte')).toEqual([500, 400]);
  });
});

describe('the size fields still work after a scan', () => {
  const { room } = roomFromScan(L_SCAN, 's1');
  it('a floor job scales the whole shape', () => {
    const dims = roomDimensions({ width: 1000, second: 400, isFloor: true }, room);
    expect(dims).toMatchObject({ width: 10, depth: 4, height: 2.5, scan: 's1' });
    expect(dims.outline[0]).toEqual({ x: -5, z: -2 });
    expect(dims.outline[2]).toEqual({ x: 5, z: 0.5 });
  });
  it('a wall job changes the measured wall and the height; the depth stays real', () => {
    const dims = roomDimensions({ width: 500, second: 300, isFloor: false }, room);
    expect(dims).toMatchObject({ width: 5, depth: 4, height: 3 });
  });
  it('without a scan nothing changes', () => {
    expect(roomDimensions({ width: 400, second: 300, isFloor: true })).toEqual({ width: 4, height: 2.6, depth: 3 });
  });
  it('doors and windows stay on their wall, inside it and under the ceiling', () => {
    const { openings } = scaledRoom(room, { width: 100, second: 200, isFloor: false });
    const [win] = openings;
    expect(win.wall).toBe('w0');
    expect(win.width).toBeLessThanOrEqual(1);
    expect(win.top).toBeLessThanOrEqual(2);
    expect(Math.abs(win.center) + win.width / 2).toBeLessThanOrEqual(0.5 + 1e-9);
  });
});

describe('the walls', () => {
  it('a room without a scan keeps its four walls', () => {
    expect(wallsOf({ width: 4, height: 2.6, depth: 3 }).map((w) => w.id)).toEqual(['back', 'left', 'right', 'front']);
  });
  it('an L has six walls that all face into the room', () => {
    const dims = roomDimensions({ width: 500, second: 400, isFloor: true }, roomFromScan(L_SCAN, 's1').room);
    const walls = wallsOf(dims);
    expect(walls.map((w) => w.id)).toEqual(['w0', 'w1', 'w2', 'w3', 'w4', 'w5']);
    for (const w of walls) {
      const at = [{ x: w.x + w.normal[0] * 0.1, z: w.z + w.normal[1] * 0.1 }];
      expect(insideOutline(at, dims)).toBe(true);
    }
    close(walls[0].length, 5);
  });
  it('knows what is inside: not the corner that is left out', () => {
    const dims = roomDimensions({ width: 500, second: 400, isFloor: true }, roomFromScan(L_SCAN, 's1').room);
    const square = (x, z, r = 0.4) => [{ x: x - r, z: z - r }, { x: x + r, z: z - r }, { x: x + r, z: z + r }, { x: x - r, z: z + r }];
    expect(insideOutline(square(-1.5, 1), dims)).toBe(true);
    expect(insideOutline(square(1.5, 1.2), dims)).toBe(false);
    expect(insideOutline(square(0.5, 0.5, 0.6), dims)).toBe(false); // the inner corner sticks into it
    expect(insideOutline(square(-2.1, -1.6), dims)).toBe(true); // tight in a corner
  });
  it('the lamp hangs well inside the room', () => {
    const dims = roomDimensions({ width: 500, second: 400, isFloor: true }, roomFromScan({ ...L_SCAN, corners: [[0, 0], [5, 0], [5, 1], [1, 1], [1, 4], [0, 4]] }, 's1').room);
    expect(insideOutline([middleOf(dims)], dims)).toBe(true);
    expect(middleOf({ width: 4, height: 2, depth: 3 })).toEqual({ x: 0, z: 0 });
  });
  it('hides the scanned walls that stand between you and the room', () => {
    const dims = roomDimensions({ width: 500, second: 400, isFloor: true }, roomFromScan(L_SCAN, 's1').room);
    const hidden = hiddenFaces(orientation(0, 24), dims, 12);
    expect(hidden).toContain('w4');
    expect(hidden).toContain('w2');
    expect(hidden).not.toContain('w0');
    expect(hidden).toContain('ceiling');
    expect(hidden).not.toContain('front');
  });
});

describe('the plan counts the real floor', () => {
  const { room } = roomFromScan(L_SCAN, 's1');
  it('17 m2 instead of 20, and the skirting along the real walls', () => {
    close(floorArea(room, 500, 400), 17);
    close(floorArea(room, 1000, 400), 34);
    const full = buildMaterials('laminaat-leggen', 500, 400, data, 'Gemiddeld');
    const real = buildMaterials('laminaat-leggen', 500, 400, data, 'Gemiddeld', room);
    close(real.areaM2, 17);
    expect(real.lines[0].quantity).toBe(9);
    expect(full.lines[0].quantity).toBe(10);
    close(buildPlan('laminaat-leggen', 500, 400, data, room).areaM2, 17);
  });
  it('a wall job still counts one wall', () => {
    close(buildMaterials('muur-schilderen', 500, 250, data, 'Gemiddeld', room).areaM2, 12.5);
  });
  it('a saved plan remembers the room; a broken room is left out but the plan stays', () => {
    const store = {};
    const storage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => delete store[k] };
    const plan = { project: 'laminaat-leggen', width: 500, height: 400, answer3: '', answer4: '', level: '' };
    savePlan(storage, { ...plan, room });
    expect(loadPlan(storage)).toEqual({ ...plan, id: 'ks1', room }); // a scanned room is a project of its own (25 Dec)
    savePlan(storage, { ...plan, room: { id: 's1' } });
    expect(loadPlan(storage)).toEqual(plan);
  });
});
