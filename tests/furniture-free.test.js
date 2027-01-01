// Feedback Ilian, 1 Jan: a piece goes past what stands in the way, goes back where it came from although the edges
// overlap a little, and in the example rooms everything can be moved too.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { canStand, fitLayout, footprint, moveOnWall, moveTo, nudge, pieceOf, removePiece, shapeOf, turn } from '../src/js/room-furniture.js';
import { PHOTO_ROOMS } from '../src/js/photo-rooms.js';
import { photoFurniture } from '../src/js/photo-furniture.js';
import { scaledRoom, wallsOf } from '../src/js/room-shape.js';

const dims = { width: 5, height: 2.5, depth: 4 };
const chair = { uid: 'stoel-1', id: 'stoel', size: 0, rot: 0, x: -2, z: 0 };
// A bed across the whole depth of the room: no way around it.
const bed = { uid: 'bed-2', id: 'matras', rot: 0, x: 0, z: 0, w: 1.6, d: 4, h: 0.6 };
const piece = (layout, uid) => layout.find((item) => item.uid === uid);

describe('a piece goes past what is in the way', () => {
  it('waits at the near edge, and stands at the other side once you point past the middle', () => {
    let layout = [chair, bed];
    const xs = [];
    for (let x = -1.9; x <= 1.95; x += 0.1) {
      layout = moveTo(layout, chair.uid, { x, z: 0 }, dims);
      xs.push(piece(layout, chair.uid).x);
      expect(canStand(layout, piece(layout, chair.uid), dims)).toBe(true);
    }
    expect(xs).toContain(-1.01); // against the bed: 0.8 and half of its own 0.42
    expect(xs).toContain(1.01);
    expect(xs.some((x) => Math.abs(x) < 1)).toBe(false);
    expect(piece(layout, chair.uid).x).toBeCloseTo(1.9, 1);
  });
  it('also when you move fast', () => {
    const layout = moveTo([chair, bed], chair.uid, { x: 1.8, z: 0.5 }, dims);
    expect(piece(layout, chair.uid)).toMatchObject({ x: 1.8, z: 0.5 });
  });
  it('a cabinet on a wall passes another one', () => {
    const [low, high] = [{ uid: 'a-1', id: 'onderkast', size: 1, wall: 'back', along: -2, x: -2, z: -1.7 }, { uid: 'b-2', id: 'hogekast', size: 2, wall: 'back', along: 0, x: 0, z: -1.7 }];
    const places = [];
    let layout = [low, high];
    for (let x = -2; x <= 1.55; x += 0.1) {
      layout = moveTo(layout, 'a-1', { x, z: -1.9 }, dims);
      places.push(piece(layout, 'a-1').along);
    }
    expect(places).toContain(-0.8);
    expect(places).toContain(0.8);
    expect(piece(layout, 'a-1').along).toBeCloseTo(1.3, 1); // the door needs the rest
  });
  it('a frame passes another one at its own height', () => {
    const frame = (uid, along) => ({ uid, id: 'kader', size: 1, wall: 'back', along, lift: 1.4, x: along, z: -1.985 });
    const layout = moveOnWall([frame('k-1', -1), frame('k-2', 0)], 'k-1', { along: 0.3, lift: 1.4 }, dims);
    expect(piece(layout, 'k-1')).toMatchObject({ along: 0.5, lift: 1.4 });
  });
});

describe('a piece goes back where it came from', () => {
  const table = { uid: 't-1', id: 'blok', rot: 0, x: 0, z: 0, w: 1.2, d: 0.6, h: 0.7, lift: 0 };
  const on = (uid, x, w) => ({ uid, id: 'blok', rot: 0, x, z: 0, w, d: 0.3, h: 0.4, lift: 0.7 });
  it('on a table, between two others that leave 4 cm too little', () => {
    const start = [table, on('links-2', -0.42, 0.3), on('mid-3', 0, 0.58), on('rechts-4', 0.42, 0.3)];
    const off = moveTo(start, 'mid-3', { x: 0, z: 1.4 }, dims);
    expect(shapeOf(piece(off, 'mid-3')).lift).toBe(0);
    const back = moveTo(off, 'mid-3', { x: 0.01, z: 0.01 }, dims);
    expect(piece(back, 'mid-3')).toMatchObject({ lift: 0.7 });
    expect(Math.abs(piece(back, 'mid-3').x)).toBeLessThan(0.03);
  });
  it('next to what it only just touches it clicks to the edge, on top of the table', () => {
    const start = [table, on('links-2', -0.3, 0.4), { ...on('mid-3', 1.8, 0.4), lift: 0 }];
    const back = moveTo(start, 'mid-3', { x: 0, z: 0 }, dims);
    expect(piece(back, 'mid-3')).toMatchObject({ x: 0.1, lift: 0.7 });
  });
  it('stays there when the room is drawn again, and can be moved away', () => {
    const tight = [on('links-2', -0.42, 0.3), on('mid-3', 0, 0.58), on('rechts-4', 0.42, 0.3)].map((item) => ({ ...item, lift: 0 }));
    expect(fitLayout(tight, dims)).toEqual(tight);
    expect(piece(nudge([tight[0], tight[1]], 'mid-3', 1, dims), 'mid-3').x).toBeCloseTo(0.1, 2);
  });
  it('but never sinks through a thin one or deep into another', () => {
    const thin = { uid: 'd-1', id: 'blok', rot: 0, x: 0, z: 0, w: 1, d: 1, h: 0.04, lift: 0 };
    expect(canStand([thin], { ...chair, x: 0 }, dims, null, 0.05)).toBe(false);
    expect(canStand([bed], { ...chair, x: -0.94 }, dims, null, 0.05)).toBe(false);
  });
});

describe('the example rooms', () => {
  const room = (id) => {
    const photo = PHOTO_ROOMS[id];
    const size = scaledRoom(photo.room, { width: photo.room.width * 100, second: photo.room.length * 100, isFloor: true });
    return { photo, size, layout: fitLayout(photoFurniture(photo, size), size) };
  };
  const ids = Object.keys(PHOTO_ROOMS);
  it.each(ids)('%s: every piece of the photo stands exactly where the photo has it', (id) => {
    const { photo, size, layout } = room(id);
    expect(layout).toHaveLength(photo.pieces.length);
    photo.pieces.forEach((from, i) => {
      const item = layout[i];
      expect(pieceOf(item.id), from.what).toBeTruthy();
      expect(shapeOf(item)).toMatchObject({ w: from.w, d: from.d, h: from.h });
      if (from.wall === undefined) {
        expect(item.x + size.width / 2).toBeCloseTo(from.x, 2);
        expect(item.z + size.depth / 2).toBeCloseTo(from.z, 2);
        expect(item.rot).toBe(from.rot ?? 0);
      } else {
        expect(item.wall).toBe(`w${from.wall}`);
        expect(item.along + wallsOf(size)[from.wall].length / 2).toBeCloseTo(from.at, 2);
        expect(item.lift).toBe(from.lift);
      }
    });
  });
  // Somewhere in the room there is another place for every piece.
  it.each(ids)('%s: every piece can be moved', (id) => {
    const { size, layout } = room(id);
    for (const item of layout) {
      const moved = (next) => next !== layout && footprint(piece(next, item.uid), size).some((corner, i) => Math.hypot(corner.x - footprint(item, size)[i].x, corner.z - footprint(item, size)[i].z) > 0.04 || piece(next, item.uid).lift !== item.lift);
      const goals = [-0.4, -0.2, 0.2, 0.4].flatMap((part) => [-0.4, 0, 0.4].map((other) => ({ x: part * size.width, z: other * size.depth })));
      const ways = item.wall
        ? [-0.4, -0.2, 0.2, 0.4].map((part) => moveOnWall(layout, item.uid, { along: part * wallsOf(size).find((wall) => wall.id === item.wall).length, lift: item.lift }, size)).concat([-0.2, 0.2].map((up) => moveOnWall(layout, item.uid, { along: item.along, lift: item.lift + up }, size)))
        : goals.map((spot) => moveTo(layout, item.uid, spot, size));
      expect(ways.some(moved), item.id).toBe(true);
    }
  });
  it('the sofa can go to the other side of its room, turn and leave', () => {
    const { size, layout } = room('muur-schilderen');
    const sofa = layout.find((item) => /zetel/i.test(pieceOf(item.id).name));
    const next = moveTo(layout, sofa.uid, { x: sofa.x, z: 1.8 }, size);
    expect(piece(next, sofa.uid).z).toBeGreaterThan(1);
    expect(piece(turn(next, sofa.uid, size), sofa.uid).rot).toBe(90);
    expect(removePiece(layout, sofa.uid, size)).toHaveLength(layout.length - 1);
  });
  it('the 3D room picks them up, and keeps nothing of it', () => {
    const webgl = readFileSync(resolve(process.cwd(), 'src/js/room-webgl.js'), 'utf8');
    expect(webgl).toMatch(/if \(photo\) return photoFurniture\(photo, dims\);/);
    expect(webgl).not.toMatch(/if \(photo\) return null;/);
    expect(webgl).toMatch(/if \(next !== layout && !photo\)/);
  });
});
