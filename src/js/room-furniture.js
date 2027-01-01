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
// Any piece may get its own measures (w, d, h), its own height above the floor (lift) and its own colour (a hex).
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
const CERAMIC = [
  { id: 'wit', label: 'Wit', hex: '#f3f1ec' },
  { id: 'beige', label: 'Beige', hex: '#cbbba0' },
  { id: 'zwart', label: 'Zwart', hex: '#26272a' },
];
const DARK = [
  { id: 'zwart', label: 'Zwart', hex: '#26272a' },
  { id: 'inox', label: 'Zilver', hex: '#b9bdc1' },
  { id: 'wit', label: 'Wit', hex: '#f3f1ec' },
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
    id: 'tv', name: 'Tv aan de muur', group: 'Wonen', mount: 'freewall', lift: 1.0, defaultSize: 1, colors: DARK,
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
  { id: 'lavabo', name: 'Lavabo', group: 'Badkamer', mount: 'wall', lift: 0, sizes: widths(['50 cm', '60 cm'], [0.5, 0.6], { d: 0.45, h: 0.85 }), defaultSize: 1, colors: CERAMIC },
  { id: 'toilet', name: 'Toilet', article: 'het', group: 'Badkamer', mount: 'wall', lift: 0, sizes: [{ label: 'Gewoon', w: 0.38, d: 0.65, h: 0.8 }, { label: 'Kort', w: 0.36, d: 0.54, h: 0.8 }], defaultSize: 0, colors: CERAMIC },
  { id: 'bad', name: 'Bad', article: 'het', group: 'Badkamer', mount: 'wall', lift: 0, sizes: widths(['160 cm', '170 cm', '180 cm'], [1.6, 1.7, 1.8], { d: 0.75, h: 0.57 }), defaultSize: 1, colors: CERAMIC },
  {
    id: 'plant', name: 'Plant', group: 'Decoratie', mount: 'floor', place: 'corner', defaultSize: 1, colors: POT,
    sizes: [{ label: 'Klein', w: 0.3, d: 0.3, h: 0.6 }, { label: 'Middel', w: 0.45, d: 0.45, h: 1.0 }, { label: 'Groot', w: 0.6, d: 0.6, h: 1.6 }],
  },
];
// Only a scan brings these: a hearth and stairs belong to the building, a mattress can lie on slats, and a block is something we do not know.
const FOUND = [
  { id: 'haard', name: 'Haard', sizes: widths(['Gewoon'], [1.2], { d: 0.4, h: 1.1 }), colors: CERAMIC },
  { id: 'trap', name: 'Trap', sizes: widths(['Gewoon'], [0.9], { d: 2.2, h: 2.4 }), colors: WOOD },
  { id: 'matras', name: 'Matras', article: 'de', sizes: widths(['Gewoon'], [1.4], { d: 2, h: 0.3 }), colors: FABRIC },
  { id: 'blok', name: 'Meubel', article: 'het', sizes: widths(['Gewoon'], [0.6], { d: 0.6, h: 0.6 }), colors: WOOD },
].map((piece) => ({ mount: 'floor', defaultSize: 0, ...piece }));
// The pieces on the photos of the example rooms (photo-furniture.js); they always have their own measures.
// low: does not hop onto another piece; bare: nothing stands on it.
const ON_PHOTOS = [
  ['rug', 'Tapijt', { article: 'het', flat: true }], ['plainrug', 'Tapijt', { article: 'het', flat: true }],
  ['camelback', 'Gestreepte zetel', { low: true, bare: true }], ['sofa', 'Zetel', { low: true, bare: true }], ['beigesofa', 'Zetel', { low: true, bare: true }],
  ['wingchair', 'Oorfauteuil', { low: true, bare: true }], ['patternchair', 'Fauteuil', { low: true, bare: true }], ['splatchair', 'Stoel', { low: true, bare: true, tucks: true }],
  ['turnedtable', 'Salontafel', { low: true, table: true }], ['crosstable', 'Salontafel', { low: true, table: true }], ['glasstable', 'Glazen tafel', { low: true, table: true }], ['chesstable', 'Schaaktafel', { low: true, table: true }],
  ['floorlamp', 'Staande lamp', { bare: true }], ['glasscase', 'Vitrinekast', { low: true }],
  ['ledge', 'Muurtje met spoelknop', { article: 'het', low: true }], ['tiledwall', 'Tegelmuurtje', { article: 'het', low: true }], ['vanity', 'Wastafelkast', { low: true, bare: true }],
  ['toilet', 'Toilet', { article: 'het', low: true, bare: true }], ['bathtub', 'Bad', { article: 'het', low: true, bare: true }],
  ...[['goldframe', 'Schilderij', 'het'], ['photoframe', 'Fotokader', 'het'], ['photostrip', 'Fotokader', 'het'], ['poster', 'Poster'], ['thermostat', 'Thermostaat'], ['curtain', 'Gordijn', 'het'], ['mirror', 'Spiegel'], ['towelrail', 'Handdoekrek', 'het'], ['framerack', 'Wandrek', 'het']]
    .map(([what, name, article]) => [what, name, { mount: 'freewall', lift: 1, ...(article && { article }) }]),
].map(([what, name, more]) => ({ id: `foto-${what}`, name, mount: 'floor', defaultSize: 0, sizes: widths(['Gewoon'], [0.6], { d: 0.6, h: 0.6 }), ...more }));
export const pieceOf = (id) => CATALOG.find((p) => p.id === id) ?? FOUND.find((p) => p.id === id) ?? ON_PHOTOS.find((p) => p.id === id);

// The measures of an item: its piece in the size it has (or the size it starts in).
export function shapeOf(item) {
  const piece = pieceOf(item.id);
  if (!piece) return null;
  const size = piece.sizes[item.size ?? piece.defaultSize] ?? piece.sizes[piece.defaultSize];
  const { w, d, h, scan } = item;
  const mount = scan ? 'floor' : piece.mount;
  return { ...piece, ...size, ...(w && { w, d, h }), mount, lift: item.lift ?? (mount === 'floor' ? 0 : piece.lift) };
}

// The colour of an item: one of its own list, or any other as a hex (your own, or the one the scan saw).
export const HEX = /^#[0-9a-f]{6}$/;
export function colourOf(item) {
  const { colors } = pieceOf(item.id);
  if (!colors?.length) return undefined;
  return HEX.test(item.color) ? item.color : (colors.find((c) => c.id === item.color) ?? colors[0]).hex;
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
const CLICK = 0.06; // edges this close to each other click together
const TOUCH = 0.01; // two pieces may be this far into each other: a measured room is never exact to the millimetre
const SQUEEZE = 0.05; // or this far, when it fits nowhere closer: back between two others, as it stood before
const RESTS = 0.05; // a piece this close to the top of another one stands on it
// These never hop onto another piece by themselves; "Hoger" does lift them.
const GROUNDED = [...ON_PHOTOS.filter((p) => p.low).map((p) => p.id), 'zetel', 'hoekzetel', 'fauteuil', 'stoel', 'bureaustoel', 'tafel', 'eettafel', 'rondetafel', 'salontafel', 'bed', 'bad', 'toilet', 'haard', 'trap'];
// And on these nothing stands: they have no flat top.
const NO_TOP = [...ON_PHOTOS.filter((p) => p.bare || p.mount === 'freewall').map((p) => p.id), 'zetel', 'hoekzetel', 'fauteuil', 'stoel', 'bureaustoel', 'tafel', 'bad', 'toilet', 'lavabo', 'trap', 'plant', 'tv', 'kader'];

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
  return { floor: footprint(item, dims), y: [piece.lift, piece.lift + piece.h] };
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

// How far two turned rectangles are into each other; 0 or less when there is a line between them, along a side of one of the two.
function floorDepth(a, b) {
  let least = Infinity;
  for (const shape of [a, b]) {
    for (const i of [0, 1]) {
      const [dx, dz] = [shape[i + 1].x - shape[i].x, shape[i + 1].z - shape[i].z];
      const long = Math.hypot(dx, dz);
      const reach = (points) => points.map((p) => (p.x * dx + p.z * dz) / long);
      const [pa, pb] = [reach(a), reach(b)];
      least = Math.min(least, Math.max(...pa) - Math.min(...pb), Math.max(...pb) - Math.min(...pa));
      if (least <= 0) return least;
    }
  }
  return least;
}
const floorsOverlap = (a, b, slack = EPS) => floorDepth(a, b) > slack;
const deep = (a, b) => Math.min(a.y[1], b.y[1]) - Math.max(a.y[0], b.y[0]); // how far two blocks share the same height
const overlap = (a, b, slack = EPS) => deep(a, b) > Math.min(slack, TOUCH) && floorsOverlap(a.floor, b.floor, slack);
const tucked = (a, b) => (a.tucks && b.table) || (b.tucks && a.table); // a chair under a table
const within = (v, [lo, hi], slack = EPS) => v >= lo - slack && v <= hi + slack;
const ROUNDED = 0.01; // the planner rounds a scanned room to whole cm, so a piece against a wall may stick out a few mm

// Can this piece stand here: inside the room, under the ceiling, clear of the door, window and other pieces?
// A rug is flat: other pieces stand on it, and it may lie where the door swings.
// from: where the piece stood before. What a scanned one touched there does not hold it back; another one may not go deeper into it.
// touch: how far two pieces may be into each other.
export function canStand(layout, item, dims, from = null, touch = TOUCH) {
  const piece = shapeOf(item);
  if (!piece) return false;
  const { lift } = piece;
  if (lift < -EPS || lift + piece.h > dims.height + EPS) return false;
  if (piece.mount === 'floor') {
    const range = floorRange(piece, item.rot ?? 0, dims);
    const slack = item.scan ? ROUNDED : EPS;
    if (!within(item.x, range.x, slack) || !within(item.z, range.z, slack)) return false;
  } else if (!wallOf(dims, item.wall) || !within(item.along, alongRange(piece, item.wall, dims))) return false;
  const box = boxOf(item, dims);
  if (!insideOutline(box.floor, dims, item.scan ? ROUNDED : undefined)) return false;
  if (piece.flat) return true;
  const old = from ? boxOf(from, dims) : null;
  // Under a slope the lowest corner counts, but a scanned piece may stay as close to the roof as it was.
  const headroom = ({ floor, y }) => Math.min(...floor.map((spot) => heightAt(dims, spot))) - y[1];
  if (headroom(box) < Math.min(-EPS, from?.scan ? headroom(old) : 0)) return false;
  // What it touched before does not hold it back, unless it would sink into it from above.
  const blocks = (other, slack) => overlap(box, other, slack) && !(old && overlap(old, other) && deep(box, other) <= deep(old, other) + RESTS
    && (from.scan || floorDepth(box.floor, other.floor) <= floorDepth(old.floor, other.floor) + EPS));
  // A thin piece (a frame) gives less, or it would go right through.
  const give = (...shapes) => Math.max(Math.min(touch, TOUCH), Math.min(touch, ...shapes.flatMap(({ w, d }) => [w / 4, d / 4])));
  const near = Math.max(EPS, give(piece) - TOUCH);
  if ([...openingBoxes(dims), ...loftBoxes(dims)].some((other) => blocks(other, near))) return false;
  return layout.every((other) => {
    if (other.uid === item.uid) return true;
    const shape = shapeOf(other);
    return !shape || shape.flat || tucked(piece, shape) || !blocks(boxOf(other, dims), give(piece, shape));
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
      if (canStand(layout, item, dims, null, EPS)) return placed(item, dims);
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
    if (canStand(layout, item, dims, null, EPS)) return item;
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
const KEYS = ['wall', 'along', 'lift', 'x', 'z', 'rot', 'w', 'd', 'h'];
const same = (a, b) => KEYS.every((k) => a[k] === b[k] || Math.abs((a[k] ?? 0) - (b[k] ?? 0)) < EPS);

// --- Pieces on top of each other (feedback Ilian, 26 Dec) ---
const topOf = (item) => { const piece = shapeOf(item); return piece.lift + piece.h; };
const solid = (item) => shapeOf(item) && !shapeOf(item).flat;
const middleOf = ([a, , c]) => ({ x: (a.x + c.x) / 2, z: (a.z + c.z) / 2 });
// Is this spot above the block with these four corners?
function over([a, b, , d], { x, z }) {
  return [b, d].every((to) => {
    const [dx, dz] = [to.x - a.x, to.z - a.z];
    return within(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), [0, 1]);
  });
}
const beneath = (others, item, dims) => {
  const floor = footprint(item, dims);
  return others.filter((other) => other.uid !== item.uid && solid(other) && floorsOverlap(floor, footprint(other, dims), TOUCH));
};
const boardsUnder = (item, dims) => loftBoxes(dims).filter((board) => floorsOverlap(footprint(item, dims), board.floor, TOUCH)).map((board) => board.y[1]);
// The floor under a piece: of the room, or of the extra floor it is on.
const groundUnder = (item, dims, lift) => Math.max(0, ...boardsUnder(item, dims).filter((height) => height <= lift + RESTS));

// What stands on a piece, and what stands on that: it goes along with it.
function ridersOf(layout, item, dims) {
  if (!solid(item) || NO_TOP.includes(item.id)) return [];
  const floor = footprint(item, dims);
  const riders = layout.filter((other) => {
    const piece = other.uid !== item.uid && shapeOf(other);
    return piece && piece.mount === 'floor' && !piece.flat && Math.abs(piece.lift - topOf(item)) <= RESTS && over(floor, other);
  });
  return [...new Set([...riders, ...riders.flatMap((rider) => ridersOf(layout.filter((other) => other.uid !== item.uid), rider, dims))])];
}

// A piece that became smaller: what would stand next to it now moves in, as far as needed.
function keptOn(carrier, rider, turned) {
  const { w, d } = shapeOf(carrier);
  const [s, c] = [Math.sin(turned), Math.cos(turned)];
  const [dx, dz] = [rider.x - carrier.x, rider.z - carrier.z];
  const [across, deeper] = [dx * c - dz * s, dx * s + dz * c];
  if (Math.abs(across) <= w / 2 && Math.abs(deeper) <= d / 2) return {};
  const { w: rw, d: rd } = shapeOf(rider);
  const inside = (v, long, own) => { const reach = Math.max(0, long / 2 - own / 2); return Math.abs(v) <= long / 2 ? v : clamp(v, -reach, reach); };
  const [a, b] = [inside(across, w, rw), inside(deeper, d, rd)];
  return { x: mm(carrier.x + a * c + b * s), z: mm(carrier.z - a * s + b * c) };
}

// Puts a changed item in the layout, with all that stands on it; null when it cannot be there.
// along: false when it only gets another size; then what stands on it goes up or down, not sideways.
function put(layout, item, changed, dims, { along = true, touch } = {}) {
  const riders = ridersOf(layout, item, dims);
  if (!canStand(layout.filter((other) => !riders.includes(other)), changed, dims, item, touch)) return null;
  const now = placed(changed, dims);
  let next = replace(layout, item.uid, now);
  const angle = (one) => (one.wall ? wallTurn(wallOf(dims, one.wall)) : ((one.rot ?? 0) * Math.PI) / 180);
  const spin = along ? angle(now) - angle(item) : 0;
  const [s, c] = [Math.sin(spin), Math.cos(spin)];
  for (const [i, rider] of riders.entries()) {
    const moved = { ...rider, lift: mm(shapeOf(rider).lift + topOf(now) - topOf(item)) };
    if (along) {
      const [dx, dz] = [rider.x - item.x, rider.z - item.z];
      const rot = (((rider.rot ?? 0) + (spin * 180) / Math.PI) % 360 + 360) % 360;
      moved.rot = (rider.scan ? Math.round(rot) : Math.round(rot / 90) * 90) % 360;
      const range = floorRange(shapeOf(moved), moved.rot, dims);
      moved.x = clamp(mm(now.x + dx * c + dz * s), ...range.x);
      moved.z = clamp(mm(now.z - dx * s + dz * c), ...range.z);
    } else Object.assign(moved, keptOn(now, moved, angle(now)));
    const waiting = riders.slice(i + 1);
    if (!canStand(next.filter((other) => !waiting.includes(other)), moved, dims, rider)) return null;
    next = replace(next, rider.uid, moved);
  }
  return next;
}
// To a new spot with all that stands on it; what cannot come along comes down where it was.
function relocate(layout, item, moved, dims) {
  const next = put(layout, item, moved, dims);
  return next ?? settle(replace(layout, item.uid, moved), ridersOf(layout, item, dims), dims);
}
function settle(layout, riders, dims) {
  let next = layout;
  for (const rider of [...riders].sort((a, b) => shapeOf(a).lift - shapeOf(b).lift)) {
    const { lift } = shapeOf(rider);
    const tops = beneath(next, rider, dims).map(topOf).filter((top) => top <= lift + TOUCH);
    next = replace(next, rider.uid, { ...rider, lift: mm(Math.max(groundUnder(rider, dims, lift - 2 * RESTS), ...tops)) });
  }
  return next;
}
// Tries a changed item: the new layout, or the same layout when nothing changed or it does not fit there.
const attempt = (layout, item, changed, dims, how) => (same(item, changed) ? layout : put(layout, item, changed, dims, how) ?? layout);

// The heights at which a piece can stand on a spot, best first: where it hangs or the floor under it, then on top of
// what is there. Its middle has to be above the other one (or the other way round), so it never balances on an edge;
// what stood on top already may stick out until it is really off.
function heightsAt(others, item, spot, dims) {
  const { lift } = shapeOf(item);
  const there = { ...item, ...spot };
  const tops = (at) => beneath(others, at, dims).filter((other) => !NO_TOP.includes(other.id));
  const ground = groundUnder(item, dims, lift);
  const stands = lift - ground <= RESTS || tops(item).some((other) => Math.abs(topOf(other) - lift) <= RESTS);
  const middle = middleOf(footprint(there, dims));
  const on = tops(there).filter((other) => Math.abs(topOf(other) - lift) <= RESTS
    || (!GROUNDED.includes(item.id) && (over(footprint(other, dims), middle) || over(footprint(there, dims), middleOf(footprint(other, dims))))));
  return [...new Set([stands ? groundUnder(there, dims, lift) : lift, ...on.map(topOf).sort((a, b) => a - b)].map(mm))];
}
const lifted = (item, lift) => (lift === 0 && item.lift === undefined ? item : { ...item, lift });

const without = (layout, item, dims) => { const riders = ridersOf(layout, item, dims); return layout.filter((other) => other.uid !== item.uid && !riders.includes(other)); };

// --- Edges that click together (feedback Ilian, 26 Dec) ---
// The two edges of a straight piece along x or z; null when it stands slanted.
function edgesOf(item, dims) {
  const floor = footprint(item, dims);
  const slanted = Math.min(Math.abs(floor[1].x - floor[0].x), Math.abs(floor[1].z - floor[0].z)) > 0.001;
  return slanted ? null : ['x', 'z'].map((k) => [Math.min(...floor.map((p) => p[k])), Math.max(...floor.map((p) => p[k]))]);
}
const nearestShifts = (shifts) => [...new Set(shifts.filter((v) => Math.abs(v) <= CLICK + EPS).sort((a, b) => Math.abs(a) - Math.abs(b)))].slice(0, 3);
const edgeShifts = (mine, other) => mine.flatMap((edge) => other.map((line) => line - edge));

// How far a piece on this spot moves to click: against or in line with its neighbours, or against a wall.
function clicksFor(others, item, dims) {
  const mine = solid(item) && edgesOf(item, dims);
  if (!mine) return [[], []];
  const neighbours = others.filter(solid).map((other) => edgesOf(other, dims)).filter(Boolean);
  return [0, 1].map((k) => {
    const gap = (other) => Math.max(other[1 - k][0] - mine[1 - k][1], mine[1 - k][0] - other[1 - k][1]);
    const shifts = neighbours.filter((other) => gap(other) < 0.3).flatMap((other) => [
      ...edgeShifts(mine[k], other[k]),
      ...(gap(other) < 0 ? [(other[k][0] + other[k][1] - mine[k][0] - mine[k][1]) / 2] : []), // in the middle of it
    ]);
    for (const wall of wallsOf(dims)) {
      if (Math.abs(wall.normal[k]) < 0.999 || Math.abs(fromWall(wall, item).along) > wall.length / 2) continue;
      shifts.push([wall.x, wall.z][k] - mine[k][wall.normal[k] > 0 ? 0 : 1]);
    }
    return nearestShifts(shifts);
  });
}

// A floor piece to a spot: clicked to what is near, or else on the grid, on the floor or on top of what stands there.
function slide(layout, item, { x, z }, dims) {
  const riders = ridersOf(layout, item, dims);
  const others = layout.filter((other) => other.uid !== item.uid && !riders.includes(other));
  const range = floorRange(shapeOf(item), item.rot ?? 0, dims);
  const spot = { x: clamp(x, ...range.x), z: clamp(z, ...range.z) };
  const [dx, dz] = clicksFor(others, { ...item, ...spot }, dims);
  const xs = [...dx.map((v) => spot.x + v), clamp(snap(x), ...range.x)];
  const zs = [...dz.map((v) => spot.z + v), clamp(snap(z), ...range.z)];
  const places = xs.flatMap((a) => zs.map((b) => ({ x: mm(clamp(a, ...range.x)), z: mm(clamp(b, ...range.z)) })));
  const nowhere = Symbol('blocked');
  const tryAll = (touch) => {
    for (const rank of [0, 1, 2, 3]) {
      for (const place of places) {
        const height = heightsAt(others, item, place, dims)[rank];
        if (height === undefined) continue;
        const changed = lifted({ ...item, ...place }, height);
        if (same(item, changed)) return layout;
        const next = put(layout, item, changed, dims, { touch });
        if (next) return next;
      }
    }
    return nowhere;
  };
  for (const touch of [TOUCH, SQUEEZE]) {
    const next = tryAll(touch);
    if (next !== nowhere) return next;
  }
  // Something is in the way: the free spot closest to your finger. So it glides along it, and once you point past its
  // middle it stands at the other side (feedback Ilian, 1 Jan).
  const asked = places.at(-1);
  const far = (place) => Math.hypot(place.x - asked.x, place.z - asked.z);
  const half = floorSize(shapeOf(item), item.rot ?? 0).map((size) => size / 2);
  const blocks = [...others.filter(solid).map((other) => footprint(other, dims)), ...[...openingBoxes(dims), ...loftBoxes(dims)].map((box) => box.floor)];
  const edges = (k, i) => blocks.flatMap((floor) => [Math.min(...floor.map((p) => p[k])) - half[i], Math.max(...floor.map((p) => p[k])) + half[i]]);
  const walls = (k, i) => wallsOf(dims).filter((wall) => Math.abs(wall.normal[i]) > 0.999).map((wall) => wall[k] + wall.normal[i] * half[i]);
  const along = (k, i) => [...new Set([asked[k], item[k], ...edges(k, i), ...walls(k, i)].map((v) => mm(clamp(v, ...range[k]))))];
  const free = along('x', 0).flatMap((a) => along('z', 1).map((b) => ({ x: a, z: b }))).filter((place) => far(place) < far(item) - EPS).sort((a, b) => far(a) - far(b));
  for (const place of free) {
    for (const height of heightsAt(others, item, place, dims)) {
      const next = put(layout, item, lifted({ ...item, ...place }, height), dims);
      if (next) return next;
    }
  }
  return layout;
}

// The place along a wall for a wall piece: clicked to the edge of what stands or hangs near it, or on the grid.
function slideAlong(layout, item, wall, along, rest, dims) {
  const piece = shapeOf(item);
  const [lo, hi] = alongRange(piece, wall.id, dims);
  const lines = layout.filter((other) => other.uid !== item.uid && solid(other)).flatMap((other) => {
    const spots = footprint(other, dims).map((corner) => fromWall(wall, corner));
    if (Math.min(...spots.map((spot) => Math.abs(spot.into))) > 0.3) return [];
    return [Math.min(...spots.map((spot) => spot.along)), Math.max(...spots.map((spot) => spot.along))];
  });
  const clicks = nearestShifts(edgeShifts([along - piece.w / 2, along + piece.w / 2], lines)).map((v) => along + v);
  for (const touch of [TOUCH, SQUEEZE]) {
    for (const place of [...clicks, snap(along)]) {
      const changed = { ...item, ...rest, wall: wall.id, along: mm(clamp(place, lo, hi)) };
      if (same(item, { ...changed, x: item.x, z: item.z })) return layout;
      const next = put(layout, item, changed, dims, { touch });
      if (next) return next;
    }
  }
  // Something is in the way: the free spot on this wall closest to your finger, on either side of it.
  const asked = clamp(snap(along), lo, hi);
  const blocks = [...layout.filter((other) => other.uid !== item.uid && solid(other)).map((other) => footprint(other, dims)), ...openingBoxes(dims).map((box) => box.floor)];
  const free = blocks.flatMap((floor) => {
    const reach = floor.map((corner) => fromWall(wall, corner).along);
    return [Math.min(...reach) - piece.w / 2, Math.max(...reach) + piece.w / 2];
  }).map((place) => mm(clamp(place, lo, hi))).sort((a, b) => Math.abs(a - asked) - Math.abs(b - asked));
  for (const place of free) {
    if (item.wall === wall.id && Math.abs(place - asked) >= Math.abs(item.along - asked) - EPS) break;
    const next = put(layout, item, { ...item, ...rest, wall: wall.id, along: place }, dims);
    if (next) return next;
  }
  return layout;
}

// Drag to a point on the floor. A floor piece goes there; a wall piece goes to the nearest wall, at that spot
// along it. When nothing changes or it would not fit, the same layout comes back.
export function moveTo(layout, uid, { x, z }, dims) {
  const item = find(layout, uid);
  if (!item) return layout;
  if (shapeOf(item).mount === 'floor') return slide(layout, item, { x, z }, dims);
  // A scanned wall counts only where it stands: in an L its line runs on through the room.
  const distance = (wall) => (dims.outline ? distanceToWall(wall, { x, z }) : fromWall(wall, { x, z }).into);
  const wall = wallsOf(dims).reduce((best, w) => (distance(w) < distance(best) ? w : best));
  return slideAlong(layout, item, wall, fromWall(wall, { x, z }).along, {}, dims);
}

// The tops a dragged piece could go onto, the highest first: { top, holds(spot) }. The room looks there first, so a
// piece goes on top when you point at the top.
export function topsFor(layout, uid, dims) {
  const item = find(layout, uid);
  if (!item || !solid(item) || shapeOf(item).mount !== 'floor' || GROUNDED.includes(item.id)) return [];
  const riders = ridersOf(layout, item, dims);
  return layout.filter((other) => other.uid !== uid && !riders.includes(other) && solid(other) && !NO_TOP.includes(other.id))
    .map((other) => ({ top: topOf(other), holds: (spot) => over(footprint(other, dims), spot) }))
    .sort((a, b) => b.top - a.top);
}

// A frame or tv dragged over its own wall: to that spot and height, on the grid, under the ceiling.
export function moveOnWall(layout, uid, { along, lift }, dims) {
  const item = find(layout, uid);
  const piece = item && shapeOf(item);
  if (!piece || !onWall(piece)) return layout;
  const rest = piece.mount === 'freewall' ? { lift: clamp(snap(lift), ...liftRange(piece, dims)) } : {};
  return slideAlong(layout, item, wallOf(dims, item.wall), along, rest, dims);
}

// One press of a move button: a whole step, or as far as it can until it stands against something.
function step(layout, item, key, by, dims) {
  const to = (v) => ({ ...item, [key]: mm((item[key] ?? 0) + v) });
  const riders = ridersOf(layout, item, dims);
  const others = layout.filter((other) => other.uid !== item.uid && !riders.includes(other));
  for (let mms = Math.round(Math.abs(by) * 1000); mms > 0; mms -= 1) {
    const there = to((Math.sign(by) * mms) / 1000);
    // Never at its old height with nothing under it.
    const goals = shapeOf(item).mount === 'floor' ? heightsAt(others, item, there, dims).map((height) => lifted(there, height)) : [there];
    for (const goal of goals) {
      const next = put(layout, item, goal, dims, { touch: EPS });
      if (next) return next;
    }
  }
  return layout;
}

// One step to the left (-1) or right (+1): along the wall as seen from inside the room, or along x on the floor.
export function nudge(layout, uid, direction, dims) {
  const item = find(layout, uid);
  if (!item) return layout;
  if (shapeOf(item).mount === 'floor') return step(layout, item, 'x', direction * NUDGE, dims);
  return step(layout, item, 'along', direction * wallOf(dims, item.wall).right * NUDGE, dims);
}

// One step higher (+1) or lower (-1). Up it goes over what is in the way, down it stops on top of it.
export function raise(layout, uid, direction, dims) {
  const item = find(layout, uid);
  if (!item || !solid(item)) return layout;
  const { lift, h } = shapeOf(item);
  const tops = [...beneath(layout, item, dims).map(topOf), ...boardsUnder(item, dims)].sort((a, b) => a - b);
  const goals = direction > 0
    ? [lift + NUDGE, ...tops.filter((top) => top > lift + EPS), dims.height - h]
    : [Math.max(0, lift - NUDGE, ...tops.filter((top) => top <= lift + TOUCH))];
  for (const goal of goals.map(mm)) {
    if ((goal - lift) * direction < EPS) continue;
    const next = put(layout, item, { ...item, lift: goal }, dims);
    if (next) return next;
  }
  return layout;
}

// A floor piece one step to the back (-1) or the front (+1).
export function shift(layout, uid, direction, dims) {
  const item = find(layout, uid);
  if (!item || shapeOf(item).mount !== 'floor') return layout;
  return step(layout, item, 'z', direction * NUDGE, dims);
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
  const moved = firstFreeOnWall(without(layout, item, dims), item, walls, dims);
  return moved ? relocate(layout, item, moved, dims) : layout;
}

// To the first free spot on the chosen wall (frames and the tv keep their height). Floor pieces have no wall.
export function moveToWall(layout, uid, wall, dims) {
  const item = find(layout, uid);
  if (!item || !onWall(shapeOf(item)) || item.wall === wall || !wallOf(dims, wall)) return layout;
  const moved = firstFreeOnWall(without(layout, item, dims), item, [wall], dims);
  return moved ? relocate(layout, item, moved, dims) : layout;
}

// Another size: at the same spot when it fits, otherwise at the first free spot on the same wall or floor.
export function resize(layout, uid, size, dims) {
  const item = find(layout, uid);
  const piece = item && pieceOf(item.id);
  if (!piece || !piece.sizes[size] || (item.size === size && !item.w)) return layout;
  const { w, d, h, ...standard } = item; // a piece with its own measures takes a standard size
  const changed = { ...standard, size };
  const shape = shapeOf(changed);
  if (shape.mount === 'floor') {
    const range = floorRange(shape, changed.rot ?? 0, dims);
    const there = { ...changed, x: clamp(item.x, ...range.x), z: clamp(item.z, ...range.z) };
    const here = put(layout, item, there, dims, { along: false });
    if (here) return here;
    const spot = firstFreeOnFloor(without(layout, item, dims), changed, dims);
    return spot ? relocate(layout, item, spot, dims) : layout;
  }
  const there = { ...changed, along: clamp(item.along, ...alongRange(shape, item.wall, dims)) };
  if (item.lift !== undefined) there.lift = clamp(item.lift, ...liftRange(shape, dims));
  const here = put(layout, item, there, dims, { along: false });
  if (here) return here;
  const moved = firstFreeOnWall(without(layout, item, dims), there, [item.wall], dims);
  return moved ? relocate(layout, item, moved, dims) : layout;
}

// Its own width, depth or height in meters (feedback Ilian, 26 Dec). It grows from its middle, or away from the wall or
// the piece it stands against. A size that does not fit there changes nothing.
export function measure(layout, uid, asked, dims) {
  const item = find(layout, uid);
  const old = item && shapeOf(item);
  if (!old || !['w', 'd', 'h'].every((k) => asked[k] === undefined || (asked[k] >= 0.01 && asked[k] < 10))) return layout;
  const size = Object.fromEntries(['w', 'd', 'h'].map((k) => [k, mm(asked[k] ?? old[k])]));
  if (['w', 'd', 'h'].every((k) => size[k] === old[k])) return layout;
  const sized = { ...item, ...size };
  const [dw, dd] = [(size.w - old.w) / 2, (size.d - old.d) / 2];
  const spots = [];
  if (old.mount === 'floor') {
    const angle = ((item.rot ?? 0) * Math.PI) / 180;
    const [s, c] = [Math.sin(angle), Math.cos(angle)];
    const [a, b] = footprint(item, dims);
    const back = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    const againstWall = wallsOf(dims).some((wall) => distanceToWall(wall, back) < 0.08);
    const range = floorRange(shapeOf(sized), item.rot ?? 0, dims);
    if (range.x[0] > range.x[1] + EPS || range.z[0] > range.z[1] + EPS) return layout;
    for (const deeper of againstWall ? [dd, 0, -dd] : [0, dd, -dd]) {
      for (const wider of [0, dw, -dw]) spots.push({ x: clamp(mm(item.x + wider * c + deeper * s), ...range.x), z: clamp(mm(item.z - wider * s + deeper * c), ...range.z) });
    }
  } else {
    const [lo, hi] = alongRange(shapeOf(sized), item.wall, dims);
    if (lo > hi + EPS) return layout;
    for (const wider of [0, dw, -dw]) spots.push({ along: clamp(mm(item.along + wider), lo, hi) });
  }
  for (const spot of spots) {
    const next = put(layout, item, { ...sized, ...spot }, dims, { along: false });
    if (next) return next;
  }
  return layout;
}

// Another colour: from the piece's own list, or any other as a hex. Anything else changes nothing.
export function recolor(layout, uid, color) {
  const item = find(layout, uid);
  const piece = item && pieceOf(item.id);
  if (!piece?.colors?.length || !(HEX.test(color) || piece.colors.some((c) => c.id === color)) || item.color === color) return layout;
  return replace(layout, uid, { ...item, color });
}

// Takes a piece out; what stood on it comes down to what is under it.
export function removePiece(layout, uid, dims) {
  const item = find(layout, uid);
  const next = layout.filter((other) => other.uid !== uid);
  return item && dims ? settle(next, ridersOf(layout, item, dims), dims) : next;
}

// What the scan saw standing on another piece, exactly on top of it: a scan is a few centimeters off.
export function onTheirTops(pieces, dims) {
  const done = [];
  for (const item of [...pieces].sort((a, b) => a.lift - b.lift)) {
    const under = beneath(done, item, dims).filter((other) => !NO_TOP.includes(other.id) && over(footprint(other, dims), item) && Math.abs(topOf(other) - item.lift) <= RESTS);
    const near = under.sort((a, b) => Math.abs(topOf(a) - item.lift) - Math.abs(topOf(b) - item.lift))[0];
    done.push(item.lift > 0 && near ? { ...item, lift: mm(topOf(near)) } : item);
  }
  return pieces.map((item) => find(done, item.uid));
}

// As close as possible to the spot where you put it, inside a room of this size.
function clampedInto(item, piece, dims) {
  if (piece.mount === 'floor') {
    const range = floorRange(piece, item.rot ?? 0, dims);
    const moved = { ...item, x: clamp(item.x, ...range.x), z: clamp(item.z, ...range.z) };
    return item.lift === undefined ? moved : { ...moved, lift: clamp(item.lift, ...liftRange(piece, dims)) };
  }
  const moved = { ...item, along: clamp(item.along, ...alongRange(piece, item.wall, dims)) };
  if (item.lift !== undefined) moved.lift = clamp(item.lift, ...liftRange(piece, dims));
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

// The piece another one was put on, by where they both stood; in another room its wall may have moved since.
const poseTurn = (item, dims) => (item.wall ? wallTurn(wallOf(dims, item.wall)) : ((item.rot ?? 0) * Math.PI) / 180);
const carrierOf = (layout, rider, dims) => layout.find((other) => {
  if (other.uid === rider.uid || !solid(other) || NO_TOP.includes(other.id) || (other.wall && !wallOf(dims, other.wall))) return false;
  const { w, d } = shapeOf(other);
  return Math.abs(topOf(other) - shapeOf(rider).lift) <= RESTS && over(corners(other, w, d, poseTurn(other, dims)), rider);
});
// Where a piece goes when the one under it moved along with its wall; without that one it stands on the floor.
function alongWith(rider, carrier, standing, dims) {
  if (!carrier) return rider;
  const now = standing.get(carrier.uid);
  if (!now) return { ...rider, lift: 0 };
  const rise = topOf(now) - topOf(carrier);
  return now.x === carrier.x && now.z === carrier.z && !rise ? rider : { ...rider, x: mm(rider.x + now.x - carrier.x), z: mm(rider.z + now.z - carrier.z), lift: mm(rider.lift + rise) };
}

// The pieces as they stand in a room of this size (feedback 22 dec). "wished" holds where you put each piece and
// is never changed here, so a larger room brings everything back to exactly that spot. A piece that can stay
// where it is stays; a pushed one moves along with the wall, or to the nearest free spot; a piece that really
// does not fit is left out.
export function fitLayout(wished, dims) {
  const standing = new Map();
  const put = (item) => standing.set(item.uid, placed(item, dims));
  let pushed = [];
  // What the scan saw stands first; your own pieces make way for it. What stands on a piece comes after that piece.
  const here = wished.filter((item) => shapeOf(item) && belongsIn(item, dims.scan));
  const carriers = new Map(here.filter((item) => !item.scan && shapeOf(item).mount === 'floor' && shapeOf(item).lift > RESTS).map((item) => [item.uid, carrierOf(here, item, dims)]));
  const rank = (item) => (item.scan ? 0 : carriers.get(item.uid) ? 1 + shapeOf(item).lift : 1);
  const placePushed = () => {
    for (const { moved, piece } of pushed) {
      const others = [...standing.values()];
      const spot = canStand(others, moved, dims) ? moved : nearestFree(others, moved, piece, dims);
      if (spot) put(spot);
    }
    pushed = [];
  };
  for (const asked of [...here].sort((a, b) => rank(a) - rank(b))) {
    if (carriers.get(asked.uid)) placePushed();
    const wish = alongWith(asked, carriers.get(asked.uid), standing, dims);
    const piece = shapeOf(wish);
    if (wish.scan && standsScanned(wish, piece, dims)) {
      put(wish);
      continue;
    }
    const item = piece.mount === 'floor' ? wish : onWallHere(wish, dims);
    if ((item.lift === undefined ? piece.lift : 0) + piece.h > dims.height + EPS) continue; // the ceiling is too low
    const moved = clampedInto(item, piece, dims);
    const stays = ['x', 'z', 'along', 'lift'].every((k) => (piece.mount !== 'floor' && (k === 'x' || k === 'z')) || moved[k] === item[k]);
    if (stays && canStand([...standing.values()], moved, dims, null, SQUEEZE)) put(moved);
    else pushed.push({ moved, piece });
  }
  placePushed();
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
      const keys = item.wall ? ['wall', 'along', 'lift'] : ['x', 'z', 'lift'];
      const differs = (a, b) => keys.some((key) => a[key] !== b[key]);
      // Another size or a turn can shift a piece along the wall that pushed it: that is not moving it yourself.
      const reshaped = ['size', 'rot', 'w', 'd', 'h'].some((key) => old[key] !== now[key]);
      const movedByYou = differs(old, now) && !(reshaped && differs(item, old));
      const home = item.room === undefined ? {} : { room: item.room };
      return movedByYou ? { ...now, ...home } : { ...now, ...home, ...Object.fromEntries(SPOT.filter((key) => key in item).map((key) => [key, item[key]])) };
    });
  const added = after.filter((item) => !find(wished, item.uid));
  return [...kept, ...added.map((item) => (room === undefined || item.scan ? item : { ...item, room }))];
}

// The wall behind a tall scanned piece: it turns see-through when that wall stands between you and the room.
// tall: from which height it counts.
export function wallBehind(item, dims, tall = 1.2) {
  const piece = shapeOf(item);
  if (item.wall || !item.scan || piece.lift + piece.h < tall) return item.wall;
  const [a, b] = footprint(item, dims);
  const back = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  return wallsOf(dims).find((wall) => distanceToWall(wall, back) < 0.25)?.id;
}
