// Feedback Ilian, 24 Dec, after the scan of his own room: a slope that gets less steep halfway, and slopes in the
// colour of the walls. A side of the roof with a bend is a list of planes, of which the highest counts.
import { describe, it, expect } from 'vitest';
import { roomFromScan } from '../src/js/room-scanned.js';
import { readRoom, wallsOf, heightAt, wallTop, roofFaces, ceilingAt } from '../src/js/room-shape.js';
import { roomDimensions } from '../src/js/room-scene.js';
import { drawShell } from '../src/js/room-shell.js';
import { ATTIC_SCAN } from './attic-scan.js';

// 5 x 4 m, the ridge at x = 1: steep down to 1,1 m, then nearly level.
const BENT = { ...ATTIC_SCAN, height: 4.3, roof: [[1, 0, 3.3], [[-1.1, 0, 5.4], [-0.42, 0, 2.7]]], lofts: [], openings: [] };
const { room } = roomFromScan(BENT, 'b1');
const dims = roomDimensions({ width: 500, second: 400, isFloor: true }, room);
const real = (x) => Math.min(3.3 + x, Math.max(5.4 - 1.1 * x, 2.7 - 0.42 * x));

describe('a slope with a bend', () => {
  it('has its real height on both parts, also after a change of size', () => {
    for (const x of [0.2, 1.5, 3, 3.9, 4.2, 5]) expect(heightAt(dims, { x: x - 2.5, z: 1 })).toBeCloseTo(real(x), 4);
    const wide = roomDimensions({ width: 1000, second: 400, isFloor: true }, room);
    expect(heightAt(wide, { x: 2 * 4.5 - 5, z: 0 })).toBeCloseTo(real(4.5), 4);
  });
  it('shows the bend in the end wall', () => {
    const edge = wallTop(dims, wallsOf(dims)[0]).map(([x, y]) => [+(x + 2.5).toFixed(2), +y.toFixed(2)]);
    expect(edge).toEqual([[0, 3.3], [1, 4.3], [3.97, 1.03], [5, 0.6]]);
  });
  it('covers the floor with three sides, each at its own height', () => {
    const faces = roofFaces(dims);
    expect(new Set(faces.map(({ id }) => id)).size).toBe(3);
    const area = (spots) => Math.abs(spots.reduce((s, p, i) => s + p.x * spots[(i + 1) % spots.length].z - spots[(i + 1) % spots.length].x * p.z, 0)) / 2;
    expect(faces.reduce((sum, { spots }) => sum + area(spots), 0)).toBeCloseTo(20, 4);
    for (const { id, spots, middle } of faces) {
      for (const p of spots) expect(p.y).toBeCloseTo(heightAt(dims, p), 4);
      expect(ceilingAt(dims, { x: middle[0], z: middle[2] })).toBe(id);
    }
  });
  it('is saved with the plan; a broken plane in it leaves the roof out', () => {
    expect(readRoom(JSON.parse(JSON.stringify(room)))).toEqual(room);
    expect(readRoom({ ...room, roof: [[1, 0, 3], [[1, 'a', 2], [0, 0, 2]]] })).not.toHaveProperty('roof');
    expect(readRoom({ ...room, roof: [[]] })).not.toHaveProperty('roof');
  });
});

describe('the colour of the slopes', () => {
  const draw = (shape) => {
    const [materials, on] = [new Proxy({}, { get: (_, name) => name }), []];
    drawShell(shape, { materials, box: () => ({ position: { set() {} } }), on: (face, ...meshes) => on.push([face, meshes[0]]) });
    return on.filter(([face]) => /^roof|ceiling/.test(face)).map(([, mesh]) => mesh);
  };
  it('a slope gets the paint of the walls, a flat ceiling stays white', () => {
    expect(draw(dims).map(({ material }) => material)).toEqual(['wall', 'wall', 'wall']);
    const capped = roomDimensions({ width: 500, second: 400, isFloor: true }, roomFromScan({ ...BENT, height: 2.5 }, 'b2').room);
    expect(draw(capped).map(({ material }) => material).sort()).toEqual(['ceiling', 'wall', 'wall']);
  });
  it('a tile on the slope is as big as on the wall', () => {
    const [mesh] = draw(dims); // rises 1 m over 1 m, 4 m long
    const { uv } = mesh.geometry.attributes;
    const range = (get) => Math.max(...Array.from({ length: uv.count }, (_, i) => get(i))) - Math.min(...Array.from({ length: uv.count }, (_, i) => get(i)));
    expect(range((i) => uv.getX(i)) * dims.width).toBeCloseTo(4, 3);
    expect(range((i) => uv.getY(i)) * dims.height).toBeCloseTo(Math.SQRT2, 3);
  });
});
