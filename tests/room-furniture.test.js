// Plan 3D room, step 3: furniture in the room. Cabinets and a washbasin stand or hang against a wall,
// snap to a 5 cm grid, never overlap each other, the door or the window, and add up to a price.
import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';

const root = process.cwd();
const load = () => import(/* @vite-ignore */ resolve(root, 'src/js/room-furniture.js'));
const ROOM = { width: 4, height: 2.6, depth: 3.4 };
const near = (a, b) => Math.abs(a - b) < 1e-9;

describe('the catalogue', () => {
  it('has four pieces with a name, size in meters and a price', async () => {
    const { CATALOG } = await load();
    expect(CATALOG.map((p) => p.id)).toEqual(['onderkast', 'hangkast', 'wastafelkast', 'hogekast']);
    for (const p of CATALOG) {
      expect(p.name).toBeTruthy();
      expect(p.w).toBeGreaterThan(0);
      expect(p.d).toBeGreaterThan(0);
      expect(p.h).toBeGreaterThan(0);
      expect(p.price).toBeGreaterThan(0);
    }
  });
  it('the wall cabinet and the washbasin hang above the floor', async () => {
    const { CATALOG } = await load();
    const byId = Object.fromEntries(CATALOG.map((p) => [p.id, p]));
    expect(byId.hangkast.lift).toBeGreaterThan(1);
    expect(byId.wastafelkast.lift).toBeGreaterThan(0);
    expect(byId.onderkast.lift).toBe(0);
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

describe('the panel does not block the room', () => {
  it('only the button and the open card catch the pointer, not the empty space around them', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync(resolve(root, 'src/css/styles.css'), 'utf8');
    expect(css).toMatch(/\.room-furniture\s*\{[^}]*pointer-events:\s*none/);
    expect(css).toMatch(/\.furniture-toggle,\s*\.furniture-body\s*\{[^}]*pointer-events:\s*auto/);
  });
});

describe('price', () => {
  it('adds up the prices of all pieces in the room', async () => {
    const { addPiece, totalPrice, CATALOG } = await load();
    const price = (id) => CATALOG.find((p) => p.id === id).price;
    const layout = addPiece(addPiece([], 'onderkast', ROOM), 'wastafelkast', ROOM);
    expect(totalPrice(layout)).toBe(price('onderkast') + price('wastafelkast'));
    expect(totalPrice([])).toBe(0);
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
