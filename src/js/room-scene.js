// Pure logic for the room, shared by the CSS room and the WebGL room (plan-3d-kamer.md, step 1).
// No DOM and no three.js here, so it can be tested in Node.
import { wantedWords } from './planner-logic.js';
import { scaledRoom, wallsOf, roofFaces, upstairsOf, roomReach } from './room-shape.js';

// Reference sizes in meters: a wall job has a fixed room depth, a floor job a fixed ceiling height.
export const WALL_JOB = { width: 6, depth: 3.4, height: 4 };
export const FLOOR_JOB = { width: 6, depth: 5, height: 2.6 };

// size: width and second side in cm (wall height, or floor length when isFloor). room: the shape from a scan.
export function roomDimensions({ width, second, isFloor }, room = null) {
  if (room) return scaledRoom(room, { width, second, isFloor });
  const w = width / 100;
  const s = second / 100;
  return isFloor ? { width: w, height: FLOOR_JOB.height, depth: s } : { width: w, height: s, depth: WALL_JOB.depth };
}

// Each wall's position relative to the room centre (x, z). A wall whose inner side points at the
// viewer after turning by yaw degrees is hidden, so you always look into the room.
const WALL_SIDES = { front: [0, 1], back: [0, -1], left: [-1, 0], right: [1, 0] };
export function hiddenWalls(yaw) {
  const radians = (yaw * Math.PI) / 180;
  return Object.entries(WALL_SIDES)
    .filter(([, [x, z]]) => z * Math.cos(radians) - x * Math.sin(radians) > 1e-9)
    .map(([name]) => name);
}

// What the job changes in the room: all four walls, the floor and an optional shelf.
// finish: the answer of step 4; paint can be matt, satin, high gloss, lime paint or a concrete look, tiles have a colour for the joints.
// People may also type their own answer ("zwarte voegen"), so the word itself counts.
const FINISHES = ['zijdeglans', 'hoogglans', 'kalkverf', 'betonlook', 'mat', 'wit', 'grijs', 'zwart'];
export const finishOf = (answer) => FINISHES.find((name) => new RegExp(`\\b${name}`, 'i').test(wantedWords(answer))) ?? '';
const PAINT_FINISHES = ['zijdeglans', 'hoogglans', 'kalkverf', 'betonlook'];
const GROUTS = ['wit', 'grijs', 'zwart'];
export function surfacesFor({ projectId, paintHex = null, pattern = 'recht', finish = '' }) {
  const chosen = finishOf(finish);
  const walls = () => {
    if (projectId === 'muur-schilderen' && paintHex) return { kind: 'paint', color: paintHex, finish: PAINT_FINISHES.includes(chosen) ? chosen : 'mat' };
    if (projectId === 'badkamer-betegelen') return { kind: 'tiles', grout: GROUTS.includes(chosen) ? chosen : 'grijs' };
    return { kind: 'wall' };
  };
  return {
    walls: walls(),
    floor: projectId === 'laminaat-leggen' ? { kind: 'planks', pattern: pattern === 'visgraat' ? 'visgraat' : 'recht' } : { kind: 'floor' },
    shelf: projectId === 'rek-ophangen',
  };
}

// Planks for a square, repeating texture of `cells` x `cells` grid cells; a plank is 1 x PLANK_LENGTH cells.
// A plank may stick out past the right or bottom edge: the drawing repeats it on the other side.
const PLANK_LENGTH = 4;
export function plankRects(pattern, cells) {
  const rects = [];
  if (pattern === 'visgraat') {
    // A staircase of alternately horizontal and vertical planks. Positions wrap around, so with `cells` a
    // multiple of 2 x PLANK_LENGTH the texture repeats without seams; it is turned by 45 degrees when drawn.
    const wrap = (n) => ((n % cells) + cells) % cells;
    for (let k = 0; k < cells; k += 1) {
      for (let shift = 0; shift < cells; shift += 2 * PLANK_LENGTH) {
        const tone = (k * 7 + shift) % 3;
        rects.push({ x: wrap(k + shift), y: k, w: PLANK_LENGTH, h: 1, tone });
        rects.push({ x: wrap(k + shift + PLANK_LENGTH), y: wrap(k - PLANK_LENGTH + 1), w: 1, h: PLANK_LENGTH, tone: (tone + 1) % 3 });
      }
    }
    return rects;
  }
  // Straight: rows of planks, each row shifted so joints do not line up.
  for (let y = 0; y < cells; y += 1) {
    const offset = (y * 3) % PLANK_LENGTH;
    for (let x = offset; x < cells + offset; x += PLANK_LENGTH) rects.push({ x: x % cells, y, w: PLANK_LENGTH, h: 1, tone: (x + y * 5) % 3 });
  }
  return rects;
}

// The WebGL room is on by default (Ilian, 20 dec), never without WebGL or with reduced motion.
// ?kamer=css asks for the CSS room on purpose. hasWebgl may be a function: it is then only called when the
// WebGL room is still wanted, because probing makes a WebGL context.
export function wantsWebglRoom({ search = '', hasWebgl = false, reducedMotion = false }) {
  if (new URLSearchParams(search).get('kamer') === 'css' || reducedMotion) return false;
  return Boolean(typeof hasWebgl === 'function' ? hasWebgl() : hasWebgl);
}

// Turning the WebGL room freely (feedback 20 dec).
// Inward normal of each face, in room coordinates (x right, y up, z towards you); the room centre is the origin.
const FACE_NORMALS = { back: [0, 0, 1], front: [0, 0, -1], left: [1, 0, 0], right: [-1, 0, 0], floor: [0, 1, 0], ceiling: [0, -1, 0] };
const halfAlong = ([x, y], { width, height, depth }) => (x ? width : y ? height : depth) / 2;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Where the room turns around (feedback Ilian, 24 Dec): its middle, or the middle of the piece you chose.
export const turnCentre = ({ height }, piece) => (piece ? [piece.x, piece.bottom + piece.h / 2, piece.z] : [0, height / 2, 0]);

// The outer spots [height, forward] of the room around that centre, the same however you turn it.
export function spanSpots(dims, [x, y, z]) {
  const reach = roomReach(dims) + Math.hypot(x, z);
  return [-y, dims.height - y].flatMap((height) => [-reach, reach].map((forward) => [height, forward]));
}

// rotate turns a room vector to the screen; the camera looks from (0, 0, distance) at the centre (a spot in the room,
// with y from the floor up).
// A face is hidden when the camera is on its outer side, so you always look into the room.
export function hiddenFaces(rotate, dims, distance, centre = turnCentre(dims)) {
  const upper = upstairsOf(dims);
  const faces = Object.entries(FACE_NORMALS).map(([name, normal]) => [name, normal, normal.map((c) => -c * halfAlong(normal, dims))]);
  const scanned = dims.outline && [...wallsOf(dims), ...upper.walls].map(({ id, normal: [x, z], ...wall }) => [id, [x, 0, z], [wall.x, 0, wall.z]]);
  // The middle of the room lies halfway its height, and so do the places of the sides of a sloping roof.
  const roof = [...roofFaces(dims), ...(dims.roof?.length ? upper.faces : [])].map(({ id, normal, middle: [x, y, z] }) => [id, normal, [x, y - dims.height / 2, z]]);
  const level = faces.filter(([name]) => name === 'floor' || (name === 'ceiling' && !roof.length));
  return (scanned ? [...level, ...scanned, ...roof] : faces)
    .filter(([, normal, middle]) => {
      const n = rotate(normal);
      const p = rotate([middle[0] - centre[0], middle[1] - (centre[1] - dims.height / 2), middle[2] - centre[2]]);
      return dot([-p[0], -p[1], distance - p[2]], n) < -1e-9;
    })
    .map(([name]) => name);
}

const DRAG_DEG_PER_PX = 0.35;
const KEY_STEP = 15;

// The floor always stays level (feedback 20 dec): the room turns around its own vertical axis (yaw) and
// you look at it from higher or lower (tilt), never rolled. Returns a function that turns a room vector
// to the screen: first the yaw around y, then the tilt around the screen's x axis.
export function orientation(yawDegrees, tiltDegrees) {
  const [ys, yc] = [Math.sin(yawDegrees * (Math.PI / 180)), Math.cos(yawDegrees * (Math.PI / 180))];
  const [ts, tc] = [Math.sin(tiltDegrees * (Math.PI / 180)), Math.cos(tiltDegrees * (Math.PI / 180))];
  return ([x, y, z]) => {
    const [x1, z1] = [x * yc + z * ys, -x * ys + z * yc];
    return [x1, y * tc - z1 * ts, y * ts + z1 * tc];
  };
}

// From straight down on the floor (90) to straight up at the ceiling (-90); further would turn it upside down.
export const clampTilt = (degrees) => Math.max(-90, Math.min(90, degrees));

// Degrees for a drag of dx, dy pixels: sideways turns around the vertical axis, up or down tilts.
export function dragAngles(dx, dy) {
  return { yaw: dx * DRAG_DEG_PER_PX, tilt: dy * DRAG_DEG_PER_PX };
}

// Up and down tilt; left and right stay with the panel (yaw). Keys with Alt, Ctrl or Cmd are shortcuts.
export function keyAngles({ key, altKey = false, ctrlKey = false, metaKey = false }) {
  if (altKey || ctrlKey || metaKey) return null;
  if (key === 'ArrowUp') return { yaw: 0, tilt: -KEY_STEP };
  if (key === 'ArrowDown') return { yaw: 0, tilt: KEY_STEP };
  return null;
}

// Zoom (feedback 20 dec): above 1 the camera comes closer, below 1 it moves away.
export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 2.5;
export const START_ZOOM = 0.85; // a little farther away than before: the room looked too big
export const ZOOM_STEP = 1.25; // one press of a zoom button or the + key
export const clampZoom = (zoom) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom));

// Two fingers on a phone: moving up (negative dy, in pixels) zooms in, down zooms out.
export const swipeZoomFactor = (dy) => Math.exp(-dy * 0.006);

// Trackpad: two fingers up give a positive deltaY with natural scrolling (macOS) and zoom in.
// A pinch arrives as a wheel event with ctrlKey; spreading gives a negative deltaY and zooms in.
// Some browsers (Firefox) count the wheel in lines instead of pixels (deltaMode 1): about 16 pixels a line.
const LINE_PX = 16;
export function wheelZoomFactor({ deltaY, deltaMode = 0, ctrlKey = false }) {
  const pixels = deltaMode === 1 ? deltaY * LINE_PX : deltaY;
  return ctrlKey ? Math.exp(-pixels * 0.01) : Math.exp(pixels * 0.003);
}

// + (or = on the same key) zooms in, - zooms out; with Ctrl, Alt or Cmd the browser keeps its own zoom.
export function keyZoomFactor({ key, altKey = false, ctrlKey = false, metaKey = false }) {
  if (altKey || ctrlKey || metaKey) return null;
  if (key === '+' || key === '=') return ZOOM_STEP;
  if (key === '-') return 1 / ZOOM_STEP;
  return null;
}
