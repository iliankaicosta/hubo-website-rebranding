// Feedback Ilian, 26 Dec: a cupboard that stood on something must go back on it, edges click together, and pieces
// take any size and any colour.
import { describe, it, expect } from 'vitest';
import { roomFromScan } from '../src/js/room-scanned.js';
import { roomDimensions } from '../src/js/room-scene.js';
import { addPiece, canStand, colourOf, fitLayout, keepWishes, measure, moveOnWall, moveTo, moveToWall, nextWall, nudge, raise, recolor, removePiece, resize, shapeOf, topsFor, turn } from '../src/js/room-furniture.js';
import { loadFurniture, saveFurniture } from '../src/js/furniture-store.js';
import { L_SCAN } from './l-scan.js';

const object = (kind, x, y, rest = {}) => ({ kind, form: '', x, y, turn: 0, width: 0.6, depth: 0.6, height: 0.8, bottom: 0, ...rest });
const scan = (...objects) => roomFromScan({ ...L_SCAN, objects }, 's1');
const dims = roomDimensions({ width: 500, second: 400, isFloor: true }, scan().room);
const at = (layout, i) => layout[i];
const box = { width: 5, height: 2.5, depth: 4 };
const memory = () => {
  const store = {};
  return { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
};
// A low cupboard with a cabinet on it, as a scan gives it: the edge of the upper one 3 cm into the lower one.
const stack = () => scan(object('storage', 1.5, 1.5, { width: 1.2, height: 0.9 }), object('storage', 1.5, 1.5, { width: 1, depth: 0.4, height: 0.7, bottom: 0.87 })).pieces;

describe('a piece on another piece', () => {
  it('the scan puts it exactly on top, without an edge through it', () => {
    const [low, high] = stack();
    expect(low.lift).toBe(0);
    expect(high.lift).toBe(0.9);
  });
  it('dragged off it stands on the floor, dragged back it stands on top again', () => {
    const [, high] = stack();
    const off = moveTo(stack(), high.uid, { x: high.x + 1.4, z: high.z }, dims);
    expect(at(off, 1)).toMatchObject({ lift: 0 });
    expect(at(off, 1).x).toBeCloseTo(high.x + 1.4, 1);
    const back = moveTo(off, high.uid, { x: high.x + 0.02, z: high.z }, dims);
    expect(at(back, 1)).toMatchObject({ lift: 0.9 });
    expect(at(back, 1).x).toBeCloseTo(high.x, 1);
  });
  it('one that hangs higher keeps its height when you slide it', () => {
    const pieces = scan(object('storage', 1.5, 0.2, { width: 1, depth: 0.35, height: 0.7, bottom: 1.4 })).pieces;
    expect(moveTo(pieces, pieces[0].uid, { x: pieces[0].x + 0.5, z: pieces[0].z }, dims)[0].lift).toBe(1.4);
  });
  it('the room knows which tops you can point at', () => {
    const [low, high] = stack();
    const tops = topsFor([low, high], high.uid, dims);
    expect(tops.map((t) => t.top)).toEqual([0.9]);
    expect(tops[0].holds({ x: low.x, z: low.z })).toBe(true);
    expect(tops[0].holds({ x: low.x + 1, z: low.z })).toBe(false);
  });
  it('a plant goes on a table, a sofa does not', () => {
    const table = scan(object('table', 1.5, 2, { width: 2, depth: 1, height: 0.75 })).pieces;
    const plant = addPiece(table, 'plant', dims);
    expect(moveTo(plant, plant[1].uid, { x: table[0].x, z: table[0].z }, dims)[1]).toMatchObject({ lift: 0.75 });
    const both = scan(object('table', 1.5, 2, { width: 2, depth: 1, height: 0.75 }), object('sofa', 1.5, 0.6, { width: 1.8, depth: 0.8 })).pieces;
    expect(moveTo(both, both[1].uid, { x: both[0].x, z: both[0].z }, dims)[1].lift).toBe(0);
  });
  it('what stands on a piece goes along when you slide, turn or remove it', () => {
    const pieces = stack();
    const slid = moveTo(pieces, pieces[0].uid, { x: pieces[0].x + 0.5, z: pieces[0].z }, dims);
    expect(at(slid, 1).x - at(pieces, 1).x).toBeCloseTo(at(slid, 0).x - at(pieces, 0).x, 3);
    expect(at(slid, 1).lift).toBe(0.9);
    expect(turn(pieces, pieces[0].uid, dims).map((p) => p.rot)).toEqual([90, 90]);
    expect(removePiece(pieces, pieces[0].uid, dims)).toMatchObject([{ uid: pieces[1].uid, lift: 0 }]);
  });
});

describe('a scan from before 26 Dec, with the edge 3 cm into the lower one', () => {
  const old = () => stack().map((p, i) => (i ? { ...p, lift: 0.87 } : p));
  it('slides on top and never sinks into the lower one', () => {
    const [, high] = old();
    const moved = moveTo(old(), high.uid, { x: high.x + 0.25, z: high.z }, dims);
    expect(at(moved, 1).lift).toBe(0.9);
    expect(at(moved, 1).x).not.toBe(high.x);
    expect(raise(old(), high.uid, -1, dims)[1].lift).toBeGreaterThanOrEqual(0.87);
  });
  it('with the buttons you can push it off and get it back on', () => {
    let layout = old();
    const uid = layout[1].uid;
    for (let i = 0; i < 14; i += 1) layout = nudge(layout, uid, 1, dims);
    expect(at(layout, 1).lift).toBe(0);
    for (let i = 0; i < 10; i += 1) layout = raise(layout, uid, 1, dims);
    for (let i = 0; i < 14; i += 1) layout = nudge(layout, uid, -1, dims);
    for (let i = 0; i < 6; i += 1) layout = raise(layout, uid, -1, dims);
    expect(at(layout, 1).lift).toBe(0.9);
  });
});

describe('higher and lower', () => {
  it('works for a cupboard too, and stops on top of what stands there', () => {
    const [low, high] = stack();
    const up = raise([low, { ...high, lift: 1.2 }], high.uid, 1, dims);
    expect(at(up, 1).lift).toBe(1.3);
    let down = [low, { ...high, lift: 1.05 }];
    down = raise(down, high.uid, -1, dims);
    expect(at(down, 1).lift).toBe(0.95);
    down = raise(down, high.uid, -1, dims);
    expect(at(down, 1).lift).toBe(0.9);
    expect(raise(down, high.uid, -1, dims)).toBe(down); // it stands on the other one
  });
  it('a cupboard against the wall can hang higher or lower', () => {
    const one = addPiece([], 'hangkast', box);
    expect(raise(one, one[0].uid, 1, box)[0].lift).toBeCloseTo(1.55);
    expect(raise(one, one[0].uid, -1, box)[0].lift).toBeCloseTo(1.35);
  });
  it('blocked by a piece above it, it goes over it', () => {
    const pieces = scan(object('storage', 1.5, 2, { height: 0.7 }), object('storage', 1.5, 2, { height: 0.5, bottom: 0.75 })).pieces.map((p, i) => ({ ...p, lift: [0, 0.75][i] }));
    expect(raise(pieces, pieces[0].uid, 1, dims)[0].lift).toBe(1.25);
  });
  it('a rug stays on the floor', () => {
    const rug = addPiece([], 'tapijt', box);
    expect(raise(rug, rug[0].uid, 1, box)).toBe(rug);
  });
});

describe('edges click together', () => {
  const pair = () => scan(object('storage', 1, 2, { width: 0.83, depth: 0.57, height: 0.9 }), object('storage', 3, 1.2, { width: 0.61, depth: 0.44, height: 0.9 })).pieces;
  it('side against side, and the backs in one line', () => {
    const [a, b] = pair();
    const x = a.x + 0.83 / 2 + 0.61 / 2;
    const z = a.z - 0.57 / 2 + 0.44 / 2;
    const [, moved] = moveTo([a, b], b.uid, { x: x + 0.04, z: z - 0.03 }, dims);
    expect(moved.x).toBeCloseTo(x, 3);
    expect(moved.z).toBeCloseTo(z, 3);
  });
  it('also when you push it a little into the other', () => {
    const [a, b] = pair();
    const x = a.x + 0.83 / 2 + 0.61 / 2;
    expect(moveTo([a, b], b.uid, { x: x - 0.05, z: a.z }, dims)[1].x).toBeCloseTo(x, 3);
  });
  it('pushed deep into another one, it glides along it, right against it', () => {
    const pieces = scan(object('sofa', 1.5, 2, { width: 2, depth: 0.9 }), object('sofa', 1.5, 0.8, { width: 1.6, depth: 0.8 })).pieces;
    const moved = moveTo(pieces, pieces[1].uid, { x: pieces[1].x + 0.4, z: pieces[1].z + 0.6 }, dims)[1];
    expect(moved.x).toBeCloseTo(pieces[1].x + 0.4, 1);
    expect(moved.z).toBeCloseTo(pieces[1].z + 0.35, 2); // changed 1 Jan: up to the edge, not only sideways
  });
  it('and against the wall', () => {
    const [, b] = pair();
    const [moved] = moveTo([b], b.uid, { x: 0.4, z: -2 + 0.22 + 0.04 }, dims);
    expect(moved.z).toBeCloseTo(-1.78, 3);
  });
  it('a button press that would go through the other piece stops against it', () => {
    const [a, b] = pair();
    const x = a.x + 0.83 / 2 + 0.61 / 2;
    expect(nudge([a, { ...b, x: x + 0.04, z: a.z }], b.uid, -1, dims)[1].x).toBeCloseTo(x, 3);
  });
  it('a cupboard on the wall lines up with the one below it', () => {
    let layout = addPiece([], 'onderkast', box);
    layout = moveOnWall(layout, layout[0].uid, { along: 0.35 }, box);
    layout = [...layout, { ...layout[0], uid: 'h', id: 'hangkast', along: 1.5 }];
    layout = measure(layout, layout[0].uid, { w: 0.67 }, box);
    const left = layout[0].along - 0.67 / 2;
    expect(moveOnWall(layout, 'h', { along: left + 0.3 + 0.03 }, box)[1].along).toBeCloseTo(left + 0.3, 3);
  });
  it('a gap that is a centimeter too narrow still takes the piece', () => {
    const [a] = pair();
    const right = { ...a, uid: 'r', x: a.x + 0.83 + 0.6 };
    const between = { ...a, uid: 'm', w: 0.615, x: a.x + 0.83 / 2 + 0.3, z: a.z };
    expect(canStand([a, right], between, dims)).toBe(true);
    expect(canStand([a, right], { ...between, w: 0.7 }, dims)).toBe(false);
  });
});

describe('any size', () => {
  it('width, depth and height to the centimeter, also for a piece you added', () => {
    const sofa = addPiece([], 'zetel', box);
    const [mine] = measure(sofa, sofa[0].uid, { w: 2.13, h: 0.78 }, box);
    expect(shapeOf(mine)).toMatchObject({ w: 2.13, d: 0.9, h: 0.78 });
    expect(shapeOf(measure([mine], mine.uid, { d: 1.02 }, box)[0])).toMatchObject({ w: 2.13, d: 1.02, h: 0.78 });
  });
  it('against a wall it grows into the room, and what stands on it goes up', () => {
    const pieces = scan(object('storage', 4, 0.3, { width: 1, height: 0.8 }), object('television', 4, 0.3, { width: 0.8, depth: 0.1, height: 0.5, bottom: 0.8 })).pieces;
    const deeper = measure(pieces, pieces[0].uid, { d: 0.8 }, dims);
    expect(at(deeper, 0).z - 0.4).toBeCloseTo(at(pieces, 0).z - 0.3, 3);
    expect(at(measure(pieces, pieces[0].uid, { h: 1 }, dims), 1).lift).toBe(1);
  });
  it('says no to a size that does not fit or is no size', () => {
    const sofa = addPiece([], 'zetel', box);
    for (const size of [{ w: 6 }, { h: 2.6 }, { w: 0 }, { d: NaN }]) expect(measure(sofa, sofa[0].uid, size, box)).toBe(sofa);
  });
  it('is kept, and another colour or a smaller room does not change it', () => {
    const storage = memory();
    const sofa = addPiece([], 'zetel', box);
    const mine = keepWishes(sofa, sofa, measure(sofa, sofa[0].uid, { w: 2.13 }, box));
    saveFurniture(storage, mine);
    expect(loadFurniture(storage)).toEqual(mine);
    expect(shapeOf(fitLayout(mine, { ...box, width: 4 })[0]).w).toBe(2.13);
  });
});

describe('any colour', () => {
  it('a colour of the list or your own', () => {
    const sofa = addPiece([], 'zetel', box);
    expect(colourOf(sofa[0])).toBe('#7d8590');
    const mine = recolor(sofa, sofa[0].uid, '#a1b2c3');
    expect(colourOf(mine[0])).toBe('#a1b2c3');
    expect(recolor(sofa, sofa[0].uid, 'url(x)')).toBe(sofa);
    const storage = memory();
    saveFurniture(storage, mine);
    expect(loadFurniture(storage)).toEqual(mine);
    saveFurniture(storage, [{ ...mine[0], color: 'red;' }]);
    expect(loadFurniture(storage)).toEqual([]);
  });
  it('a black cupboard in the scan is black in the 3D room, and you can always go back to that colour', () => {
    const [cupboard] = scan(object('storage', 2, 1.5, { height: 2, color: '#1f2023' })).pieces;
    expect(colourOf(cupboard)).toBe('#1f2023');
    const [other] = recolor([cupboard], cupboard.uid, 'wit');
    expect(other.seen).toBe('#1f2023');
    expect(colourOf(scan(object('storage', 2, 1.5, { height: 2, color: 'zwart' })).pieces[0])).toBe('#f3f1ec');
    const storage = memory();
    saveFurniture(storage, [other]);
    expect(loadFurniture(storage)).toEqual([other]);
  });
});

// Review 26 Dec: whatever stands on a piece goes along or comes down, it never stays in the air.
describe('nothing stays in the air', () => {
  const cabinetWithPlant = (room = box) => {
    const [cabinet] = addPiece([], 'onderkast', room);
    return [cabinet, { uid: 'plant-9', id: 'plant', size: 0, color: 'wit', x: cabinet.x, z: cabinet.z, rot: 0, lift: 0.88 }];
  };
  const onIt = ([carrier, rider]) => {
    expect(Math.hypot(rider.x - carrier.x, rider.z - carrier.z)).toBeLessThan(0.3);
    expect(rider.lift).toBeCloseTo(shapeOf(carrier).lift + shapeOf(carrier).h, 3);
  };
  it('to another wall it goes along', () => {
    const layout = cabinetWithPlant();
    onIt(moveToWall(layout, layout[0].uid, 'front', box));
    onIt(nextWall(layout, layout[0].uid, box));
  });
  it('another size that moves the cabinet takes it along', () => {
    let layout = cabinetWithPlant();
    layout = [...layout, { ...layout[0], uid: 'h-1', id: 'hogekast', along: layout[0].along + 0.7 }];
    const bigger = resize(layout, layout[0].uid, 2, box);
    expect(bigger).not.toBe(layout);
    onIt(bigger);
  });
  it('in a larger or smaller room it stays on the cabinet, and comes back', () => {
    const layout = cabinetWithPlant();
    onIt(fitLayout(layout, { ...box, depth: 5 }));
    onIt(fitLayout(layout, { ...box, depth: 3, width: 4 }));
    expect(fitLayout(layout, box)).toEqual(layout);
  });
  it('a smaller table keeps the plant on it', () => {
    const table = scan(object('table', 1.5, 2, { width: 1.6, depth: 0.9, height: 0.75 })).pieces;
    const layout = [...table, { uid: 'plant-9', id: 'plant', size: 0, color: 'wit', x: table[0].x + 0.65, z: table[0].z, rot: 0, lift: 0.75 }];
    const [small, plant] = measure(layout, table[0].uid, { w: 0.8 }, dims);
    expect(shapeOf(small).w).toBe(0.8);
    expect(Math.abs(plant.x - small.x)).toBeLessThanOrEqual(0.4);
    expect(plant.lift).toBe(0.75);
  });
  it('the buttons never push it into the air above a sofa', () => {
    const pieces = scan(object('storage', 1.2, 1.5, { width: 1, height: 1 }), object('storage', 1.2, 1.5, { width: 0.5, depth: 0.4, height: 0.5, bottom: 1 }), object('sofa', 2.72, 1.5, { width: 2, depth: 0.9, height: 0.8 })).pieces;
    let layout = pieces;
    for (let i = 0; i < 12; i += 1) layout = nudge(layout, pieces[1].uid, 1, dims);
    expect(layout[1].x - 0.25).toBeLessThan(layout[0].x + 0.5); // still on the edge of the cupboard
  });
});

describe('every piece has a colour', () => {
  it('also the tv, the washbasin, the toilet, the bath and the hearth', () => {
    for (const kind of ['television', 'sink', 'toilet', 'bathtub', 'fireplace', 'stairs']) {
      expect(colourOf(scan(object(kind, 2, 1.5, { color: '#1f2023' })).pieces[0]), kind).toBe('#1f2023');
    }
  });
});
