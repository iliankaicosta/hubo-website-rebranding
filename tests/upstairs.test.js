// Feedback Ilian, 24 Dec: his extra floor runs on past the wall of the room below. That part gets its own walls and roof,
// the room turns around the piece you choose, and the raw scan can still be shared while you correct the room.
import { describe, it, expect, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { roomFromScan } from '../src/js/room-scanned.js';
import { readRoom, upstairsOf, wallsOf, wallEdge, heightAt, roomReach } from '../src/js/room-shape.js';
import { roomDimensions, hiddenFaces, orientation, turnCentre, spanSpots } from '../src/js/room-scene.js';
import { drawShell } from '../src/js/room-shell.js';
import * as edit from '../src/js/room-edit.js';
import { openRoomEditor } from '../src/js/room-editor.js';
import { shareScan } from '../src/js/room-scan.js';
import { ATTIC_SCAN } from './attic-scan.js';
import { L_SCAN } from './l-scan.js';

// 5 x 4 m, ridge at x = 3; the boards lie 2,2 m high and run 1,5 m past the front wall.
const BEYOND = { ...ATTIC_SCAN, lofts: [{ x: 1, y: 2.5, width: 3, length: 3, height: 2.2 }] };
const SIZE = { width: 500, second: 400, isFloor: true };
const dimsOf = (scan, size = SIZE) => roomDimensions(size, roomFromScan(scan, 'u1').room);
const box = (spots) => ['x', 'z'].map((k) => [Math.min(...spots.map((p) => p[k])), Math.max(...spots.map((p) => p[k]))].map((v) => +v.toFixed(2)));

describe('an extra floor that runs on past the wall below', () => {
  const dims = dimsOf(BEYOND);
  const { parts, walls, faces } = upstairsOf(dims);
  it('has a part outside the room below, with walls where there is height above the boards', () => {
    expect(parts).toHaveLength(1);
    expect(box(parts[0].spots)).toEqual([[-1.5, 1.5], [2, 3.5]]);
    // Front and right; on the left the roof (2 m) is already below the boards (2,2 m).
    expect(walls.map(({ length }) => +length.toFixed(2)).sort()).toEqual([1.5, 3]);
    for (const { x, z, normal, floor } of walls) {
      expect(floor).toBe(2.2);
      expect((0 - x) * normal[0] + (2.75 - z) * normal[1]).toBeGreaterThan(0); // faces into the space
    }
  });
  it('has the same roof above it, never below its boards', () => {
    for (const { spots } of faces) for (const p of spots) {
      expect(p.y).toBeGreaterThan(2.199);
      expect(p.y).toBeCloseTo(heightAt(dims, p), 4);
    }
    expect(Math.max(...faces.flatMap(({ spots }) => spots.map(({ y }) => y)))).toBeCloseTo(4, 4);
  });
  it('opens the wall between, from the boards up', () => {
    const front = wallsOf(dims)[2];
    const edge = wallEdge(dims, front);
    const at = (x) => edge.filter(([t]) => Math.abs(front.x + front.along[0] * t - x) < 0.01).map(([, y]) => +y.toFixed(2));
    expect(Math.min(...at(-1.5))).toBeCloseTo(2, 2); // here the roof is lower than the boards
    expect(at(1.5).sort()).toEqual([2.2, 3.5]);
    expect(edge.filter(([t]) => Math.abs(front.x + front.along[0] * t) < 1.49).every(([, y]) => y <= 2.201)).toBe(true);
    expect(wallEdge(dims, wallsOf(dims)[0]).some(([, y]) => y > 3.9)).toBe(true);
  });
  it('grows with the sizes of the planner', () => {
    const wide = dimsOf(BEYOND, { width: 1000, second: 400, isFloor: true });
    expect(box(upstairsOf(wide).parts[0].spots)).toEqual([[-3, 3], [2, 3.5]]);
  });
  it('hides its walls from outside, and counts for how far away you look', () => {
    const hidden = hiddenFaces(orientation(0, 20), dims, 14);
    const facing = walls.find(({ normal }) => normal[1] < -0.9);
    expect(hidden).toContain(facing.id);
    expect(hiddenFaces(orientation(180, 20), dims, 14)).not.toContain(facing.id);
    expect(roomReach(dims)).toBeGreaterThan(roomReach(dimsOf(ATTIC_SCAN)));
    expect(roomReach(dimsOf(ATTIC_SCAN))).toBeCloseTo(Math.hypot(5, 4) / 2, 4);
  });
  it('is drawn', () => {
    const ids = [];
    const material = {};
    drawShell(dims, { materials: new Proxy({}, { get: () => material }), box: () => ({ position: { set() {} } }), on: (face) => ids.push(face) });
    for (const { id } of walls) expect(ids).toContain(id);
  });
});

describe('ordinary extra floors stay as they were', () => {
  it.each([['inside the room', ATTIC_SCAN.lofts], ['a few centimeters too long', [{ x: 1, y: 2.5, width: 3, length: 1.7, height: 2.2 }]], ['none', []]])('%s', (_, lofts) => {
    expect(upstairsOf(dimsOf({ ...ATTIC_SCAN, lofts }))).toEqual({ parts: [], walls: [], faces: [] });
  });
  it('two floors next to each other are one space', () => {
    const { parts, walls } = upstairsOf(dimsOf({ ...ATTIC_SCAN, lofts: [{ x: 1, y: 4, width: 1.5, length: 1.5, height: 2.2 }, { x: 2.5, y: 4, width: 1.5, length: 1.5, height: 2.2 }] }));
    expect(parts).toHaveLength(2);
    expect(walls).toHaveLength(3); // 2 x front and right; nothing between them
  });
  it('in the corner of an L it fills the corner, also under a flat ceiling', () => {
    const { corners } = L_SCAN;
    const [w, l] = [0, 1].map((k) => Math.max(...corners.map((c) => c[k])));
    const dims = roomDimensions({ width: w * 100, second: l * 100, isFloor: true }, roomFromScan({ ...L_SCAN, lofts: [{ x: 0, y: 0, width: w, length: l, height: 1.8 }] }, 'u2').room);
    const { parts, walls, faces } = upstairsOf(dims);
    expect(parts).toHaveLength(1);
    expect(walls).toHaveLength(2);
    expect(faces).toEqual([expect.objectContaining({ id: 'ceiling', level: true })]);
  });
});

describe('the room turns around what you choose', () => {
  const dims = { width: 5, height: 3, depth: 4 };
  it('is the middle of the room, or the middle of the chosen piece', () => {
    expect(turnCentre(dims, null)).toEqual([0, 1.5, 0]);
    expect(turnCentre(dims, { x: 1, z: -1, bottom: 0.2, h: 0.6 })).toEqual([1, 0.5, -1]);
  });
  it('tells the phone page where the room stands, also when it turns around a low piece in a corner', () => {
    const heights = (spots) => [Math.min(...spots.map(([y]) => y)), Math.max(...spots.map(([y]) => y))];
    const wide = (spots) => Math.max(...spots.map(([, z]) => z));
    const [middle, bed] = [spanSpots(dims, [0, 1.5, 0]), spanSpots(dims, [2, 0.2, -1])];
    expect(heights(middle)).toEqual([-1.5, 1.5]);
    expect(wide(middle)).toBeCloseTo(Math.hypot(5, 4) / 2, 4);
    expect(heights(bed).map((v) => +v.toFixed(2))).toEqual([-0.2, 2.8]); // the room moved up on the screen
    expect(wide(bed)).toBeCloseTo(Math.hypot(5, 4) / 2 + Math.hypot(2, 1), 4);
  });
  it('still hides the walls between you and the room', () => {
    // Close to the right wall and turned a little: seen from the piece you look past the inside of that wall.
    const from = (centre) => hiddenFaces(orientation(-10, 0), dims, 6, centre);
    expect(from([0, 1.5, 0])).not.toContain('right');
    expect(from([-2.4, 1.5, 0])).not.toContain('right');
    expect(from([2.4, 1.5, 0])).toEqual(expect.arrayContaining(['front', 'right']));
  });
});

describe('sharing the raw scan while correcting', () => {
  const RAW = '3F2504E0-4F89-11D3-9A0C-0305E82C3301';
  const { room } = roomFromScan({ ...ATTIC_SCAN, raw: RAW }, 's1');
  it('the room remembers which scan it came from, also after a correction', () => {
    expect(readRoom(JSON.parse(JSON.stringify(room))).raw).toBe(RAW);
    const changed = edit.setHeight(edit.editableRoom(room, SIZE), 4.2);
    expect(edit.finishRoom(changed, [], 's2').room.raw).toBe(RAW);
    expect(roomFromScan(ATTIC_SCAN, 's1').room).not.toHaveProperty('raw');
    expect(readRoom({ ...room, raw: { a: 1 } })).not.toHaveProperty('raw');
  });
  it('asks the app, and only when there is one and it knows the scan', async () => {
    const postMessage = vi.fn(async () => true);
    const win = { webkit: { messageHandlers: { huboScan: { postMessage } } } };
    expect(shareScan({}, room)).toBeNull();
    expect(shareScan(win, roomFromScan(ATTIC_SCAN, 's1').room)).toBeNull();
    expect(await shareScan(win, room)()).toBe(true);
    expect(postMessage).toHaveBeenCalledWith({ share: RAW });
  });
  it('has a button in the editor, and says so when the scan is gone', async () => {
    const doc = new JSDOM('<body></body>').window.document;
    const button = () => [...doc.querySelectorAll('.room-editor button')].find((b) => b.textContent === 'Deel de ruwe scan');
    const own = edit.editableRoom(room, SIZE);
    openRoomEditor(doc, { room: own, onDone() {} });
    expect(button()).toBeUndefined();
    doc.querySelector('.room-editor').remove();
    const share = vi.fn(async () => false);
    openRoomEditor(doc, { room: own, share, onDone() {} });
    button().click();
    expect(share).toHaveBeenCalled();
    await vi.waitFor(() => expect(doc.querySelector('.editor-status').textContent).toContain('niet meer op je iPhone'));
  });
  it('draws the walls of the upper part in the editor as part of that floor', () => {
    const doc = new JSDOM('<body></body>').window.document;
    openRoomEditor(doc, { room: edit.editableRoom(roomFromScan(BEYOND, 's1').room, SIZE), onDone() {} });
    expect(doc.querySelectorAll('.editor-drawing polygon.is-wall[data-part="loft-0"]')).toHaveLength(2);
  });
});
