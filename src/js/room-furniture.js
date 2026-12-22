// Furniture in the realistic room (plan-3d-kamer.md, step 3). Pure logic, no DOM and no three.js.
// HUBO does not sell furniture (feedback 20 dec): the pieces only help to picture the room, so no prices.
// Room coordinates in meters: x from left to right wall, z from the back wall (-depth/2) to the front,
// y up from the floor. Three ways to place a piece ("mount"):
// - wall: stands or hangs with its back against a wall at a fixed height (cabinets)
//   item { uid, id, wall, along, x, z }; "along" is the centre along the wall (x on back/front, z on left/right)
// - freewall: hangs anywhere on a wall (frames, a tv): as wall, plus "lift", the height of its bottom edge
// - floor: stands anywhere on the floor (rug, plant, table, sofa): item { uid, id, x, z, rot } with rot in degrees

// Colours to choose from (feedback 20 dec), product colours of the pieces, not brand colours.
const CABINET = [
  { id: 'wit', label: 'Wit', hex: '#f3f1ec' },
  { id: 'eik', label: 'Eik', hex: '#b98d5e' },
  { id: 'antraciet', label: 'Antraciet', hex: '#3d4045' },
  { id: 'salie', label: 'Saliegroen', hex: '#9aab93' },
];
const FABRIC = [
  { id: 'grijs', label: 'Grijs', hex: '#7d8590' },
  { id: 'beige', label: 'Beige', hex: '#cbbba0' },
  { id: 'blauw', label: 'Blauw', hex: '#3f5a7a' },
  { id: 'groen', label: 'Groen', hex: '#5e7457' },
];
const RUG = [
  { id: 'beige', label: 'Beige', hex: '#cdbfa8' },
  { id: 'grijs', label: 'Grijs', hex: '#a7a9ab' },
  { id: 'terracotta', label: 'Terracotta', hex: '#c4704f' },
  { id: 'blauw', label: 'Blauw', hex: '#6b84a3' },
];
const WOOD = [
  { id: 'eik', label: 'Eik', hex: '#b98d5e' },
  { id: 'wit', label: 'Wit', hex: '#f3f1ec' },
  { id: 'zwart', label: 'Zwart', hex: '#26272a' },
];
const FRAME = [
  { id: 'zwart', label: 'Zwart', hex: '#26272a' },
  { id: 'wit', label: 'Wit', hex: '#f3f1ec' },
  { id: 'hout', label: 'Hout', hex: '#b98d5e' },
];
const POT = [
  { id: 'wit', label: 'Wit', hex: '#f3f1ec' },
  { id: 'terracotta', label: 'Terracotta', hex: '#c4704f' },
  { id: 'zwart', label: 'Zwart', hex: '#26272a' },
];
const widths = (labels, list, rest) => list.map((w, i) => ({ label: labels[i], w, ...rest }));

// Each piece: sizes to choose from (w, d, h in meters), the size it starts in, and optional colours.
export const CATALOG = [
  { id: 'onderkast', name: 'Onderkast', group: 'Kasten', mount: 'wall', lift: 0, sizes: widths(['40 cm', '60 cm', '80 cm'], [0.4, 0.6, 0.8], { d: 0.6, h: 0.88 }), defaultSize: 1, colors: CABINET },
  { id: 'hangkast', name: 'Hangkast', group: 'Kasten', mount: 'wall', lift: 1.45, sizes: widths(['40 cm', '60 cm', '80 cm'], [0.4, 0.6, 0.8], { d: 0.35, h: 0.7 }), defaultSize: 1, colors: CABINET },
  { id: 'wastafelkast', name: 'Wastafelkast met lavabo', group: 'Kasten', mount: 'wall', lift: 0.3, sizes: widths(['60 cm', '80 cm', '100 cm'], [0.6, 0.8, 1.0], { d: 0.48, h: 0.55 }), defaultSize: 1, colors: CABINET },
  { id: 'hogekast', name: 'Hoge kast', group: 'Kasten', mount: 'wall', lift: 0, sizes: widths(['60 cm', '80 cm', '100 cm'], [0.6, 0.8, 1.0], { d: 0.6, h: 2.0 }), defaultSize: 1, colors: CABINET },
  { id: 'tvmeubel', name: 'Tv-meubel', article: 'het', group: 'Wonen', mount: 'wall', lift: 0, sizes: widths(['120 cm', '160 cm', '200 cm'], [1.2, 1.6, 2.0], { d: 0.4, h: 0.5 }), defaultSize: 1, colors: CABINET },
  {
    id: 'tv', name: 'Tv aan de muur', group: 'Wonen', mount: 'freewall', lift: 1.0, defaultSize: 1,
    sizes: [{ label: '43"', w: 0.97, d: 0.06, h: 0.56 }, { label: '55"', w: 1.23, d: 0.06, h: 0.71 }, { label: '65"', w: 1.45, d: 0.06, h: 0.83 }],
  },
  { id: 'zetel', name: 'Zetel', group: 'Wonen', mount: 'floor', place: 'center', rot: 180, sizes: widths(['2-zits', '3-zits', '4-zits'], [1.6, 2.0, 2.4], { d: 0.9, h: 0.85 }), defaultSize: 1, colors: FABRIC }, // faces the back wall
  { id: 'tafel', name: 'Tafel met stoelen', group: 'Wonen', mount: 'floor', place: 'center', sizes: widths(['2 stoelen', '4 stoelen', '6 stoelen'], [1.0, 1.6, 2.2], { d: 1.5, h: 0.9 }), defaultSize: 1, colors: WOOD },
  {
    id: 'tapijt', name: 'Tapijt', article: 'het', group: 'Wonen', mount: 'floor', flat: true, place: 'center', defaultSize: 1, colors: RUG,
    sizes: [{ label: '120 × 170', w: 1.7, d: 1.2, h: 0.01 }, { label: '160 × 230', w: 2.3, d: 1.6, h: 0.01 }, { label: '200 × 290', w: 2.9, d: 2.0, h: 0.01 }],
  },
  {
    id: 'kader', name: 'Fotokader', article: 'het', group: 'Decoratie', mount: 'freewall', lift: 1.4, defaultSize: 1, colors: FRAME,
    sizes: [{ label: '30 × 40', w: 0.3, d: 0.03, h: 0.4 }, { label: '50 × 40', w: 0.5, d: 0.03, h: 0.4 }, { label: '70 × 50', w: 0.7, d: 0.03, h: 0.5 }],
  },
  {
    id: 'plant', name: 'Plant', group: 'Decoratie', mount: 'floor', place: 'corner', defaultSize: 1, colors: POT,
    sizes: [{ label: 'Klein', w: 0.3, d: 0.3, h: 0.6 }, { label: 'Middel', w: 0.45, d: 0.45, h: 1.0 }, { label: 'Groot', w: 0.6, d: 0.6, h: 1.6 }],
  },
];
export const pieceOf = (id) => CATALOG.find((p) => p.id === id);

// The measures of an item: its piece in the size it has (or the size it starts in).
export function shapeOf(item) {
  const piece = pieceOf(item.id);
  if (!piece) return null;
  const size = piece.sizes[item.size ?? piece.defaultSize] ?? piece.sizes[piece.defaultSize];
  return { ...piece, ...size };
}

// "Er is geen plaats meer voor het tapijt.": with the right article (de or het) for each piece.
export function noRoomMessage(id) {
  const piece = pieceOf(id);
  return `Er is geen plaats meer voor ${piece.article ?? 'de'} ${piece.name.toLowerCase()}.`;
}

export const GRID = 0.05; // pieces snap to 5 cm
const NUDGE = 0.1; // one press of a move button
const FLOOR_STEP = 0.1; // spots tried when a floor piece is added
const WALLS = ['back', 'left', 'right', 'front'];
// +1 when "to the right, as seen from inside the room" means a larger along value on that wall.
const RIGHT_IS = { back: 1, right: 1, left: -1, front: -1 };
const EPS = 1e-9;

// Rounded to the millimetre, so grid positions have no floating point rest (0.30000000000000004).
const mm = (v) => Math.round(v * 1000) / 1000;
const snap = (v) => mm(Math.round(v / GRID) * GRID);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const onWall = (piece) => piece.mount === 'wall' || piece.mount === 'freewall';

// The door (right wall) and the window (left wall), with the same sizes as the drawn room.
export function openings({ height: H, depth: D }) {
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
const liftRange = (piece, dims) => [0, dims.height - piece.h];
// A floor piece turned a quarter swaps its width and depth on the floor plan.
const floorSize = (piece, rot) => (rot % 180 === 0 ? [piece.w, piece.d] : [piece.d, piece.w]);
const floorRange = (piece, rot, dims) => {
  const [ex, ez] = floorSize(piece, rot);
  return { x: [-dims.width / 2 + ex / 2, dims.width / 2 - ex / 2], z: [-dims.depth / 2 + ez / 2, dims.depth / 2 - ez / 2] };
};
const liftOf = (item, piece) => (piece.mount === 'freewall' ? item.lift : piece.lift);

// Centre of a wall piece on the floor plan, from its wall and its position along that wall.
function centre(piece, wall, along, { width: W, depth: D }) {
  if (wall === 'back') return { x: along, z: -D / 2 + piece.d / 2 };
  if (wall === 'front') return { x: along, z: D / 2 - piece.d / 2 };
  if (wall === 'left') return { x: -W / 2 + piece.d / 2, z: along };
  return { x: W / 2 - piece.d / 2, z: along };
}

// The box a piece takes up: [min, max] on x, y and z.
function boxOf(item, dims) {
  const piece = shapeOf(item);
  if (piece.mount === 'floor') {
    const [ex, ez] = floorSize(piece, item.rot ?? 0);
    return { x: [item.x - ex / 2, item.x + ex / 2], y: [0, piece.h], z: [item.z - ez / 2, item.z + ez / 2] };
  }
  const { x, z } = centre(piece, item.wall, item.along, dims);
  const [ex, ez] = item.wall === 'back' || item.wall === 'front' ? [piece.w, piece.d] : [piece.d, piece.w];
  const lift = liftOf(item, piece);
  return { x: [x - ex / 2, x + ex / 2], y: [lift, lift + piece.h], z: [z - ez / 2, z + ez / 2] };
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
const within = (v, [lo, hi]) => v >= lo - EPS && v <= hi + EPS;

// Can this piece stand here: inside the room, under the ceiling, clear of the door, window and other pieces?
// A rug is flat: other pieces stand on it, and it may lie where the door swings.
export function canStand(layout, item, dims) {
  const piece = shapeOf(item);
  if (!piece) return false;
  if (piece.mount === 'floor') {
    const range = floorRange(piece, item.rot ?? 0, dims);
    if (!within(item.x, range.x) || !within(item.z, range.z) || piece.h > dims.height + EPS) return false;
  } else {
    if (!within(item.along, alongRange(piece, item.wall, dims))) return false;
    const lift = liftOf(item, piece);
    if (lift < -EPS || lift + piece.h > dims.height + EPS) return false;
  }
  if (piece.flat) return true;
  const box = boxOf(item, dims);
  if (openingBoxes(dims).some((o) => overlap(box, o))) return false;
  return layout.every((other) => other.uid === item.uid || pieceOf(other.id)?.flat || !overlap(box, boxOf(other, dims)));
}

const placed = (item, dims) => {
  const piece = shapeOf(item);
  return piece.mount === 'floor' ? { ...item } : { ...item, ...centre(piece, item.wall, item.along, dims) };
};

// Spots to try along a wall: tight in the first corner, then every grid step, then tight in the other corner.
function spots(lo, hi) {
  const list = [lo];
  for (let k = Math.ceil(lo / GRID - EPS); k * GRID <= hi + EPS; k += 1) list.push(mm(k * GRID));
  list.push(hi);
  return list.filter((v) => v >= lo - EPS && v <= hi + EPS);
}

// The first free spot on the given walls. Cabinets fill a wall from its corner; frames and a tv start in the middle.
function firstFreeOnWall(layout, base, walls, dims) {
  const piece = shapeOf(base);
  for (const wall of walls) {
    const [lo, hi] = alongRange(piece, wall, dims);
    const list = piece.mount === 'freewall' ? spots(lo, hi).sort((a, b) => Math.abs(a) - Math.abs(b)) : spots(lo, hi);
    for (const along of list) {
      const item = { ...base, wall, along };
      if (canStand(layout, item, dims)) return placed(item, dims);
    }
  }
  return null;
}

// Grid spots every FLOOR_STEP plus both ends: enough to find a place quickly.
const coarse = (lo, hi) => spots(lo, hi).filter((v, i, all) => i === 0 || i === all.length - 1 || Math.abs(v / FLOOR_STEP - Math.round(v / FLOOR_STEP)) < 1e-6);

// The first free spot on the floor: from the middle outwards, or for a plant from the corners inwards.
function firstFreeOnFloor(layout, base, dims) {
  const piece = shapeOf(base);
  const range = floorRange(piece, base.rot, dims);
  const candidates = [];
  for (const x of coarse(...range.x)) {
    for (const z of coarse(...range.z)) {
      candidates.push({ x, z, d: Math.hypot(x, z) });
    }
  }
  candidates.sort((a, b) => (piece.place === 'corner' ? b.d - a.d : a.d - b.d));
  for (const { x, z } of candidates) {
    const item = { ...base, x, z };
    if (canStand(layout, item, dims)) return item;
  }
  return null;
}

function nextUid(layout, id) {
  const numbers = layout.map((item) => Number(String(item.uid).split('-').pop())).filter(Number.isFinite);
  return `${id}-${Math.max(0, ...numbers) + 1}`;
}

// Adds a piece at its first free spot; null when it fits nowhere. known: all pieces, also the ones that are
// hidden because the room is too small now, so a new piece never gets the uid of a hidden one.
export function addPiece(layout, id, dims, known = layout) {
  const piece = pieceOf(id);
  if (!piece) return null;
  const base = { uid: nextUid(known, id), id, size: piece.defaultSize, ...(piece.colors?.length ? { color: piece.colors[0].id } : {}) };
  let item;
  if (piece.mount === 'floor') item = firstFreeOnFloor(layout, { ...base, rot: piece.rot ?? 0 }, dims);
  else item = firstFreeOnWall(layout, piece.mount === 'freewall' ? { ...base, lift: piece.lift } : base, WALLS, dims);
  return item ? [...layout, item] : null;
}

const replace = (layout, uid, item) => layout.map((other) => (other.uid === uid ? item : other));
const find = (layout, uid) => layout.find((item) => item.uid === uid);
const same = (a, b) => ['wall', 'along', 'lift', 'x', 'z', 'rot'].every((k) => (a[k] === undefined && b[k] === undefined) || Math.abs((a[k] ?? 0) - (b[k] ?? 0)) < EPS || a[k] === b[k]);
// Tries a changed item: the new layout, or the same layout when nothing changed or it does not fit there.
function attempt(layout, item, changed, dims) {
  if (same(item, changed)) return layout;
  return canStand(layout, changed, dims) ? replace(layout, item.uid, placed(changed, dims)) : layout;
}

// Drag to a point on the floor. A floor piece goes there; a wall piece goes to the nearest wall, at that spot
// along it. Always on the grid. When nothing changes or it would not fit, the same layout comes back.
export function moveTo(layout, uid, { x, z }, dims) {
  const item = find(layout, uid);
  if (!item) return layout;
  const piece = shapeOf(item);
  if (piece.mount === 'floor') {
    const range = floorRange(piece, item.rot ?? 0, dims);
    return attempt(layout, item, { ...item, x: clamp(snap(x), ...range.x), z: clamp(snap(z), ...range.z) }, dims);
  }
  const { width: W, depth: D } = dims;
  const distance = { back: z + D / 2, front: D / 2 - z, left: x + W / 2, right: W / 2 - x };
  const wall = WALLS.reduce((best, w) => (distance[w] < distance[best] ? w : best), 'back');
  const [lo, hi] = alongRange(piece, wall, dims);
  return attempt(layout, item, { ...item, wall, along: clamp(snap(wall === 'back' || wall === 'front' ? x : z), lo, hi) }, dims);
}

// A frame or tv dragged over its own wall: to that spot and height, on the grid, under the ceiling.
export function moveOnWall(layout, uid, { along, lift }, dims) {
  const item = find(layout, uid);
  const piece = item && shapeOf(item);
  if (!piece || !onWall(piece)) return layout;
  const changed = { ...item, along: clamp(snap(along), ...alongRange(piece, item.wall, dims)) };
  if (piece.mount === 'freewall') changed.lift = clamp(snap(lift), ...liftRange(piece, dims));
  return attempt(layout, item, changed, dims);
}

// One step to the left (-1) or right (+1): along the wall as seen from inside the room, or along x on the floor.
export function nudge(layout, uid, direction, dims) {
  const item = find(layout, uid);
  if (!item) return layout;
  const piece = shapeOf(item);
  const changed = piece.mount === 'floor' ? { ...item, x: mm(item.x + direction * NUDGE) } : { ...item, along: mm(item.along + direction * RIGHT_IS[item.wall] * NUDGE) };
  return attempt(layout, item, changed, dims);
}

// A frame or tv one step higher (+1) or lower (-1).
export function raise(layout, uid, direction, dims) {
  const item = find(layout, uid);
  if (!item || pieceOf(item.id).mount !== 'freewall') return layout;
  return attempt(layout, item, { ...item, lift: mm(item.lift + direction * NUDGE) }, dims);
}

// A floor piece one step to the back (-1) or the front (+1).
export function shift(layout, uid, direction, dims) {
  const item = find(layout, uid);
  if (!item || pieceOf(item.id).mount !== 'floor') return layout;
  return attempt(layout, item, { ...item, z: mm(item.z + direction * NUDGE) }, dims);
}

// A floor piece turned a quarter (it stays inside the room, or it does not turn).
export function turn(layout, uid, dims) {
  const item = find(layout, uid);
  if (!item || pieceOf(item.id).mount !== 'floor') return layout;
  const piece = shapeOf(item);
  const rot = ((item.rot ?? 0) + 90) % 360;
  const range = floorRange(piece, rot, dims);
  return attempt(layout, item, { ...item, rot, x: clamp(item.x, ...range.x), z: clamp(item.z, ...range.z) }, dims);
}

// A wall piece to the first free spot on the next wall (back, left, right, front, and round again).
export function nextWall(layout, uid, dims) {
  const item = find(layout, uid);
  if (!item || !onWall(pieceOf(item.id))) return layout;
  const start = WALLS.indexOf(item.wall);
  const walls = [1, 2, 3].map((i) => WALLS[(start + i) % WALLS.length]);
  const moved = firstFreeOnWall(layout, item, walls, dims);
  return moved ? replace(layout, uid, moved) : layout;
}

// To the first free spot on the chosen wall (frames and the tv keep their height). Floor pieces have no wall.
export function moveToWall(layout, uid, wall, dims) {
  const item = find(layout, uid);
  if (!item || !onWall(pieceOf(item.id)) || item.wall === wall || !WALLS.includes(wall)) return layout;
  const moved = firstFreeOnWall(layout, item, [wall], dims);
  return moved ? replace(layout, uid, moved) : layout;
}

// Another size: at the same spot when it fits, otherwise at the first free spot on the same wall or floor.
export function resize(layout, uid, size, dims) {
  const item = find(layout, uid);
  const piece = item && pieceOf(item.id);
  if (!piece || !piece.sizes[size] || item.size === size) return layout;
  const changed = { ...item, size };
  const shape = shapeOf(changed);
  if (shape.mount === 'floor') {
    const range = floorRange(shape, changed.rot ?? 0, dims);
    const there = { ...changed, x: clamp(item.x, ...range.x), z: clamp(item.z, ...range.z) };
    if (canStand(layout, there, dims)) return replace(layout, uid, there);
    const others = layout.filter((other) => other.uid !== uid);
    const spot = firstFreeOnFloor(others, changed, dims);
    return spot ? replace(layout, uid, spot) : layout;
  }
  const there = { ...changed, along: clamp(item.along, ...alongRange(shape, item.wall, dims)) };
  if (shape.mount === 'freewall') there.lift = clamp(item.lift, ...liftRange(shape, dims));
  if (canStand(layout, there, dims)) return replace(layout, uid, placed(there, dims));
  const moved = firstFreeOnWall(layout, there, [item.wall], dims);
  return moved ? replace(layout, uid, moved) : layout;
}

// Another colour from the piece's own list; anything else changes nothing.
export function recolor(layout, uid, color) {
  const item = find(layout, uid);
  const piece = item && pieceOf(item.id);
  if (!piece?.colors?.some((c) => c.id === color) || item.color === color) return layout;
  return replace(layout, uid, { ...item, color });
}

export const removePiece = (layout, uid) => layout.filter((item) => item.uid !== uid);

// As close as possible to the spot where you put it, inside a room of this size.
function clampedInto(item, piece, dims) {
  if (piece.mount === 'floor') {
    const range = floorRange(piece, item.rot ?? 0, dims);
    return { ...item, x: clamp(item.x, ...range.x), z: clamp(item.z, ...range.z) };
  }
  const moved = { ...item, along: clamp(item.along, ...alongRange(piece, item.wall, dims)) };
  if (piece.mount === 'freewall') moved.lift = clamp(item.lift, ...liftRange(piece, dims));
  return moved;
}

// The free spot nearest to the given one, on the same wall or on the floor; null when there is none.
function nearestFree(layout, item, piece, dims) {
  const candidates = [];
  if (piece.mount === 'floor') {
    const range = floorRange(piece, item.rot ?? 0, dims);
    for (const x of coarse(...range.x)) for (const z of coarse(...range.z)) candidates.push({ x, z, d: Math.hypot(x - item.x, z - item.z) });
  } else {
    for (const along of spots(...alongRange(piece, item.wall, dims))) candidates.push({ along, d: Math.abs(along - item.along) });
  }
  candidates.sort((a, b) => a.d - b.d);
  for (const { d, ...spot } of candidates) {
    const moved = { ...item, ...spot };
    if (canStand(layout, moved, dims)) return moved;
  }
  return null;
}

// The pieces as they stand in a room of this size (feedback 22 dec). "wished" holds where you put each piece and
// is never changed here, so a larger room brings everything back to exactly that spot. A piece that can stay
// where it is stays; a pushed one moves along with the wall, or to the nearest free spot; a piece that really
// does not fit is left out.
export function fitLayout(wished, dims) {
  const standing = new Map();
  const put = (item) => standing.set(item.uid, placed(item, dims));
  const pushed = [];
  for (const item of wished) {
    const piece = shapeOf(item);
    if (!piece || (piece.mount === 'wall' ? piece.lift : 0) + piece.h > dims.height + EPS) continue; // the ceiling is too low
    const moved = clampedInto(item, piece, dims);
    const stays = ['x', 'z', 'along', 'lift'].every((k) => (piece.mount !== 'floor' && (k === 'x' || k === 'z')) || moved[k] === item[k]);
    if (stays && canStand([...standing.values()], moved, dims)) put(moved);
    else pushed.push({ moved, piece });
  }
  for (const { moved, piece } of pushed) {
    const others = [...standing.values()];
    const spot = canStand(others, moved, dims) ? moved : nearestFree(others, moved, piece, dims);
    if (spot) put(spot);
  }
  return wished.filter((item) => standing.has(item.uid)).map((item) => standing.get(item.uid));
}

const SPOT = ['wall', 'along', 'lift', 'x', 'z'];
// Your change (before -> after, as shown in the room) written into the wished pieces. Hidden pieces stay, and a
// piece only gets a new spot when you moved it yourself, not when a wall had pushed it.
export function keepWishes(wished, before, after) {
  const kept = wished
    .filter((item) => !find(before, item.uid) || find(after, item.uid))
    .map((item) => {
      const [old, now] = [find(before, item.uid), find(after, item.uid)];
      if (!old || old === now) return item;
      // On a wall x and z only follow from the wall and the place along it, so they do not count there.
      const keys = item.wall ? ['wall', 'along', 'lift'] : ['x', 'z'];
      const differs = (a, b) => keys.some((key) => a[key] !== b[key]);
      // Another size or a turn can shift a piece along the wall that pushed it: that is not moving it yourself.
      const reshaped = old.size !== now.size || old.rot !== now.rot;
      const movedByYou = differs(old, now) && !(reshaped && differs(item, old));
      return movedByYou ? now : { ...now, ...Object.fromEntries(SPOT.filter((key) => key in item).map((key) => [key, item[key]])) };
    });
  return [...kept, ...after.filter((item) => !find(wished, item.uid))];
}
