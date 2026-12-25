// Furniture in the realistic room (plan-3d-kamer.md, step 3). Pure logic, no DOM and no three.js.
// HUBO does not sell furniture (feedback 20 dec): the pieces only help to picture the room, so no prices.
// Room coordinates in meters: x from left to right wall, z from the back wall (-depth/2) to the front,
// y up from the floor. Three ways to place a piece ("mount"):
// - wall: stands or hangs with its back against a wall at a fixed height (cabinets)
//   item { uid, id, wall, along, x, z }; "along" is the centre along the wall (x on back/front, z on left/right)
// - freewall: hangs anywhere on a wall (frames, a tv): as wall, plus "lift", the height of its bottom edge
// - floor: stands anywhere on the floor (rug, plant, table, sofa): item { uid, id, x, z, rot } with rot in degrees
// A piece from a scan (room-scanned.js) always counts as "floor" and has its own measures and the scan it belongs
// to: { uid, id, x, z, rot, w, d, h, lift, scan }. It stands where it really stands, also when it touches another.
// The walls are back, left, right and front, or w0, w1, ... in a scanned room (room-shape.js).
import { wallsOf, wallTurn, fromWall, distanceToWall, insideOutline, heightAt } from './room-shape.js';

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

const APPLIANCE = [
  { id: 'wit', label: 'Wit', hex: '#f3f1ec' },
  { id: 'inox', label: 'Inox', hex: '#b9bdc1' },
  { id: 'zwart', label: 'Zwart', hex: '#26272a' },
];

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
  // Added for the scan (Ilian, 23 dec); table and tucks: a chair may stand partly under a table.
  { id: 'boekenkast', name: 'Boekenkast', group: 'Kasten', mount: 'wall', lift: 0, sizes: widths(['60 cm', '80 cm', '120 cm'], [0.6, 0.8, 1.2], { d: 0.3, h: 1.9 }), defaultSize: 1, colors: WOOD },
  { id: 'hoekzetel', name: 'Hoekzetel', group: 'Wonen', mount: 'floor', place: 'center', sizes: widths(['220 cm', '260 cm', '300 cm'], [2.2, 2.6, 3.0], { d: 1.6, h: 0.85 }), defaultSize: 1, colors: FABRIC },
  { id: 'fauteuil', name: 'Fauteuil', group: 'Wonen', mount: 'floor', place: 'center', sizes: widths(['Klein', 'Groot'], [0.75, 0.9], { d: 0.85, h: 0.9 }), defaultSize: 0, colors: FABRIC },
  { id: 'eettafel', name: 'Eettafel', group: 'Wonen', mount: 'floor', place: 'center', table: true, sizes: widths(['120 cm', '160 cm', '200 cm'], [1.2, 1.6, 2.0], { d: 0.9, h: 0.75 }), defaultSize: 1, colors: WOOD },
  { id: 'rondetafel', name: 'Ronde tafel', group: 'Wonen', mount: 'floor', place: 'center', table: true, defaultSize: 1, colors: WOOD, sizes: [0.8, 1.1, 1.3].map((w) => ({ label: `${w * 100} cm`, w, d: w, h: 0.75 })) },
  { id: 'salontafel', name: 'Salontafel', group: 'Wonen', mount: 'floor', place: 'center', table: true, sizes: widths(['90 cm', '120 cm'], [0.9, 1.2], { d: 0.6, h: 0.4 }), defaultSize: 1, colors: WOOD },
  { id: 'stoel', name: 'Stoel', group: 'Wonen', mount: 'floor', place: 'center', tucks: true, sizes: [{ label: 'Smal', w: 0.42, d: 0.46, h: 0.85 }, { label: 'Breed', w: 0.5, d: 0.52, h: 0.9 }], defaultSize: 0, colors: WOOD },
  { id: 'kruk', name: 'Kruk', group: 'Wonen', mount: 'floor', place: 'center', tucks: true, sizes: [{ label: 'Laag', w: 0.36, d: 0.36, h: 0.45 }, { label: 'Barkruk', w: 0.38, d: 0.38, h: 0.75 }], defaultSize: 0, colors: WOOD },
  { id: 'bureaustoel', name: 'Bureaustoel', group: 'Wonen', mount: 'floor', place: 'center', tucks: true, sizes: [{ label: 'Klein', w: 0.58, d: 0.58, h: 0.95 }, { label: 'Groot', w: 0.66, d: 0.66, h: 1.15 }], defaultSize: 0, colors: FABRIC },
  { id: 'bed', name: 'Bed', article: 'het', group: 'Slapen', mount: 'wall', lift: 0, sizes: widths(['90 cm', '140 cm', '160 cm', '180 cm'], [0.9, 1.4, 1.6, 1.8], { d: 2.05, h: 0.95 }), defaultSize: 2, colors: FABRIC },
  { id: 'koelkast', name: 'Koelkast', group: 'Keuken', mount: 'wall', lift: 0, sizes: [{ label: 'Laag', w: 0.6, d: 0.6, h: 0.85 }, { label: 'Hoog', w: 0.6, d: 0.65, h: 1.85 }], defaultSize: 1, colors: APPLIANCE },
  { id: 'fornuis', name: 'Fornuis', article: 'het', group: 'Keuken', mount: 'wall', lift: 0, sizes: widths(['60 cm', '90 cm'], [0.6, 0.9], { d: 0.6, h: 0.9 }), defaultSize: 0, colors: APPLIANCE },
  { id: 'oven', name: 'Oven', group: 'Keuken', mount: 'wall', lift: 0, sizes: widths(['60 cm', '90 cm'], [0.6, 0.9], { d: 0.6, h: 0.6 }), defaultSize: 0, colors: APPLIANCE },
  { id: 'vaatwasser', name: 'Vaatwasser', group: 'Keuken', mount: 'wall', lift: 0, sizes: widths(['45 cm', '60 cm'], [0.45, 0.6], { d: 0.6, h: 0.85 }), defaultSize: 1, colors: APPLIANCE },
  { id: 'wasmachine', name: 'Wasmachine', group: 'Badkamer', mount: 'wall', lift: 0, sizes: [{ label: '60 cm', w: 0.6, d: 0.6, h: 0.85 }, { label: 'Smal', w: 0.4, d: 0.6, h: 0.85 }], defaultSize: 0, colors: APPLIANCE },
  { id: 'lavabo', name: 'Lavabo', group: 'Badkamer', mount: 'wall', lift: 0, sizes: widths(['50 cm', '60 cm'], [0.5, 0.6], { d: 0.45, h: 0.85 }), defaultSize: 1 },
  { id: 'toilet', name: 'Toilet', article: 'het', group: 'Badkamer', mount: 'wall', lift: 0, sizes: [{ label: 'Gewoon', w: 0.38, d: 0.65, h: 0.8 }, { label: 'Kort', w: 0.36, d: 0.54, h: 0.8 }], defaultSize: 0 },
  { id: 'bad', name: 'Bad', article: 'het', group: 'Badkamer', mount: 'wall', lift: 0, sizes: widths(['160 cm', '170 cm', '180 cm'], [1.6, 1.7, 1.8], { d: 0.75, h: 0.57 }), defaultSize: 1 },
  {
    id: 'plant', name: 'Plant', group: 'Decoratie', mount: 'floor', place: 'corner', defaultSize: 1, colors: POT,
    sizes: [{ label: 'Klein', w: 0.3, d: 0.3, h: 0.6 }, { label: 'Middel', w: 0.45, d: 0.45, h: 1.0 }, { label: 'Groot', w: 0.6, d: 0.6, h: 1.6 }],
  },
];
// Only a scan brings these: a hearth and stairs belong to the building, a mattress can lie on slats, and a block is something we do not know.
const FOUND = [
  { id: 'haard', name: 'Haard', sizes: widths(['Gewoon'], [1.2], { d: 0.4, h: 1.1 }) },
  { id: 'trap', name: 'Trap', sizes: widths(['Gewoon'], [0.9], { d: 2.2, h: 2.4 }) },
  { id: 'matras', name: 'Matras', article: 'de', sizes: widths(['Gewoon'], [1.4], { d: 2, h: 0.3 }), colors: FABRIC },
  { id: 'blok', name: 'Meubel', article: 'het', sizes: widths(['Gewoon'], [0.6], { d: 0.6, h: 0.6 }), colors: WOOD },
].map((piece) => ({ mount: 'floor', defaultSize: 0, ...piece }));
export const pieceOf = (id) => CATALOG.find((p) => p.id === id) ?? FOUND.find((p) => p.id === id);

// The measures of an item: its piece in the size it has (or the size it starts in).
export function shapeOf(item) {
  const piece = pieceOf(item.id);
  if (!piece) return null;
  const size = piece.sizes[item.size ?? piece.defaultSize] ?? piece.sizes[piece.defaultSize];
  if (!item.scan) return { ...piece, ...size };
  const { w, d, h, lift = 0 } = item;
  return { ...piece, ...size, ...(w && { w, d, h }), mount: 'floor', lift };
}

// "Er is geen plaats meer voor het tapijt.": with the right article (de or het) for each piece.
export function noRoomMessage(id) {
  const piece = pieceOf(id);
  return `Er is geen plaats meer voor ${piece.article ?? 'de'} ${piece.name.toLowerCase()}.`;
}

export const GRID = 0.05; // pieces snap to 5 cm
const NUDGE = 0.1; // one press of a move button
const FLOOR_STEP = 0.1; // spots tried when a floor piece is added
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

const wallOf = (dims, id) => wallsOf(dims).find((wall) => wall.id === id);
const alongRange = (piece, wall, dims) => {
  const reach = wallOf(dims, wall).length / 2;
  return [-reach + piece.w / 2, reach - piece.w / 2];
};
const liftRange = (piece, dims) => [0, dims.height - piece.h];
// The room a floor piece takes along x and z when it is turned; a quarter swaps its width and depth.
const floorSize = (piece, rot) => {
  if (rot % 90 === 0) return rot % 180 === 0 ? [piece.w, piece.d] : [piece.d, piece.w];
  const [s, c] = [Math.abs(Math.sin((rot * Math.PI) / 180)), Math.abs(Math.cos((rot * Math.PI) / 180))];
  return [piece.w * c + piece.d * s, piece.w * s + piece.d * c];
};
const floorRange = (piece, rot, dims) => {
  const [ex, ez] = floorSize(piece, rot);
  return { x: [-dims.width / 2 + ex / 2, dims.width / 2 - ex / 2], z: [-dims.depth / 2 + ez / 2, dims.depth / 2 - ez / 2] };
};
const liftOf = (item, piece) => (piece.mount === 'freewall' ? item.lift : piece.lift ?? 0);

// Centre of a wall piece on the floor plan, from its wall and its position along that wall.
function centre(piece, id, along, dims) {
  const { x, z, along: a, normal: n } = wallOf(dims, id);
  return { x: x + a[0] * along + (n[0] * piece.d) / 2, z: z + a[1] * along + (n[1] * piece.d) / 2 };
}

// The four corners on the floor of a shape w wide and d deep, turned by an angle in radians around its centre.
function corners({ x, z }, w, d, angle) {
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, k]) => ({ x: x + (i * w * c) / 2 + (k * d * s) / 2, z: z - (i * w * s) / 2 + (k * d * c) / 2 }));
}

// Where a piece stands on the floor plan: its four corners.
export function footprint(item, dims) {
  const piece = shapeOf(item);
  if (piece.mount === 'floor') return corners(item, piece.w, piece.d, ((item.rot ?? 0) * Math.PI) / 180);
  return corners(centre(piece, item.wall, item.along, dims), piece.w, piece.d, wallTurn(wallOf(dims, item.wall)));
}

// The block a piece takes up: its corners on the floor plan, and [min, max] on y.
function boxOf(item, dims) {
  const piece = shapeOf(item);
  const lift = liftOf(item, piece);
  return { floor: footprint(item, dims), y: [lift, lift + piece.h] };
}

// All doors, windows and passages of the room, each on its wall; "center" is the place along that wall.
export function allOpenings(dims) {
  if (dims.outline) return dims.openings;
  return Object.entries(openings(dims)).map(([kind, hole]) => ({ kind, ...hole }));
}

// Openings as blocks: the window only where it is in the wall, the door with room to swing open.
function openingBoxes(dims) {
  const frame = 0.05;
  return allOpenings(dims).map(({ kind, wall: id, center, width, bottom, top }) => {
    const wall = wallOf(dims, id);
    const deep = kind === 'window' ? 0.1 : width;
    const middle = centre({ d: deep }, id, center, dims);
    return { floor: corners(middle, width + 2 * frame, deep, wallTurn(wall)), y: [bottom, kind === 'window' ? top : top + frame] };
  });
}

// The boards of an extra floor: a piece stands under it or on it, not through it.
const loftBoxes = ({ lofts = [] }) => lofts.map(({ x, z, width, depth, height }) => ({ floor: corners({ x, z }, width, depth, 0), y: [height - 0.1, height] }));

// Two turned rectangles overlap unless there is a line between them, along a side of one of the two.
function floorsOverlap(a, b) {
  for (const shape of [a, b]) {
    for (const i of [0, 1]) {
      const [dx, dz] = [shape[i + 1].x - shape[i].x, shape[i + 1].z - shape[i].z];
      const long = Math.hypot(dx, dz);
      const reach = (points) => points.map((p) => (p.x * dx + p.z * dz) / long);
      const [pa, pb] = [reach(a), reach(b)];
      if (Math.max(...pa) <= Math.min(...pb) + EPS || Math.max(...pb) <= Math.min(...pa) + EPS) return false;
    }
  }
  return true;
}
const overlap = (a, b) => a.y[0] < b.y[1] - EPS && b.y[0] < a.y[1] - EPS && floorsOverlap(a.floor, b.floor);
const tucked = (a, b) => (a.tucks && b.table) || (b.tucks && a.table); // a chair under a table
const within = (v, [lo, hi], slack = EPS) => v >= lo - slack && v <= hi + slack;
const ROUNDED = 0.01; // the planner rounds a scanned room to whole cm, so a piece against a wall may stick out a few mm

// Can this piece stand here: inside the room, under the ceiling, clear of the door, window and other pieces?
// A rug is flat: other pieces stand on it, and it may lie where the door swings.
// from: where a scanned piece stood before; what it touched there does not hold it back.
export function canStand(layout, item, dims, from = null) {
  const piece = shapeOf(item);
  if (!piece) return false;
  const lift = liftOf(item, piece);
  if (lift < -EPS || lift + piece.h > dims.height + EPS) return false;
  if (piece.mount === 'floor') {
    const range = floorRange(piece, item.rot ?? 0, dims);
    const slack = item.scan ? ROUNDED : EPS;
    if (!within(item.x, range.x, slack) || !within(item.z, range.z, slack)) return false;
  } else if (!wallOf(dims, item.wall) || !within(item.along, alongRange(piece, item.wall, dims))) return false;
  const box = boxOf(item, dims);
  if (!insideOutline(box.floor, dims, item.scan ? ROUNDED : undefined)) return false;
  if (piece.flat) return true;
  const old = from?.scan ? boxOf(from, dims) : null;
  // Under a slope the lowest corner counts, but a scanned piece may stay as close to the roof as it was.
  const headroom = ({ floor, y }) => Math.min(...floor.map((spot) => heightAt(dims, spot))) - y[1];
  if (headroom(box) < Math.min(-EPS, old ? headroom(old) : 0)) return false;
  const blocks = (other) => overlap(box, other) && !(old && overlap(old, other));
  if ([...openingBoxes(dims), ...loftBoxes(dims)].some(blocks)) return false;
  return layout.every((other) => {
    if (other.uid === item.uid) return true;
    const shape = shapeOf(other);
    return !shape || shape.flat || tucked(piece, shape) || !blocks(boxOf(other, dims));
  });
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
  else item = firstFreeOnWall(layout, piece.mount === 'freewall' ? { ...base, lift: piece.lift } : base, wallsOf(dims).map((wall) => wall.id), dims);
  return item ? [...layout, item] : null;
}

const replace = (layout, uid, item) => layout.map((other) => (other.uid === uid ? item : other));
const find = (layout, uid) => layout.find((item) => item.uid === uid);
const same = (a, b) => ['wall', 'along', 'lift', 'x', 'z', 'rot'].every((k) => (a[k] === undefined && b[k] === undefined) || Math.abs((a[k] ?? 0) - (b[k] ?? 0)) < EPS || a[k] === b[k]);
// Tries a changed item: the new layout, or the same layout when nothing changed or it does not fit there.
function attempt(layout, item, changed, dims) {
  if (same(item, changed)) return layout;
  return canStand(layout, changed, dims, item) ? replace(layout, item.uid, placed(changed, dims)) : layout;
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
  // A scanned wall counts only where it stands: in an L its line runs on through the room.
  const distance = (wall) => (dims.outline ? distanceToWall(wall, { x, z }) : fromWall(wall, { x, z }).into);
  const wall = wallsOf(dims).reduce((best, w) => (distance(w) < distance(best) ? w : best));
  const [lo, hi] = alongRange(piece, wall.id, dims);
  return attempt(layout, item, { ...item, wall: wall.id, along: clamp(snap(fromWall(wall, { x, z }).along), lo, hi) }, dims);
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
  const changed = piece.mount === 'floor' ? { ...item, x: mm(item.x + direction * NUDGE) } : { ...item, along: mm(item.along + direction * wallOf(dims, item.wall).right * NUDGE) };
  return attempt(layout, item, changed, dims);
}

// A frame or tv one step higher (+1) or lower (-1).
export function raise(layout, uid, direction, dims) {
  const item = find(layout, uid);
  if (!item || shapeOf(item).mount !== 'freewall') return layout;
  return attempt(layout, item, { ...item, lift: mm(item.lift + direction * NUDGE) }, dims);
}

// A floor piece one step to the back (-1) or the front (+1).
export function shift(layout, uid, direction, dims) {
  const item = find(layout, uid);
  if (!item || shapeOf(item).mount !== 'floor') return layout;
  return attempt(layout, item, { ...item, z: mm(item.z + direction * NUDGE) }, dims);
}

// A floor piece turned a quarter (it stays inside the room, or it does not turn).
export function turn(layout, uid, dims) {
  const item = find(layout, uid);
  if (!item || shapeOf(item).mount !== 'floor') return layout;
  const piece = shapeOf(item);
  const rot = ((item.rot ?? 0) + 90) % 360;
  const range = floorRange(piece, rot, dims);
  return attempt(layout, item, { ...item, rot, x: clamp(item.x, ...range.x), z: clamp(item.z, ...range.z) }, dims);
}

// A wall piece to the first free spot on the next wall (back, left, right, front, and round again).
export function nextWall(layout, uid, dims) {
  const item = find(layout, uid);
  if (!item || !onWall(shapeOf(item))) return layout;
  const all = wallsOf(dims).map((wall) => wall.id);
  const start = all.indexOf(item.wall);
  const walls = all.slice(1).map((_, i) => all[(start + 1 + i) % all.length]);
  const moved = firstFreeOnWall(layout, item, walls, dims);
  return moved ? replace(layout, uid, moved) : layout;
}

// To the first free spot on the chosen wall (frames and the tv keep their height). Floor pieces have no wall.
export function moveToWall(layout, uid, wall, dims) {
  const item = find(layout, uid);
  if (!item || !onWall(shapeOf(item)) || item.wall === wall || !wallOf(dims, wall)) return layout;
  const moved = firstFreeOnWall(layout, item, [wall], dims);
  return moved ? replace(layout, uid, moved) : layout;
}

// Another size: at the same spot when it fits, otherwise at the first free spot on the same wall or floor.
export function resize(layout, uid, size, dims) {
  const item = find(layout, uid);
  const piece = item && pieceOf(item.id);
  if (!piece || !piece.sizes[size] || item.size === size) return layout;
  const { w, d, h, ...standard } = item; // a measured piece takes a standard size
  const changed = { ...standard, size };
  const shape = shapeOf(changed);
  if (shape.mount === 'floor') {
    const range = floorRange(shape, changed.rot ?? 0, dims);
    const there = { ...changed, x: clamp(item.x, ...range.x), z: clamp(item.z, ...range.z) };
    if (canStand(layout, there, dims, item)) return replace(layout, uid, there);
    const others = layout.filter((other) => other.uid !== uid);
    const spot = firstFreeOnFloor(others, changed, dims);
    return spot ? replace(layout, uid, spot) : layout;
  }
  const there = { ...changed, along: clamp(item.along, ...alongRange(shape, item.wall, dims)) };
  if (shape.mount === 'freewall') there.lift = clamp(item.lift, ...liftRange(shape, dims));
  if (canStand(layout, there, dims, item)) return replace(layout, uid, placed(there, dims));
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

// A scanned piece shows only in the room of its own scan, and there it stays where the scan saw it: it may touch
// another piece or a wall a little.
const SCAN_SLACK = 0.15;
const standsScanned = (item, piece, dims) => insideOutline(footprint(item, dims), dims, SCAN_SLACK) && piece.lift + piece.h <= dims.height + SCAN_SLACK;

// A wall piece on a wall of this room. After a scan "back" is the longest wall on that same side; a piece from a
// scanned room goes to the wall closest to where it stood.
function onWallHere(item, dims) {
  if (wallOf(dims, item.wall)) return item;
  const side = wallsOf({ width: 1, depth: 1 }).find((wall) => wall.id === item.wall);
  const facing = side ? wallsOf(dims).filter(({ normal: n }) => n[0] * side.normal[0] + n[1] * side.normal[1] > 0.7) : [];
  if (facing.length) return { ...item, wall: facing.sort((a, b) => b.length - a.length)[0].id };
  const nearest = wallsOf(dims).reduce((best, wall) => (distanceToWall(wall, item) < distanceToWall(best, item) ? wall : best));
  return { ...item, wall: nearest.id, along: mm(fromWall(nearest, item).along) };
}

// The scanned room a piece belongs to: '' is a room without a scan. Your own pieces got one on 25 Dec, so every project
// has its own furniture; one from before that has none and shows in every room.
export const roomOf = (item) => item.scan ?? item.room;
export const belongsIn = (item, room = '') => roomOf(item) === undefined || roomOf(item) === room;

// The pieces as they stand in a room of this size (feedback 22 dec). "wished" holds where you put each piece and
// is never changed here, so a larger room brings everything back to exactly that spot. A piece that can stay
// where it is stays; a pushed one moves along with the wall, or to the nearest free spot; a piece that really
// does not fit is left out.
export function fitLayout(wished, dims) {
  const standing = new Map();
  const put = (item) => standing.set(item.uid, placed(item, dims));
  const pushed = [];
  // What the scan saw stands first; your own pieces make way for it.
  for (const wish of [...wished.filter((item) => item.scan), ...wished.filter((item) => !item.scan)]) {
    const piece = shapeOf(wish);
    if (!piece || !belongsIn(wish, dims.scan)) continue;
    if (wish.scan && standsScanned(wish, piece, dims)) {
      put(wish);
      continue;
    }
    const item = piece.mount === 'floor' ? wish : onWallHere(wish, dims);
    if ((piece.mount === 'wall' ? piece.lift : 0) + piece.h > dims.height + EPS) continue; // the ceiling is too low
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
// room: the scanned room you are in; a new piece belongs to it.
export function keepWishes(wished, before, after, room) {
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
      const home = item.room === undefined ? {} : { room: item.room };
      return movedByYou ? { ...now, ...home } : { ...now, ...home, ...Object.fromEntries(SPOT.filter((key) => key in item).map((key) => [key, item[key]])) };
    });
  const added = after.filter((item) => !find(wished, item.uid));
  return [...kept, ...added.map((item) => (room === undefined || item.scan ? item : { ...item, room }))];
}

// The wall behind a tall scanned piece: it turns see-through when that wall stands between you and the room.
export function wallBehind(item, dims) {
  const piece = shapeOf(item);
  if (item.wall || !item.scan || piece.lift + piece.h < 1.2) return item.wall;
  const [a, b] = footprint(item, dims);
  const back = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  return wallsOf(dims).find((wall) => distanceToWall(wall, back) < 0.25)?.id;
}
