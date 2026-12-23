// The shape of a room, with or without a scan (feedback Ilian, 23 Dec). Pure logic, no DOM and no three.js.
// A scanned room is saved with the plan: { id, width, length, wall, height, corners: [[x, z]], openings } in meters.
// Seen from above x goes right and z goes down (to the front); wall i runs from corner i to the next corner.
// In the 3D room ("dims") the middle of the room is 0, 0 and the walls are called w0, w1, ...
const EPS = 1e-9;
const number = (v) => typeof v === 'number' && Number.isFinite(v);
const positive = (v) => number(v) && v > 0;
const mm = (v) => Math.round(v * 1000) / 1000;
const pairs = (list) => list.map((a, i) => [a, list[(i + 1) % list.length]]);
// Twice the area, positive when the inside is on the right hand of every wall.
const signedArea = (corners) => pairs(corners).reduce((sum, [a, b]) => sum + a[0] * b[1] - b[0] * a[1], 0);

function distanceTo([x, z], a, b) {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}

// A saved room, or null when something in it is broken: the planner then shows its normal room.
export function readRoom(room) {
  if (!room || typeof room !== 'object' || typeof room.id !== 'string') return null;
  const { id, width, length, wall, height, corners, openings } = room;
  if (![width, length, wall, height].every(positive)) return null;
  if (!Array.isArray(corners) || corners.length < 3 || corners.length > 60) return null;
  if (!corners.every((c) => Array.isArray(c) && c.length === 2 && c.every(number)) || signedArea(corners) < 0.5) return null;
  const good = (o) => o && ['door', 'window', 'opening'].includes(o.kind) && Number.isInteger(o.wall) && o.wall >= 0 && o.wall < corners.length && number(o.at) && positive(o.width) && number(o.bottom) && number(o.top) && o.top > o.bottom;
  return { id, width, length, wall, height, corners, openings: Array.isArray(openings) ? openings.filter(good) : [] };
}

// The answer of the app as a room to save. Doors and windows go to the wall they are closest to.
export function shapeFromScan(measured, id) {
  let corners = Array.isArray(measured?.corners) ? measured.corners : [];
  if (!corners.every((c) => Array.isArray(c) && c.length === 2 && c.every(number))) return null;
  corners = corners.map(([x, z]) => [mm(x), mm(z)]);
  if (corners.length && signedArea(corners) < 0) corners = [corners[1], corners[0], ...corners.slice(2).reverse()];
  const openings = (measured.openings ?? []).filter((o) => o && number(o.x) && number(o.y)).map(({ kind, x, y, width, bottom, top }) => {
    const walls = pairs(corners);
    const distances = walls.map(([a, b]) => distanceTo([x, y], a, b));
    const wall = distances.indexOf(Math.min(...distances));
    const [a, b] = walls[wall] ?? [[0, 0], [1, 0]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const at = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / length;
    return { kind, wall, at: mm(at), width: mm(width), bottom: mm(Math.max(0, bottom)), top: mm(top) };
  });
  const { width, length, wall, height } = measured;
  return readRoom({ id, width, length, wall, height, corners, openings });
}

// The two sizes of the planner in cm: the longest wall and the height, or the width and the length of the floor.
export const scannedSizes = (room, second) => (second === 'hoogte' ? [room.wall, room.height] : [room.width, room.length]).map((m) => Math.round(m * 100));

// The room in the sizes of the planner: a floor job stretches the floor, a wall job the measured wall and the height.
export function scaledRoom(room, { width, second, isFloor }) {
  const sx = width / 100 / (isFloor ? room.width : room.wall);
  const sz = isFloor ? second / 100 / room.length : 1;
  const height = isFloor ? room.height : second / 100;
  const spots = room.corners.map(([x, z]) => [x * sx, z * sz]);
  const [xs, zs] = [spots.map(([x]) => x), spots.map(([, z]) => z)];
  const [left, right, back, front] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const outline = spots.map(([x, z]) => ({ x: mm(x - (left + right) / 2), z: mm(z - (back + front) / 2) }));
  const lengths = (list) => pairs(list).map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
  const [before, now] = [lengths(room.corners), lengths(spots)];
  const openings = room.openings.map(({ kind, wall, at, width: wide, bottom, top }) => {
    const long = now[wall];
    const w = Math.min(wide, long);
    const high = Math.min(top, height);
    const reach = (long - w) / 2;
    return { kind, wall: `w${wall}`, center: Math.max(-reach, Math.min(reach, (at * long) / before[wall] - long / 2)), width: w, bottom: Math.min(bottom, high - 0.1), top: high };
  });
  return { width: mm(right - left), height, depth: mm(front - back), outline, openings, scan: room.id };
}

// Every wall with its middle, the direction along it, the direction into the room and its length.
// right: +1 when a larger "along" is to the right, as seen from inside the room.
const cache = new WeakMap();
export function wallsOf(dims) {
  const { width: W, depth: D, outline } = dims;
  if (!outline) {
    return [
      { id: 'back', x: 0, z: -D / 2, along: [1, 0], normal: [0, 1], length: W, right: 1 },
      { id: 'left', x: -W / 2, z: 0, along: [0, 1], normal: [1, 0], length: D, right: -1 },
      { id: 'right', x: W / 2, z: 0, along: [0, 1], normal: [-1, 0], length: D, right: 1 },
      { id: 'front', x: 0, z: D / 2, along: [1, 0], normal: [0, -1], length: W, right: -1 },
    ];
  }
  if (!cache.has(outline)) {
    cache.set(outline, pairs(outline).map(([a, b], i) => {
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      const along = [(b.x - a.x) / length, (b.z - a.z) / length];
      return { id: `w${i}`, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, along, normal: [-along[1], along[0]], length, right: 1 };
    }));
  }
  return cache.get(outline);
}

// How a piece turns (around the vertical, in radians) to stand with its back against this wall.
export const wallTurn = ({ normal }) => Math.atan2(normal[0], normal[1]);
// Distance into the room from the line of a wall, and the place along it (0 is its middle).
export const fromWall = (wall, { x, z }) => ({
  into: (x - wall.x) * wall.normal[0] + (z - wall.z) * wall.normal[1],
  along: (x - wall.x) * wall.along[0] + (z - wall.z) * wall.along[1],
});
export function distanceToWall(wall, point) {
  const { into, along } = fromWall(wall, point);
  return Math.hypot(into, Math.max(0, Math.abs(along) - wall.length / 2));
}

export function pointInside({ x, z }, outline) {
  let inside = false;
  for (const [a, b] of pairs(outline)) {
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

// Is this whole shape on the floor? slack: how far (m) it may stick out, because a scan is not exact.
export function insideOutline(points, { outline }, slack = 1e-6) {
  if (!outline) return true;
  const middle = { x: points.reduce((s, p) => s + p.x, 0) / points.length, z: points.reduce((s, p) => s + p.z, 0) / points.length };
  const pulled = points.map(({ x, z }) => ({
    x: x - Math.sign(x - middle.x) * Math.min(slack, Math.abs(x - middle.x)),
    z: z - Math.sign(z - middle.z) * Math.min(slack, Math.abs(z - middle.z)),
  }));
  if (!pulled.every((p) => pointInside(p, outline))) return false;
  const side = (a, b, p) => (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
  const cross = ([a, b], [c, d]) => side(a, b, c) * side(a, b, d) < -EPS * EPS && side(c, d, a) * side(c, d, b) < -EPS * EPS;
  return points.length < 2 || !pairs(pulled).some((edge) => pairs(outline).some((wall) => cross(edge, wall)));
}

// The spot with the most room around it (for the lamp), the middle of the room when that is just as good.
export function middleOf(dims) {
  if (!dims.outline) return { x: 0, z: 0 };
  const walls = wallsOf(dims);
  const STEPS = 20;
  let best = { score: -Infinity };
  for (let i = 0; i <= STEPS; i += 1) {
    for (let k = 0; k <= STEPS; k += 1) {
      const point = { x: (i / STEPS - 0.5) * dims.width, z: (k / STEPS - 0.5) * dims.depth };
      if (!pointInside(point, dims.outline)) continue;
      const score = Math.min(...walls.map((wall) => distanceToWall(wall, point))) - 0.05 * Math.hypot(point.x, point.z);
      if (score > best.score) best = { score, ...point };
    }
  }
  return { x: best.x ?? 0, z: best.z ?? 0 };
}
