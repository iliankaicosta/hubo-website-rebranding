// Feedback Ilian, 23 Dec: furniture that the scan recognises stands in the 3D room, in its real size and place.
import { describe, it, expect } from 'vitest';
import { roomFromScan } from '../src/js/room-scanned.js';
import { wallsOf, insideOutline } from '../src/js/room-shape.js';
import { roomDimensions } from '../src/js/room-scene.js';
import { CATALOG, pieceOf, shapeOf, footprint, canStand, addPiece, moveTo, nudge, turn, nextWall, resize, fitLayout, keepWishes } from '../src/js/room-furniture.js';
import { loadFurniture, saveFurniture, keepScanned } from '../src/js/furniture-store.js';
import { L_SCAN } from './l-scan.js';

const object = (kind, x, y, rest = {}) => ({ kind, form: '', x, y, turn: 0, width: 0.6, depth: 0.6, height: 0.8, bottom: 0, ...rest });
const scan = (...objects) => roomFromScan({ ...L_SCAN, objects }, 's1');
const dimsOf = (room) => roomDimensions({ width: 500, second: 400, isFloor: true }, room);
const memory = () => {
  const store = {};
  return { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => delete store[k] };
};

describe('what the scan recognises', () => {
  it.each([
    ['sofa', {}, 'zetel'], ['sofa', { form: 'lShaped' }, 'hoekzetel'], ['sofa', { form: 'singleSeat' }, 'fauteuil'],
    ['table', {}, 'eettafel'], ['table', { form: 'coffee' }, 'salontafel'], ['table', { height: 0.4 }, 'salontafel'], ['table', { form: 'circularElliptic' }, 'rondetafel'],
    ['chair', {}, 'stoel'], ['chair', { form: 'stool' }, 'kruk'], ['chair', { form: 'swivel' }, 'bureaustoel'],
    ['storage', { height: 0.9 }, 'onderkast'], ['storage', { height: 2 }, 'hogekast'], ['storage', { height: 0.7, bottom: 1.4 }, 'hangkast'], ['storage', { form: 'shelf', height: 1.8 }, 'boekenkast'],
    ['bed', {}, 'bed'], ['refrigerator', {}, 'koelkast'], ['stove', {}, 'fornuis'], ['oven', {}, 'oven'], ['dishwasher', {}, 'vaatwasser'], ['washerDryer', {}, 'wasmachine'],
    ['sink', {}, 'lavabo'], ['toilet', {}, 'toilet'], ['bathtub', {}, 'bad'], ['television', {}, 'tv'], ['fireplace', {}, 'haard'], ['stairs', {}, 'trap'], ['mattress', {}, 'matras'],
    ['somethingNew', {}, 'blok'],
  ])('%s %o becomes %s', (kind, rest, id) => {
    const [piece] = scan(object(kind, 1.5, 2, rest)).pieces;
    expect(piece.id).toBe(id);
    expect(pieceOf(id)).toBeTruthy();
  });
  it('a mattress on slats lies there without a bed around it, a steep stair keeps its size', () => {
    const [mattress, stair] = scan(object('mattress', 2, 1, { width: 1.5, depth: 2, height: 0.3, turn: -90 }), object('stairs', 2, 2, { form: 'steep', width: 0.55, depth: 1.3, height: 2.4, turn: 90 })).pieces;
    expect(mattress).toMatchObject({ w: 1.5, d: 2, h: 0.3, lift: 0 });
    expect(shapeOf(mattress).name).toBe('Matras');
    expect(stair).toMatchObject({ rot: 90, w: 0.55, d: 1.3, h: 2.4 });
  });
  it('keeps the measured size and place, counted from the middle of the room', () => {
    const [bed] = scan(object('bed', 2, 1.5, { width: 1.63, depth: 2.04, height: 0.55 })).pieces;
    expect(bed).toMatchObject({ x: -0.5, z: -0.5, w: 1.63, d: 2.04, h: 0.55, rot: 0, scan: 's1' });
    expect(shapeOf(bed)).toMatchObject({ name: 'Bed', w: 1.63, d: 2.04, h: 0.55 });
  });
  it('a piece that is almost straight stands straight; a really slanted one stays slanted', () => {
    expect(scan(object('bed', 2, 1.5, { turn: 94 })).pieces[0].rot).toBe(90);
    expect(scan(object('bed', 2, 1.5, { turn: -3 })).pieces[0].rot).toBe(0);
    expect(scan(object('chair', 2, 1.5, { turn: 38 })).pieces[0].rot).toBe(38);
  });
  it('a piece that sticks a little through a wall is moved up to the wall', () => {
    const { room, pieces } = scan(object('storage', 2, 0.2, { width: 1, depth: 0.6, height: 2 }));
    expect(insideOutline(footprint(pieces[0], dimsOf(room)), dimsOf(room))).toBe(true);
    expect(pieces[0].z).toBeCloseTo(-1.7, 3);
  });
  it('a cupboard with its front against the wall is turned around', () => {
    const { pieces } = scan(object('storage', 2, 0.3, { width: 1, depth: 0.6, height: 2, turn: 180 }));
    expect(pieces[0].rot).toBe(0);
  });
  it('every piece gets its own uid; broken objects are left out', () => {
    const { pieces } = scan(object('chair', 1, 1), object('chair', 2, 1), { kind: 'bed' }, null, object('table', 1, 2, { width: 0 }));
    expect(pieces).toHaveLength(2);
    expect(new Set(pieces.map((p) => p.uid)).size).toBe(2);
  });
});

describe('in the 3D room', () => {
  const { room, pieces } = scan(
    object('table', 1.5, 2, { width: 1.6, depth: 0.9, height: 0.75 }),
    object('chair', 1.5, 1.5, { width: 0.45, depth: 0.5, height: 0.9 }), // pushed under the table
    object('bed', 4, 1.2, { width: 1.6, depth: 2, height: 0.5 })
  );
  const dims = dimsOf(room);
  it('all pieces stand where they really stand, also a chair under the table', () => {
    expect(fitLayout(pieces, dims)).toEqual(pieces);
  });
  it('they belong to this scan: another room does not show them, and they are not lost', () => {
    expect(fitLayout(pieces, { width: 5, height: 2.5, depth: 4 })).toEqual([]);
    expect(fitLayout(pieces, { ...dims, scan: 's2' })).toEqual([]);
    expect(keepWishes(pieces, [], [])).toEqual(pieces);
  });
  it('a chair can be pulled from under the table', () => {
    const chair = pieces[1].uid;
    const moved = nudge(pieces, chair, 1, dims);
    expect(moved).not.toBe(pieces);
    expect(moveTo(pieces, chair, { x: -1, z: -1.4 }, dims).find((p) => p.uid === chair)).toMatchObject({ x: -1, z: -1.4 });
  });
  it('but nothing goes into the corner that is not there', () => {
    const bed = moveTo(pieces, pieces[2].uid, { x: 1.7, z: 1 }, dims)[2];
    expect(bed).not.toMatchObject({ x: 1.7, z: 1 });
    expect(insideOutline(footprint(bed, dims), dims)).toBe(true);
  });
  it('turning keeps a slanted piece in quarter steps', () => {
    const { pieces: [slanted] } = scan(object('chair', 1.5, 2, { turn: 30 }));
    expect(turn([slanted], slanted.uid, dims)[0].rot).toBe(120);
  });
  it('another size replaces the measured size', () => {
    const zetel = scan(object('sofa', 1.5, 2, { width: 1.93, depth: 0.9 })).pieces;
    const [bigger] = resize(zetel, zetel[0].uid, 1, dims);
    expect(bigger.w).toBeUndefined();
    expect(shapeOf(bigger).w).toBe(2);
  });
});

describe('own pieces in a scanned room', () => {
  const { room } = scan();
  const dims = dimsOf(room);
  it('every catalogue piece finds a place inside the L', () => {
    for (const { id } of CATALOG) {
      const layout = addPiece([], id, dims);
      expect(layout, id).toBeTruthy();
      expect(insideOutline(footprint(layout[0], dims), dims), id).toBe(true);
      expect(canStand([], layout[0], dims), id).toBe(true);
    }
  });
  it('a cabinet goes along all six walls and never in front of the door', () => {
    let layout = addPiece([], 'hogekast', dims);
    const seen = new Set();
    for (let i = 0; i < 6; i += 1) {
      seen.add(layout[0].wall);
      layout = nextWall(layout, layout[0].uid, dims);
    }
    expect(seen.size).toBe(6);
    const doorWall = wallsOf(dims)[5];
    expect(canStand([], { uid: 'a', id: 'hogekast', size: 1, wall: 'w5', along: doorWall.length / 2 - 3, x: 0, z: 0 }, dims)).toBe(false);
  });
  it('a cabinet from before the scan moves to a wall on the same side', () => {
    const before = addPiece([], 'onderkast', { width: 5, height: 2.6, depth: 4 });
    const [shown] = fitLayout(before, dims);
    expect(shown.wall).toBe('w0');
  });
});

describe('what is kept', () => {
  it('a new scan clears the furniture of scans that no saved work uses, not your own pieces', () => {
    const storage = memory();
    const own = addPiece([], 'plant', { width: 5, height: 2.6, depth: 4 });
    saveFurniture(storage, own);
    const first = scan(object('bed', 2, 1.5)).pieces;
    keepScanned(storage, first, []);
    expect(loadFurniture(storage)).toEqual([...own, ...first]);
    const second = roomFromScan({ ...L_SCAN, objects: [object('toilet', 1, 1)] }, 's2').pieces;
    keepScanned(storage, second, ['s1']);
    expect(loadFurniture(storage)).toEqual([...own, ...first, ...second]);
    keepScanned(storage, second, [undefined]);
    expect(loadFurniture(storage)).toEqual([...own, ...second]);
  });
  it('a broken measured piece is left out', () => {
    const storage = memory();
    const [bed] = scan(object('bed', 2, 1.5)).pieces;
    saveFurniture(storage, [bed, { ...bed, uid: 'b', w: 'x' }, { ...bed, uid: 'c', d: -1 }, { ...bed, uid: 'd', rot: null }]);
    expect(loadFurniture(storage)).toEqual([bed]);
  });
  it('a piece on a scanned wall is kept', () => {
    const storage = memory();
    const own = addPiece([], 'onderkast', dimsOf(scan().room));
    saveFurniture(storage, own);
    expect(loadFurniture(storage)).toEqual(own);
  });
});

describe('review 23 Dec', () => {
  const plain = { width: 5, height: 2.6, depth: 4 };
  it('a cabinet you moved or added in a scanned room also has a wall in a normal room', () => {
    const dims = dimsOf(scan().room);
    const wished = addPiece([], 'onderkast', plain);
    const shown = fitLayout(wished, dims);
    const after = keepWishes(wished, shown, nudge(shown, shown[0].uid, 1, dims));
    expect(after[0].wall).toBe('w0');
    expect(fitLayout(after, plain)[0]).toMatchObject({ wall: 'back', along: after[0].along });
    const onSide = [{ ...after[0], wall: 'w5', along: 1, x: -2.2, z: -1 }];
    expect(fitLayout(onSide, plain)[0]).toMatchObject({ wall: 'left', along: -1 });
  });
  it('a scanned cupboard against the wall slides along it, also when the sizes were rounded to whole cm', () => {
    const { room, pieces } = roomFromScan({ width: 4.004, length: 3.004, wall: 4.004, height: 2.5, corners: [[0, 0], [4.004, 0], [4.004, 3.004], [0, 3.004]], objects: [object('storage', 2, 0.3, { height: 2 })] }, 's1');
    const dims = roomDimensions({ width: 400, second: 300, isFloor: true }, room);
    expect(nudge(pieces, pieces[0].uid, 1, dims)).not.toBe(pieces);
    expect(nudge(pieces, pieces[0].uid, -1, dims)).not.toBe(pieces);
  });
  it('your own sofa makes way for the sofa of the scan', () => {
    const { room, pieces } = scan(object('sofa', 1.5, 2, { width: 2, depth: 0.9 }));
    const dims = dimsOf(room);
    const own = { uid: 'zetel-1', id: 'zetel', size: 1, rot: 180, x: pieces[0].x, z: pieces[0].z };
    const shown = fitLayout([own, ...pieces], dims);
    expect(shown).toHaveLength(2);
    expect(shown[1]).toEqual(pieces[0]);
    expect(canStand([shown[1]], shown[0], dims)).toBe(true);
  });
});
