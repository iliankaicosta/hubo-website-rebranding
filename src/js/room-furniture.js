// Furniture in the realistic room (plan-3d-kamer.md, step 3). Pure logic, no DOM and no three.js.
// Room coordinates in meters: x from left to right wall, z from the back wall (-depth/2) to the front,
// y up from the floor. Every piece stands or hangs with its back against a wall and faces into the room.
// A layout is a list of pieces: { uid, id, wall, along, x, z }. "along" is the position of the piece's
// centre along its wall (x for the back and front wall, z for the left and right wall).

// Example prices (voorbeeldprijzen) for the demo, in euro.
export const CATALOG = [
  { id: 'onderkast', name: 'Onderkast 60 cm', w: 0.6, d: 0.6, h: 0.88, lift: 0, price: 129 },
  { id: 'hangkast', name: 'Hangkast 60 cm', w: 0.6, d: 0.35, h: 0.7, lift: 1.45, price: 79 },
  { id: 'wastafelkast', name: 'Wastafelkast met lavabo', w: 0.8, d: 0.48, h: 0.55, lift: 0.3, price: 249 },
  { id: 'hogekast', name: 'Hoge kast 80 cm', w: 0.8, d: 0.6, h: 2.0, lift: 0, price: 299 },
];
export const pieceOf = (id) => CATALOG.find((p) => p.id === id);

export const GRID = 0.05; // pieces snap to 5 cm
const NUDGE = 0.1; // one press of "move left" or "move right"
const WALLS = ['back', 'left', 'right', 'front'];
// +1 when "to the right, as seen from inside the room" means a larger along value on that wall.
const RIGHT_IS = { back: 1, right: 1, left: -1, front: -1 };
const EPS = 1e-9;

// Rounded to the millimetre, so grid positions have no floating point rest (0.30000000000000004).
const mm = (v) => Math.round(v * 1000) / 1000;
const snap = (v) => mm(Math.round(v / GRID) * GRID);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// The door (right wall) and the window (left wall), with the same sizes as the drawn room.
export function openings({ width: W, height: H, depth: D }) {
  const winW = Math.min(1.3, D * 0.5);
  const winH = Math.min(1.2, H * 0.5);
  const sill = Math.min(0.9, H * 0.35);
  const doorW = Math.min(0.9, D * 0.4);
  const doorH = Math.min(2.05, H * 0.95);
  return {
    window: { wall: 'left', center: 0, width: winW, bottom: sill, top: sill + winH },
    door: { wall: 'right', center: -D / 4, width: doorW, bottom: 0, top: doorH },
  };
}

const wallLength = (wall, dims) => (wall === 'back' || wall === 'front' ? dims.width : dims.depth);
const alongRange = (piece, wall, dims) => [-wallLength(wall, dims) / 2 + piece.w / 2, wallLength(wall, dims) / 2 - piece.w / 2];

// Centre of a piece on the floor plan, from its wall and its position along that wall.
function centre(piece, wall, along, { width: W, depth: D }) {
  if (wall === 'back') return { x: along, z: -D / 2 + piece.d / 2 };
  if (wall === 'front') return { x: along, z: D / 2 - piece.d / 2 };
  if (wall === 'left') return { x: -W / 2 + piece.d / 2, z: along };
  return { x: W / 2 - piece.d / 2, z: along };
}

// The box a piece takes up: [min, max] on x, y and z.
function boxOf(item, dims) {
  const piece = pieceOf(item.id);
  const { x, z } = centre(piece, item.wall, item.along, dims);
  const [ex, ez] = item.wall === 'back' || item.wall === 'front' ? [piece.w, piece.d] : [piece.d, piece.w];
  return { x: [x - ex / 2, x + ex / 2], y: [piece.lift, piece.lift + piece.h], z: [z - ez / 2, z + ez / 2] };
}

// Openings as boxes: the window only where it is in the wall, the door with room to swing open.
function openingBoxes(dims) {
  const { window: win, door } = openings(dims);
  const W = dims.width;
  const frame = 0.05;
  return [
    { x: [-W / 2, -W / 2 + 0.1], y: [win.bottom, win.top], z: [win.center - win.width / 2 - frame, win.center + win.width / 2 + frame] },
    { x: [W / 2 - door.width, W / 2], y: [door.bottom, door.top + frame], z: [door.center - door.width / 2 - frame, door.center + door.width / 2 + frame] },
  ];
}

const overlap = (a, b) => ['x', 'y', 'z'].every((k) => a[k][0] < b[k][1] - EPS && b[k][0] < a[k][1] - EPS);

// Can this piece stand here: inside the room, under the ceiling, clear of the door, window and other pieces?
export function canStand(layout, item, dims) {
  const piece = pieceOf(item.id);
  if (!piece) return false;
  const [lo, hi] = alongRange(piece, item.wall, dims);
  if (item.along < lo - EPS || item.along > hi + EPS || piece.lift + piece.h > dims.height + EPS) return false;
  const box = boxOf(item, dims);
  if (openingBoxes(dims).some((o) => overlap(box, o))) return false;
  return layout.every((other) => other.uid === item.uid || !overlap(box, boxOf(other, dims)));
}

const placed = (item, dims) => ({ ...item, ...centre(pieceOf(item.id), item.wall, item.along, dims) });

// Spots to try along a wall: tight in the first corner, then every grid step, then tight in the other corner.
function spots(lo, hi) {
  const list = [lo];
  for (let k = Math.ceil(lo / GRID - EPS); k * GRID <= hi + EPS; k += 1) list.push(mm(k * GRID));
  list.push(hi);
  return list.filter((v) => v >= lo - EPS && v <= hi + EPS);
}

// The first free spot on the given walls, from one end of each wall to the other.
function firstFree(layout, base, walls, dims) {
  const piece = pieceOf(base.id);
  for (const wall of walls) {
    const [lo, hi] = alongRange(piece, wall, dims);
    for (const along of spots(lo, hi)) {
      const item = { ...base, wall, along };
      if (canStand(layout, item, dims)) return placed(item, dims);
    }
  }
  return null;
}

function nextUid(layout, id) {
  const numbers = layout.map((item) => Number(String(item.uid).split('-').pop())).filter(Number.isFinite);
  return `${id}-${Math.max(0, ...numbers) + 1}`;
}

// Adds a piece at the first free spot (back wall first); null when it fits nowhere.
export function addPiece(layout, id, dims) {
  if (!pieceOf(id)) return null;
  const item = firstFree(layout, { uid: nextUid(layout, id), id }, WALLS, dims);
  return item ? [...layout, item] : null;
}

const replace = (layout, uid, item) => layout.map((other) => (other.uid === uid ? item : other));
const find = (layout, uid) => layout.find((item) => item.uid === uid);

// Drag to a point on the floor: the piece goes to the nearest wall, at that spot along it (on the grid).
// When it would not fit there, the same layout comes back, so the caller can tell nothing moved.
export function moveTo(layout, uid, { x, z }, dims) {
  const item = find(layout, uid);
  if (!item) return layout;
  const { width: W, depth: D } = dims;
  const distance = { back: z + D / 2, front: D / 2 - z, left: x + W / 2, right: W / 2 - x };
  const wall = WALLS.reduce((best, w) => (distance[w] < distance[best] ? w : best), 'back');
  const [lo, hi] = alongRange(pieceOf(item.id), wall, dims);
  const along = clamp(snap(wall === 'back' || wall === 'front' ? x : z), lo, hi);
  if (wall === item.wall && Math.abs(along - item.along) < EPS) return layout; // same spot: nothing to redraw
  const moved = { ...item, wall, along };
  return canStand(layout, moved, dims) ? replace(layout, uid, placed(moved, dims)) : layout;
}

// One step to the left (-1) or right (+1), as seen from inside the room, along the piece's wall.
export function nudge(layout, uid, direction, dims) {
  const item = find(layout, uid);
  if (!item) return layout;
  const moved = { ...item, along: item.along + direction * RIGHT_IS[item.wall] * NUDGE };
  return canStand(layout, moved, dims) ? replace(layout, uid, placed(moved, dims)) : layout;
}

// To the first free spot on the next wall (back, left, right, front, and round again).
export function nextWall(layout, uid, dims) {
  const item = find(layout, uid);
  if (!item) return layout;
  const start = WALLS.indexOf(item.wall);
  const walls = [1, 2, 3].map((i) => WALLS[(start + i) % WALLS.length]);
  const moved = firstFree(layout, item, walls, dims);
  return moved ? replace(layout, uid, moved) : layout;
}

export const removePiece = (layout, uid) => layout.filter((item) => item.uid !== uid);

export const totalPrice = (layout) => layout.reduce((sum, item) => sum + (pieceOf(item.id)?.price ?? 0), 0);

// After the room changes size: keep, in order, the pieces that still fit, at their new place.
export function fitLayout(layout, dims) {
  const kept = [];
  for (const item of layout) {
    const piece = pieceOf(item.id);
    if (!piece) continue;
    const [lo, hi] = alongRange(piece, item.wall, dims);
    const moved = { ...item, along: clamp(item.along, lo, hi) };
    if (canStand(kept, moved, dims)) kept.push(placed(moved, dims));
  }
  return kept;
}
