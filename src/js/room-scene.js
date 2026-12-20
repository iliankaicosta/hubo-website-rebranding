// Pure logic for the room, shared by the CSS room and the WebGL room (plan-3d-kamer.md, step 1).
// No DOM and no three.js here, so it can be tested in Node.

// Reference sizes in meters: a wall job has a fixed room depth, a floor job a fixed ceiling height.
export const WALL_JOB = { width: 6, depth: 3.4, height: 4 };
export const FLOOR_JOB = { width: 6, depth: 5, height: 2.6 };

// size: width and second side in cm (wall height, or floor length when isFloor).
export function roomDimensions({ width, second, isFloor }) {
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

// What the job changes in the room: the back wall, the floor and an optional shelf.
export function surfacesFor({ projectId, paintHex = null, pattern = 'recht' }) {
  return {
    back: projectId === 'muur-schilderen' && paintHex ? { kind: 'paint', color: paintHex } : projectId === 'badkamer-betegelen' ? { kind: 'tiles' } : { kind: 'wall' },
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

// The WebGL room is a test for now: only with ?kamer=3d, and never without WebGL or with reduced motion.
// hasWebgl may be a function: it is then only called when the switch is on, because probing makes a WebGL context.
export function wantsWebglRoom({ search = '', hasWebgl = false, reducedMotion = false }) {
  if (new URLSearchParams(search).get('kamer') !== '3d' || reducedMotion) return false;
  return Boolean(typeof hasWebgl === 'function' ? hasWebgl() : hasWebgl);
}

// Free turning (feedback 20 dec): the WebGL room turns around the x, y and z axes of the screen.
// Inward normal of each face, in room coordinates (x right, y up, z towards you); the room centre is the origin.
const FACE_NORMALS = { back: [0, 0, 1], front: [0, 0, -1], left: [1, 0, 0], right: [-1, 0, 0], floor: [0, 1, 0], ceiling: [0, -1, 0] };
const halfAlong = ([x, y], { width, height, depth }) => (x ? width : y ? height : depth) / 2;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// rotate turns a room vector to the screen; the camera looks from (0, 0, distance) at the centre.
// A face is hidden when the camera is on its outer side, so you always look into the room.
export function hiddenFaces(rotate, dims, distance) {
  return Object.entries(FACE_NORMALS)
    .filter(([, normal]) => {
      const n = rotate(normal);
      const half = halfAlong(normal, dims);
      const p = rotate(normal.map((c) => -c * half));
      return dot([-p[0], -p[1], distance - p[2]], n) < -1e-9;
    })
    .map(([name]) => name);
}

const DRAG_DEG_PER_PX = 0.35;
const KEY_STEP = 15;

// Degrees around each screen axis for a drag of dx, dy pixels; with roll (Shift) sideways dragging rolls.
export function dragAngles(dx, dy, { roll = false } = {}) {
  if (roll) return { x: 0, y: 0, z: -dx * DRAG_DEG_PER_PX };
  return { x: dy * DRAG_DEG_PER_PX, y: dx * DRAG_DEG_PER_PX, z: 0 };
}

// Up and down tilt (x), Shift with left or right rolls (z). Plain left and right stay with the panel (y).
export function keyAngles({ key, shiftKey = false, altKey = false, ctrlKey = false, metaKey = false }) {
  if (altKey || ctrlKey || metaKey) return null; // browser and system shortcuts
  if (key === 'ArrowUp') return { x: -KEY_STEP, y: 0, z: 0 };
  if (key === 'ArrowDown') return { x: KEY_STEP, y: 0, z: 0 };
  if (shiftKey && key === 'ArrowLeft') return { x: 0, y: 0, z: KEY_STEP };
  if (shiftKey && key === 'ArrowRight') return { x: 0, y: 0, z: -KEY_STEP };
  return null;
}
