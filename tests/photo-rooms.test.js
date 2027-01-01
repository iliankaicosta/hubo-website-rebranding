// Feedback Ilian 27 Dec: "Bekijk in 3D" shows the room of the photo: its shape, wall colour, floor, windows and furniture.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { PHOTO_ROOMS } from '../src/js/photo-rooms.js';
import { scaledRoom, scannedSizes, wallsOf, pointInside } from '../src/js/room-shape.js';
import { secondSizeName } from '../src/js/planner-logic.js';

const read = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');
const data = JSON.parse(read('data/mockdata.json'));
const ids = data.projects.map((p) => p.id);
const webgl = read('js/room-webgl.js');

const sizeOf = (id) => {
  const second = secondSizeName(id);
  const [width, other] = scannedSizes(PHOTO_ROOMS[id].room, second);
  return { width, second: other, isFloor: second !== 'hoogte' };
};
const dimsOf = (id) => scaledRoom(PHOTO_ROOMS[id].room, sizeOf(id));

afterEach(() => vi.resetModules());

describe('the rooms of the photos', () => {
  it('there is one for every job', () => expect(Object.keys(PHOTO_ROOMS).sort()).toEqual([...ids].sort()));

  it.each(ids)('%s keeps its real measures in the 3D room', (id) => {
    const { room } = PHOTO_ROOMS[id];
    const dims = dimsOf(id);
    const [xs, zs] = [0, 1].map((k) => room.corners.map((c) => c[k]));
    expect(Math.min(...xs, ...zs)).toBe(0);
    expect(dims.width).toBeCloseTo(Math.max(...xs), 2);
    expect(dims.depth).toBeCloseTo(Math.max(...zs), 2);
    expect(dims.height).toBeCloseTo(room.height, 2);
  });

  it.each(ids)('%s: every door and window fits in its wall without touching another', (id) => {
    const dims = dimsOf(id);
    for (const wall of wallsOf(dims)) {
      const holes = dims.openings.filter((o) => o.wall === wall.id).sort((a, b) => a.center - b.center);
      let from = -wall.length / 2;
      for (const o of holes) {
        expect(o.center - o.width / 2, wall.id).toBeGreaterThanOrEqual(from);
        expect(o.top).toBeLessThan(dims.height);
        from = o.center + o.width / 2;
      }
      expect(from).toBeLessThanOrEqual(wall.length / 2);
    }
  });

  it.each(ids)('%s: every piece stands inside the room, or hangs on one of its walls', (id) => {
    const dims = dimsOf(id);
    for (const piece of PHOTO_ROOMS[id].pieces) {
      if (piece.wall !== undefined) {
        const wall = wallsOf(dims)[piece.wall];
        expect(piece.at - piece.w / 2, piece.what).toBeGreaterThanOrEqual(0);
        expect(piece.at + piece.w / 2, piece.what).toBeLessThanOrEqual(wall.length + 1e-6);
        expect(piece.lift + piece.h, piece.what).toBeLessThanOrEqual(dims.height);
        continue;
      }
      const r = ((piece.rot ?? 0) * Math.PI) / 180;
      for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const [a, b] = [(i * piece.w * 0.98) / 2, (k * piece.d * 0.98) / 2];
        const spot = { x: piece.x + a * Math.cos(r) + b * Math.sin(r) - dims.width / 2, z: piece.z - a * Math.sin(r) + b * Math.cos(r) - dims.depth / 2 };
        expect(pointInside(spot, dims.outline), `${piece.what} ${JSON.stringify(spot)}`).toBe(true);
      }
    }
  });

  it('every piece has a drawing', () => {
    const drawing = read('js/room-photo.js');
    for (const id of ids) for (const { what } of PHOTO_ROOMS[id].pieces) expect(drawing, what).toMatch(new RegExp(`^  ${what}\\(`, 'm'));
  });

  it('shows what you see in the photo', () => {
    const has = (id) => PHOTO_ROOMS[id].pieces.map((p) => p.what);
    expect(has('muur-schilderen')).toEqual(expect.arrayContaining(['camelback', 'wingchair', 'floorlamp', 'glasscase', 'rug', 'chesstable']));
    expect(has('laminaat-leggen')).toEqual(expect.arrayContaining(['sofa', 'crosstable', 'poster', 'curtain']));
    expect(has('badkamer-betegelen')).toEqual(expect.arrayContaining(['vanity', 'mirror', 'bathtub', 'toilet']));
    expect(has('rek-ophangen')).toEqual(expect.arrayContaining(['framerack']));
  });
});

// Changed 1 Jan (feedback Ilian): the pieces of the photo can be moved, see furniture-free.test.js.
describe('the 3D room of a photo', () => {
  it('never reads or saves your own furniture', () => {
    expect(webgl).toMatch(/const readFurniture = \(\) => \{\s*if \(photo\) return photoFurniture\(photo, dims\);/);
    expect(webgl).toMatch(/if \(next !== layout && !photo\)/);
  });
  it('the window tells you that you can move things', () => {
    expect(read('js/inspiratie-page.js')).toMatch(/Tik op een meubel en sleep het/);
  });
});

describe('the window "Bekijk in 3D"', () => {
  async function open(id, { webgl: on = true, broken = false } = {}) {
    const w = new JSDOM(read('inspiratie.html'), { url: 'http://localhost/inspiratie.html', pretendToBeVisual: true }).window;
    if (on) w.WebGLRenderingContext = function () {};
    w.HTMLCanvasElement.prototype.getContext = () => ({});
    w.matchMedia = () => ({ matches: false, addEventListener() {} });
    const render = vi.fn();
    const createWebglRoom = vi.fn(() => ({ render, dispose() {} }));
    const { initInspiratiePage } = await import('../src/js/inspiratie-page.js');
    await initInspiratiePage({ document: w.document, data, roomLoader: async () => { if (broken) throw new Error('no room'); return { createWebglRoom }; } });
    w.document.querySelector(`[data-project="${id}"] .inspire-room-open`).click();
    if (on && !broken) await vi.waitFor(() => expect(render).toHaveBeenCalled());
    else await new Promise((done) => setTimeout(done, 20));
    return { w, render, createWebglRoom };
  }
  it.each(ids)('%s gives the room of its photo to the 3D view', async (id) => {
    const { w, render } = await open(id);
    const state = render.mock.calls.at(-1)[0];
    expect(state.photo).toEqual(PHOTO_ROOMS[id]);
    expect(state.room).toEqual(PHOTO_ROOMS[id].room);
    expect(scaledRoom(state.room, state.size)).toMatchObject({ width: dimsOf(id).width, depth: dimsOf(id).depth, height: dimsOf(id).height });
    expect(w.document.querySelector('.inspire-room-note').textContent).toMatch(/foto.*geschat/);
  });
  it('names the room of the photo only when that room really shows', async () => {
    const label = (w) => w.document.querySelector('.inspire-image').getAttribute('aria-label');
    const { w } = await open('muur-schilderen');
    await vi.waitFor(() => expect(label(w)).toMatch(/gestreepte zetel/));
    expect(w.document.querySelector('.inspire-room-note').hidden).toBe(false);
    for (const plain of [{ webgl: false }, { broken: true }]) {
      const { w: other } = await open('muur-schilderen', plain);
      expect(label(other)).toBe('Kamer met pas geschilderde blauwe muren');
      expect(other.document.querySelector('.inspire-room-note').hidden).toBe(true);
    }
  });
  it('turns with the left and right arrow keys too', () => {
    expect(webgl).toMatch(/const angles = keyAngles\(event\) \?\? \(photo && .*sideKeys\(event\)\)/);
  });
});
