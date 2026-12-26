// Plan 3D room, step 3: furniture in the room. Cabinets and a washbasin stand or hang against a wall,
// snap to a 5 cm grid, never overlap each other, the door or the window, and add up to a price.
import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';

const root = process.cwd();
const load = () => import(/* @vite-ignore */ resolve(root, 'src/js/room-furniture.js'));
const ROOM = { width: 4, height: 2.6, depth: 3.4 };
const near = (a, b) => Math.abs(a - b) < 1e-9;

describe('the catalogue', () => {
  // Feedback 20 dec: HUBO does not sell furniture. The pieces only help to picture the room, so no prices.
  it('has standard pieces in groups, with a name and a size in meters, and no prices', async () => {
    const { CATALOG, shapeOf } = await load();
    expect(CATALOG.length).toBeGreaterThanOrEqual(10);
    for (const p of CATALOG) {
      expect(p.name).toBeTruthy();
      expect(['Kasten', 'Wonen', 'Slapen', 'Keuken', 'Badkamer', 'Decoratie']).toContain(p.group);
      expect(['wall', 'freewall', 'floor']).toContain(p.mount);
      const shape = shapeOf({ id: p.id });
      expect(shape.w).toBeGreaterThan(0);
      expect(shape.d).toBeGreaterThan(0);
      expect(shape.h).toBeGreaterThan(0);
      expect(p.price).toBeUndefined();
    }
  });
  it.each(['tapijt', 'tv', 'kader', 'plant', 'tafel', 'zetel', 'onderkast', 'wastafelkast'])('has a %s', async (id) => {
    const { CATALOG } = await load();
    expect(CATALOG.some((p) => p.id === id)).toBe(true);
  });
  it('the wall cabinet and the washbasin hang above the floor', async () => {
    const { CATALOG } = await load();
    const byId = Object.fromEntries(CATALOG.map((p) => [p.id, p]));
    expect(byId.hangkast.lift).toBeGreaterThan(1);
    expect(byId.wastafelkast.lift).toBeGreaterThan(0);
    expect(byId.onderkast.lift).toBe(0);
  });
  it('frames and the tv hang freely on a wall; a rug, a plant and a table stand freely on the floor', async () => {
    const { pieceOf } = await load();
    expect(pieceOf('kader').mount).toBe('freewall');
    expect(pieceOf('tv').mount).toBe('freewall');
    for (const id of ['tapijt', 'plant', 'tafel', 'zetel']) expect(pieceOf(id).mount).toBe('floor');
  });
});

describe('adding a piece', () => {
  it('puts the first base cabinet in the left corner against the back wall', async () => {
    const { addPiece } = await load();
    const [item] = addPiece([], 'onderkast', ROOM);
    expect(item).toMatchObject({ id: 'onderkast', wall: 'back' });
    expect(near(item.x, -ROOM.width / 2 + 0.3)).toBe(true);
    expect(near(item.z, -ROOM.depth / 2 + 0.3)).toBe(true);
  });
  it('puts a second one right next to it, without overlap', async () => {
    const { addPiece } = await load();
    const layout = addPiece(addPiece([], 'onderkast', ROOM), 'onderkast', ROOM);
    expect(layout).toHaveLength(2);
    expect(near(layout[1].x - layout[0].x, 0.6)).toBe(true);
    expect(layout[0].uid).not.toBe(layout[1].uid);
  });
  it('a wall cabinet may hang above a base cabinet', async () => {
    const { addPiece } = await load();
    const layout = addPiece(addPiece([], 'onderkast', ROOM), 'hangkast', ROOM);
    expect(near(layout[1].x, layout[0].x)).toBe(true);
    expect(layout[1].wall).toBe('back');
  });
  it('returns null when the piece fits nowhere (a tall cabinet in a low room)', async () => {
    const { addPiece } = await load();
    expect(addPiece([], 'hogekast', { width: 4, height: 1.8, depth: 3.4 })).toBeNull();
  });
  it('fills the back wall first, then the other walls (the corner by the door stays free for the door)', async () => {
    const { addPiece } = await load();
    let layout = [];
    for (let i = 0; i < 6; i += 1) layout = addPiece(layout, 'onderkast', ROOM);
    // 4 m of back wall, but the right corner is where the door swings open: room for 5.
    expect(layout.slice(0, 5).every((item) => item.wall === 'back')).toBe(true);
    expect(layout[5].wall).not.toBe('back');
  });
});

describe('the door and the window stay free', () => {
  it('nothing stands in front of the door in the right wall', async () => {
    const { canStand, openings } = await load();
    const { door } = openings(ROOM);
    expect(door.wall).toBe('right');
    expect(canStand([], { uid: 'a', id: 'onderkast', wall: 'right', along: door.center }, ROOM)).toBe(false);
  });
  it('a low cabinet fits under the window, a tall one does not', async () => {
    const { canStand, openings } = await load();
    const { window } = openings(ROOM);
    expect(window.wall).toBe('left');
    expect(canStand([], { uid: 'a', id: 'onderkast', wall: 'left', along: window.center }, ROOM)).toBe(true);
    expect(canStand([], { uid: 'a', id: 'hogekast', wall: 'left', along: window.center }, ROOM)).toBe(false);
  });
  it('a piece may not stick out past the corner', async () => {
    const { canStand } = await load();
    expect(canStand([], { uid: 'a', id: 'onderkast', wall: 'back', along: ROOM.width / 2 - 0.1 }, ROOM)).toBe(false);
  });
});

describe('moving, changing wall and removing', () => {
  it('dragging to a point near the left wall puts the piece against the left wall', async () => {
    const { addPiece, moveTo } = await load();
    const layout = addPiece([], 'onderkast', ROOM);
    const [moved] = moveTo(layout, layout[0].uid, { x: -ROOM.width / 2 + 0.2, z: 1.0 }, ROOM);
    expect(moved.wall).toBe('left');
    expect(near(moved.x, -ROOM.width / 2 + 0.3)).toBe(true);
    expect(near(moved.z, 1.0)).toBe(true);
  });
  it('snaps to a 5 cm grid along the wall', async () => {
    const { addPiece, moveTo } = await load();
    const layout = addPiece([], 'onderkast', ROOM);
    const [moved] = moveTo(layout, layout[0].uid, { x: 0.013, z: -1.5 }, ROOM);
    expect(near(moved.along, 0)).toBe(true);
  });
  it('a move onto another piece is refused: the layout stays the same', async () => {
    const { addPiece, moveTo } = await load();
    const layout = addPiece(addPiece([], 'onderkast', ROOM), 'onderkast', ROOM);
    const after = moveTo(layout, layout[1].uid, { x: layout[0].x, z: -1.5 }, ROOM);
    expect(after).toBe(layout);
  });
  it('nudging left and right moves along the wall, as seen from inside the room', async () => {
    const { addPiece, nudge } = await load();
    const layout = addPiece([], 'onderkast', ROOM);
    const right = nudge(layout, layout[0].uid, 1, ROOM);
    expect(near(right[0].x - layout[0].x, 0.1)).toBe(true);
    // Already in the left corner: further left is refused.
    expect(nudge(layout, layout[0].uid, -1, ROOM)).toBe(layout);
  });
  it('"other wall" moves the piece to the next wall with room for it', async () => {
    const { addPiece, nextWall } = await load();
    const layout = addPiece([], 'onderkast', ROOM);
    const [moved] = nextWall(layout, layout[0].uid, ROOM);
    expect(moved.wall).not.toBe('back');
  });
  it('removing takes the piece out', async () => {
    const { addPiece, removePiece } = await load();
    const layout = addPiece(addPiece([], 'onderkast', ROOM), 'hangkast', ROOM);
    expect(removePiece(layout, layout[0].uid).map((item) => item.id)).toEqual(['hangkast']);
  });
});

describe('nothing changes when nothing moves (no redraw while dragging on the same spot)', () => {
  it('a drag that stays on the same grid spot returns the same layout', async () => {
    const { addPiece, moveTo } = await load();
    const layout = addPiece([], 'onderkast', ROOM);
    const { x, z } = layout[0];
    expect(moveTo(layout, layout[0].uid, { x: x + 0.01, z }, ROOM)).toBe(layout);
  });
  it('pieces land on the 5 cm grid, also next to a corner on a wall that is not a multiple of 5 cm', async () => {
    const { addPiece, GRID } = await load();
    const odd = { width: 4.23, height: 2.6, depth: 3.4 };
    let layout = [];
    for (let i = 0; i < 3; i += 1) layout = addPiece(layout, 'onderkast', odd);
    for (const item of layout.slice(1)) {
      const steps = item.along / GRID;
      expect(Math.abs(steps - Math.round(steps))).toBeLessThan(1e-9);
    }
  });
});

describe('Dutch messages', () => {
  it.each([
    ['tapijt', 'Er is geen plaats meer voor het tapijt.'],
    ['tvmeubel', 'Er is geen plaats meer voor het tv-meubel.'],
    ['hogekast', 'Er is geen plaats meer voor de hoge kast.'],
  ])('no room for %s: "%s"', async (id, text) => {
    const { noRoomMessage } = await load();
    expect(noRoomMessage(id)).toBe(text);
  });
});

describe('frames and the tv: anywhere on a wall', () => {
  it('a frame starts in the middle of the back wall, at eye height', async () => {
    const { addPiece } = await load();
    const [frame] = addPiece([], 'kader', ROOM);
    expect(frame.wall).toBe('back');
    expect(near(frame.along, 0)).toBe(true);
    expect(frame.lift).toBeGreaterThan(1);
  });
  it('moves left, right, up and down on its wall', async () => {
    const { addPiece, moveOnWall, raise } = await load();
    const layout = addPiece([], 'kader', ROOM);
    const [moved] = moveOnWall(layout, layout[0].uid, { along: 1.0, lift: 0.8 }, ROOM);
    expect(near(moved.along, 1.0)).toBe(true);
    expect(near(moved.lift, 0.8)).toBe(true);
    const [higher] = raise(layout, layout[0].uid, 1, ROOM);
    expect(near(higher.lift - layout[0].lift, 0.1)).toBe(true);
  });
  it('stays under the ceiling and above the floor', async () => {
    const { addPiece, moveOnWall } = await load();
    const layout = addPiece([], 'kader', ROOM);
    const [top] = moveOnWall(layout, layout[0].uid, { along: 0, lift: 5 }, ROOM);
    expect(top.lift + 0.4).toBeLessThanOrEqual(ROOM.height + 1e-9);
    const [bottom] = moveOnWall(layout, layout[0].uid, { along: 0, lift: -3 }, ROOM);
    expect(bottom.lift).toBeGreaterThanOrEqual(0);
  });
  it('may not cover the window', async () => {
    const { canStand, openings } = await load();
    const { window } = openings(ROOM);
    expect(canStand([], { uid: 'a', id: 'kader', wall: 'left', along: window.center, lift: window.bottom + 0.2 }, ROOM)).toBe(false);
  });
  it('a tv can hang above a tv cabinet', async () => {
    const { addPiece, moveOnWall } = await load();
    let layout = addPiece([], 'tvmeubel', ROOM);
    layout = addPiece(layout, 'tv', ROOM);
    const cabinet = layout[0];
    const after = moveOnWall(layout, layout[1].uid, { along: cabinet.along, lift: 0.9 }, ROOM);
    expect(after).not.toBe(layout);
  });
});

describe('a rug, a plant, a table and a sofa: free on the floor', () => {
  it('a rug starts in the middle of the room', async () => {
    const { addPiece } = await load();
    const [rug] = addPiece([], 'tapijt', ROOM);
    expect(near(rug.x, 0)).toBe(true);
    expect(near(rug.z, 0)).toBe(true);
  });
  it('a sofa starts facing the back wall, where a tv usually is', async () => {
    const { addPiece } = await load();
    expect(addPiece([], 'zetel', ROOM)[0].rot).toBe(180);
  });
  it('a plant starts in a corner', async () => {
    const { addPiece } = await load();
    const [plant] = addPiece([], 'plant', ROOM);
    expect(Math.abs(plant.x)).toBeGreaterThan(ROOM.width / 2 - 0.5);
    expect(Math.abs(plant.z)).toBeGreaterThan(ROOM.depth / 2 - 0.5);
  });
  it('a table may stand on a rug, but not on another table', async () => {
    const { addPiece, canStand } = await load();
    const layout = addPiece(addPiece([], 'tapijt', ROOM), 'tafel', ROOM);
    expect(near(layout[1].x, 0) && near(layout[1].z, 0)).toBe(true);
    expect(canStand(layout, { uid: 'x', id: 'tafel', x: layout[1].x, z: layout[1].z, rot: 0 }, ROOM)).toBe(false);
  });
  it('moves anywhere on the floor on the 5 cm grid, inside the walls', async () => {
    const { addPiece, moveTo } = await load();
    const layout = addPiece([], 'plant', ROOM);
    const [moved] = moveTo(layout, layout[0].uid, { x: 0.52, z: -0.33 }, ROOM);
    expect(near(moved.x, 0.5) && near(moved.z, -0.35)).toBe(true);
    const [edge] = moveTo(layout, layout[0].uid, { x: 10, z: 0 }, ROOM);
    expect(edge.x).toBeLessThanOrEqual(ROOM.width / 2 - 0.45 / 2 + 1e-9);
  });
  it('nudges left, right, back and front, and turns a quarter', async () => {
    const { addPiece, nudge, shift, turn } = await load();
    const layout = addPiece([], 'tafel', ROOM);
    expect(near(nudge(layout, layout[0].uid, 1, ROOM)[0].x - layout[0].x, 0.1)).toBe(true);
    expect(near(shift(layout, layout[0].uid, -1, ROOM)[0].z - layout[0].z, -0.1)).toBe(true);
    expect(turn(layout, layout[0].uid, ROOM)[0].rot).toBe(90);
  });
  it('nothing stands in the door swing, except a rug', async () => {
    const { canStand, openings } = await load();
    const { door } = openings(ROOM);
    const x = ROOM.width / 2 - 0.3;
    expect(canStand([], { uid: 'a', id: 'plant', x, z: door.center, rot: 0 }, ROOM)).toBe(false);
    expect(canStand([], { uid: 'a', id: 'tapijt', x: ROOM.width / 2 - 1.2, z: door.center, rot: 0 }, ROOM)).toBe(true);
  });
});

describe('after the room gets smaller', () => {
  it('keeps only the pieces that still fit', async () => {
    const { addPiece, fitLayout } = await load();
    let layout = [];
    for (let i = 0; i < 6; i += 1) layout = addPiece(layout, 'onderkast', ROOM);
    const smaller = { width: 2, height: 2.6, depth: 3.4 };
    const kept = fitLayout(layout, smaller);
    expect(kept.length).toBeLessThan(layout.length);
    expect(kept.length).toBeGreaterThan(0);
  });
});

// Feedback 20 dec (2): choose the wall, the size and the colour of a piece (in the option fan).
describe('sizes and colours', () => {
  it('every piece has at least two sizes; the starting size has the listed measures', async () => {
    const { CATALOG, shapeOf } = await load();
    for (const piece of CATALOG) {
      expect(piece.sizes.length).toBeGreaterThanOrEqual(2);
      const shape = shapeOf({ id: piece.id });
      expect(shape.w).toBe(piece.sizes[piece.defaultSize].w);
    }
  });
  it('a new piece gets its starting size and its first colour', async () => {
    const { addPiece, pieceOf } = await load();
    const [cabinet] = addPiece([], 'onderkast', ROOM);
    expect(cabinet.size).toBe(pieceOf('onderkast').defaultSize);
    expect(cabinet.color).toBe(pieceOf('onderkast').colors[0].id);
  });
  it('the tv comes in 43, 55 and 65 inch, and is black until you choose another colour', async () => {
    const { pieceOf } = await load();
    expect(pieceOf('tv').sizes.map((s) => s.label)).toEqual(['43"', '55"', '65"']);
    expect(pieceOf('tv').colors[0].id).toBe('zwart');
  });
  it('a bigger tv is wider; when it does not fit there, it moves along the same wall', async () => {
    const { addPiece, resize, shapeOf } = await load();
    const layout = addPiece([], 'tv', ROOM);
    const [big] = resize(layout, layout[0].uid, 2, ROOM);
    expect(big.size).toBe(2);
    expect(shapeOf(big).w).toBeGreaterThan(shapeOf(layout[0]).w);
    expect(big.wall).toBe(layout[0].wall);
  });
  it('a table for 6 is longer than a table for 4', async () => {
    const { pieceOf } = await load();
    const labels = pieceOf('tafel').sizes.map((s) => s.label);
    expect(labels).toContain('6 stoelen');
    const four = pieceOf('tafel').sizes.find((s) => s.label === '4 stoelen');
    const six = pieceOf('tafel').sizes.find((s) => s.label === '6 stoelen');
    expect(six.w).toBeGreaterThan(four.w);
  });
  it('a size that fits nowhere leaves the layout as it was', async () => {
    const { addPiece, resize } = await load();
    const tiny = { width: 1.2, height: 2.6, depth: 1.2 };
    const layout = addPiece([], 'tapijt', tiny) ?? [];
    if (!layout.length) return;
    expect(resize(layout, layout[0].uid, 2, tiny)).toBe(layout);
  });
  it('changes the colour; an unknown colour changes nothing', async () => {
    const { addPiece, recolor, pieceOf } = await load();
    const layout = addPiece([], 'zetel', ROOM);
    const other = pieceOf('zetel').colors[1].id;
    expect(recolor(layout, layout[0].uid, other)[0].color).toBe(other);
    expect(recolor(layout, layout[0].uid, 'paars-met-stippen')).toBe(layout);
  });
});

describe('choosing the wall', () => {
  const LIVING = { width: 4, height: 3, depth: 3 };
  it('puts the tv on the wall with the door, next to the door', async () => {
    const { addPiece, moveToWall, openings, shapeOf } = await load();
    const layout = addPiece([], 'tv', LIVING);
    const [tv] = moveToWall(layout, layout[0].uid, 'right', LIVING);
    expect(tv.wall).toBe('right');
    const { door } = openings(LIVING);
    const half = shapeOf(tv).w / 2;
    const clear = tv.along - half >= door.center + door.width / 2 || tv.along + half <= door.center - door.width / 2;
    expect(clear).toBe(true);
  });
  it('a cabinet can be sent to any wall with room', async () => {
    const { addPiece, moveToWall } = await load();
    const layout = addPiece([], 'onderkast', ROOM);
    expect(moveToWall(layout, layout[0].uid, 'front', ROOM)[0].wall).toBe('front');
  });
  it('the wall it is already on, or a floor piece, changes nothing', async () => {
    const { addPiece, moveToWall } = await load();
    const cabinet = addPiece([], 'onderkast', ROOM);
    expect(moveToWall(cabinet, cabinet[0].uid, 'back', ROOM)).toBe(cabinet);
    const rug = addPiece([], 'tapijt', ROOM);
    expect(moveToWall(rug, rug[0].uid, 'left', ROOM)).toBe(rug);
  });
});
