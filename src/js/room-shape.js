// The shape of a room, with or without a scan (feedback Ilian, 23 Dec). Pure logic, no DOM and no three.js.
// A scanned room is saved with the plan: { id, width, length, wall, height, corners: [[x, z]], openings } in meters.
// Seen from above x goes right and z goes down (to the front); wall i runs from corner i to the next corner.
// Under a sloping roof (feedback Ilian, 24 Dec) it also has roof: [[a, b, c]], planes at height a*x + b*z + c above the
// floor (the lowest one counts; a side with a bend is a list of planes, of which the highest counts), lofts: extra floors [{ x, z, width, depth, height }] with x, z the back left corner,
// and skylights: windows in the slope [{ x, z, width, long }] by their middle. A room without a roof lacks these.
// A floor may run on past the walls (upstairsOf). raw: the number of the scan in the app, to share it later.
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
  const raw = typeof room.raw === 'string' && /^[\w-]{1,64}$/.test(room.raw) ? { raw: room.raw } : {};
  return { id, width, length, wall, height, corners, openings: Array.isArray(openings) ? openings.filter(good) : [], ...readRoof(room), ...raw };
}

const goodPlane = (plane) => Array.isArray(plane) && plane.length === 3 && plane.every(number);
const goodSide = (side) => goodPlane(side) || (Array.isArray(side) && side.length > 0 && side.length <= 6 && side.every(goodPlane));
const goodLoft = (l) => l && [l.x, l.z].every(number) && [l.width, l.depth, l.height].every(positive);
const goodSkylight = (s) => s && [s.x, s.z].every(number) && [s.width, s.long].every(positive);
const all = (list, good) => Array.isArray(list) && list.length > 0 && list.length <= 12 && list.every(good);
function readRoof(room) {
  const parts = { roof: goodSide, lofts: goodLoft, skylights: goodSkylight };
  // A broken floor or window is left out on its own; a roof without one of its sides would be another roof.
  const kept = { ...room, ...Object.fromEntries(['lofts', 'skylights'].map((key) => [key, Array.isArray(room[key]) ? room[key].filter(parts[key]) : []])) };
  const read = Object.fromEntries(Object.entries(parts).filter(([key, good]) => all(kept[key], good)).map(([key]) => [key, kept[key]]));
  const { main, wallShare, corners } = room;
  const measured = read.roof && positive(wallShare) && wallShare <= 1 && Number.isInteger(main) && main >= 0 && main < corners.length;
  return { ...read, ...(measured && { main, wallShare }) };
}

const IN_THE_ROOF = 0.35; // a window this far (m) from every wall is a roof window
const onPlane = ([a, b, c], x, z) => a * x + b * z + c;
// The planes of one side of the roof: one, or more when it has a bend.
export const planesOf = (side) => (Array.isArray(side[0]) ? side : [side]);
const sideAt = (side, x, z) => Math.max(...planesOf(side).map((plane) => onPlane(plane, x, z)));
const planesAt = (roof, x, z) => Math.min(...roof.map((side) => sideAt(side, x, z)));
// Changes every plane and keeps which side it belongs to.
export const mapRoof = (roof, change) => roof.map((side) => (Array.isArray(side[0]) ? side.map(change) : change(side)));

// The answer of the app as a room to save. Doors and windows go to the wall they are closest to.
export function shapeFromScan(measured, id) {
  let corners = Array.isArray(measured?.corners) ? measured.corners : [];
  if (!corners.every((c) => Array.isArray(c) && c.length === 2 && c.every(number))) return null;
  corners = corners.map(([x, z]) => [mm(x), mm(z)]);
  if (corners.length && signedArea(corners) < 0) corners = [corners[1], corners[0], ...corners.slice(2).reverse()];
  const roof = all(measured.roof, goodSide) ? measured.roof : null;
  const { width, length, wall, height } = measured;
  const skylights = [];
  const openings = [];
  for (const { kind, x, y, width: wide, bottom, top } of (measured.openings ?? []).filter((o) => o && number(o.x) && number(o.y))) {
    const walls = pairs(corners);
    const distances = walls.map(([a, b]) => distanceTo([x, y], a, b));
    const nearest = distances.indexOf(Math.min(...distances));
    const [a, b] = walls[nearest] ?? [[0, 0], [1, 0]];
    if (roof && kind === 'window' && (distances[nearest] > IN_THE_ROOF || (bottom + top) / 2 > planesAt(roof, x, y))) {
      skylights.push({ x: mm(x), z: mm(y), width: mm(wide), long: mm(top - bottom) });
      continue;
    }
    const at = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
    openings.push({ kind, wall: nearest, at: mm(at), width: mm(wide), bottom: mm(Math.max(0, bottom)), top: mm(top) });
  }
  // Those the app found itself, by the frame around the glass (Skylight.swift).
  for (const s of roof && Array.isArray(measured.skylights) ? measured.skylights : []) {
    if (s && [s.x, s.y, s.width, s.length].every(number)) skylights.push({ x: mm(s.x), z: mm(s.y), width: mm(s.width), long: mm(s.length) });
  }
  const lofts = (Array.isArray(measured.lofts) ? measured.lofts : []).map((l) => l && { x: l.x, z: l.y, width: l.width, depth: l.length, height: l.height });
  return withMainWall(readRoom({ id, width, length, wall, height, corners, openings, roof, lofts, skylights, raw: measured.raw }));
}

// Do two walls of this outline cross each other?
export function crossesItself(corners) {
  const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const walls = pairs(corners);
  return walls.some(([a, b], i) => walls.some(([c, d], k) => k > i && side(a, b, c) * side(a, b, d) < -EPS && side(c, d, a) * side(c, d, b) < -EPS));
}

export function withMainWall(room) {
  // Under a slope the longest wall can be very low: a wall job is about the wall with the most surface.
  // main: the number of that wall, wallShare: which part of the rectangle "wall x height" that wall really fills.
  if (!room?.roof) return room;
  const dims = scaledRoom(room, { width: room.width * 100, second: room.length * 100, isFloor: true });
  const main = mainWall(dims);
  return { ...room, main: wallsOf(dims).indexOf(main), wall: main.length, wallShare: Math.min(1, wallArea(dims, main) / (main.length * room.height)) };
}

// The two sizes of the planner in cm: the longest wall and the height, or the width and the length of the floor.
export const scannedSizes = (room, second) => (second === 'hoogte' ? [room.wall, room.height] : [room.width, room.length]).map((m) => Math.round(m * 100));

// The room in the sizes of the planner: a floor job stretches the floor, a wall job the measured wall and the height.
export function scaledRoom(room, { width, second, isFloor }) {
  // The measured wall may run from back to front (an end wall under a roof): then the depth grows with the width field.
  const [from, to] = pairs(room.corners)[room.main ?? 0];
  const sideways = Math.abs(to[0] - from[0]) >= Math.abs(to[1] - from[1]);
  const stretch = width / 100 / room.wall;
  const sx = isFloor ? width / 100 / room.width : sideways ? stretch : 1;
  const sz = isFloor ? second / 100 / room.length : sideways ? 1 : stretch;
  const height = isFloor ? room.height : second / 100;
  const spots = room.corners.map(([x, z]) => [x * sx, z * sz]);
  const [xs, zs] = [spots.map(([x]) => x), spots.map(([, z]) => z)];
  const [left, right, back, front] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const outline = spots.map(([x, z]) => ({ x: mm(x - (left + right) / 2), z: mm(z - (back + front) / 2) }));
  const lengths = (list) => pairs(list).map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]));
  const [before, now] = [lengths(room.corners), lengths(spots)];
  const openings = room.openings.map(({ kind, look, wall, at, width: wide, bottom, top }) => {
    const long = now[wall];
    const w = Math.min(wide, long);
    const high = Math.min(top, height);
    const reach = (long - w) / 2;
    return { kind, wall: `w${wall}`, center: Math.max(-reach, Math.min(reach, (at * long) / before[wall] - long / 2)), width: w, bottom: Math.min(bottom, high - 0.1), top: high, ...(look && { look }) };
  });
  const dims = { width: mm(right - left), height, depth: mm(front - back), outline, openings, scan: room.id };
  if (!room.roof && !room.lofts) return dims;
  const sy = height / room.height;
  const [mx, mz] = [(left + right) / 2, (back + front) / 2];
  const roof = mapRoof(room.roof ?? [], ([a, b, c]) => {
    const [p, q] = [(a * sy) / sx, (b * sy) / sz];
    return [p, q, c * sy + p * mx + q * mz];
  });
  const lofts = (room.lofts ?? []).map((l) => ({ x: mm((l.x + l.width / 2) * sx - mx), z: mm((l.z + l.depth / 2) * sz - mz), width: mm(l.width * sx), depth: mm(l.depth * sz), height: mm(l.height * sy) }));
  const skylights = (room.skylights ?? []).map((s) => ({ x: mm(s.x * sx - mx), z: mm(s.z * sz - mz), width: s.width, long: s.long }));
  return { ...dims, roof, lofts, skylights, main: room.main, openings: openings.map((o) => underRoof(o, { ...dims, roof })).filter(Boolean) };
}

// How high the room is at this spot, between the floor and the highest point.
export const heightAt = ({ height, roof }, { x, z }) => (roof?.length ? Math.max(0, Math.min(height, planesAt(roof, x, z))) : height);

const spotOn = (wall, along) => ({ x: wall.x + wall.along[0] * along, z: wall.z + wall.along[1] * along });

// The upper edge of a wall as [along, height], from its first to its last corner: under a pointed roof it has a point.
// floor: nothing lies lower than this (a wall that stands on an extra floor).
export function wallTop(dims, wall, floor = 0) {
  const half = wall.length / 2;
  // Every plane is a straight line on the wall; the edge can only bend where two of them cross.
  const lines = [[0, floor], [0, dims.height], ...(dims.roof ?? []).flatMap(planesOf).map(([a, b, c]) => [a * wall.along[0] + b * wall.along[1], a * wall.x + b * wall.z + c])];
  const bends = lines.flatMap(([p, q], i) => lines.slice(i + 1).map(([r, s]) => (s - q) / (p - r))).filter((t) => t > -half + EPS && t < half - EPS);
  const ordered = bends.sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - all[i - 1] > 1e-6);
  const edge = [-half, ...ordered, half].map((t) => [t, Math.max(floor, heightAt(dims, spotOn(wall, t)))]);
  return edge.filter(([t, y], i) => {
    if (i === 0 || i === edge.length - 1) return true;
    const [[t0, y0], [t1, y1]] = [edge[i - 1], edge[i + 1]];
    return Math.abs(y0 + ((y1 - y0) * (t - t0)) / (t1 - t0) - y) > 1e-6;
  });
}

const wallArea = (dims, wall) => pairs(wallEdge(dims, wall)).slice(0, -1).reduce((sum, [[t0, y0], [t1, y1]]) => sum + ((t1 - t0) * (y0 + y1)) / 2, 0);
// The wall a wall job is about: the longest one (always the first), or under a roof the one with the most surface.
export function mainWall(dims) {
  const walls = wallsOf(dims);
  if (!dims.roof?.length || dims.main !== undefined) return walls[dims.main ?? 0];
  return walls.reduce((best, wall) => (wallArea(dims, wall) > wallArea(dims, best) + 0.01 ? wall : best));
}

// A door or window keeps under the slope; what has no height left is not drawn.
function underRoof(opening, dims) {
  const wall = wallsOf(dims).find(({ id }) => id === opening.wall);
  const room = Math.min(...[-1, 1].map((side) => heightAt(dims, spotOn(wall, opening.center + (side * opening.width) / 2))));
  const top = Math.min(opening.top, room);
  return top - opening.bottom > 0.2 ? { ...opening, top } : null;
}

// The part of a shape where value(spot) is not negative; value is linear.
function cut(spots, value) {
  return pairs(spots).flatMap(([a, b]) => {
    const [va, vb] = [value(a), value(b)];
    const cross = va * vb < 0 ? [{ x: a.x + ((b.x - a.x) * va) / (va - vb), z: a.z + ((b.z - a.z) * va) / (va - vb) }] : [];
    return va >= 0 ? [a, ...cross] : cross;
  });
}

// An extra floor may run on past the walls of the room below (feedback Ilian, 24 Dec): up there is more space, with its
// own walls and the same roof. Boards that stick out less than this are only a scan that is not exact.
const BEYOND = 0.3;
const ON_LINE = 0.02;
const lineOf = (a, b) => {
  const length = Math.hypot(b.x - a.x, b.z - a.z);
  const along = [(b.x - a.x) / length, (b.z - a.z) / length];
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, along, normal: [-along[1], along[0]], length };
};
const linesAround = (spots) => pairs(spots).filter(([a, b]) => Math.hypot(b.x - a.x, b.z - a.z) > 1e-6).map(([a, b]) => lineOf(a, b));
const areaOf = (spots) => pairs(spots).reduce((sum, [a, b]) => sum + a.x * b.z - b.x * a.z, 0) / 2;
// Does this wall run through the inside of a shape without dents?
function runsThrough(wall, spots) {
  let [from, to] = [-wall.length / 2, wall.length / 2];
  for (const side of linesAround(spots)) {
    const at = fromWall(side, wall).into - 0.005;
    const slope = wall.along[0] * side.normal[0] + wall.along[1] * side.normal[1];
    if (Math.abs(slope) < EPS) {
      if (at < 0) return false;
    } else if (slope > 0) from = Math.max(from, -at / slope);
    else to = Math.min(to, -at / slope);
  }
  return to - from > 0.001;
}
// The stretches [from, to, height] of a wall that one of these parts lies against.
const against = (wall, parts) => parts.flatMap(({ spots, height }) => pairs(spots).flatMap((ends) => {
  const [p, q] = ends.map((spot) => fromWall(wall, spot));
  if (Math.abs(p.into) > ON_LINE || Math.abs(q.into) > ON_LINE) return [];
  const [from, to] = [Math.max(-wall.length / 2, Math.min(p.along, q.along)), Math.min(wall.length / 2, Math.max(p.along, q.along))];
  return to - from > 0.01 ? [[from, to, height]] : [];
}));

const upstairs = new WeakMap();
// parts: the boards outside the room below, faces: the roof above them (as in roofFaces), walls: as in wallsOf, with the
// floor they stand on and the number of their extra floor.
export function upstairsOf(dims) {
  if (!dims.outline || !dims.lofts?.length) return { parts: [], walls: [], faces: [] };
  if (upstairs.has(dims)) return upstairs.get(dims);
  const below = wallsOf(dims);
  const parts = dims.lofts.flatMap(({ x, z, width, depth, height }, loft) => {
    const [l, r, t, b] = [x - width / 2, x + width / 2, z - depth / 2, z + depth / 2];
    let pieces = [[{ x: l, z: t }, { x: r, z: t }, { x: r, z: b }, { x: l, z: b }]];
    for (const wall of below) {
      pieces = pieces.flatMap((spots) => (runsThrough(wall, spots) ? [1, -1].map((side) => cut(spots, (p) => side * fromWall(wall, p).into)) : [spots]));
    }
    return pieces.filter((spots) => {
      const middle = { x: spots.reduce((s, p) => s + p.x, 0) / spots.length, z: spots.reduce((s, p) => s + p.z, 0) / spots.length };
      return height < dims.height - 0.1 && !pointInside(middle, dims.outline) && areaOf(spots) / Math.max(...linesAround(spots).map(({ length }) => length)) > BEYOND;
    }).map((spots) => ({ spots, height, loft }));
  });
  const walls = parts.flatMap((part) => {
    const others = parts.filter((other) => other !== part);
    return linesAround(part.spots).flatMap((line) => {
      // Open to the room below and to the next floor; the rest of the edge is a wall.
      const open = [...against(line, others), ...against(line, [{ spots: dims.outline, height: 0 }])].sort((a, b) => a[0] - b[0]);
      let from = -line.length / 2;
      const closed = [];
      for (const [start, end] of [...open, [line.length / 2, line.length / 2]]) {
        if (start - from > 0.05) closed.push([from, start]);
        from = Math.max(from, end);
      }
      return closed.map(([start, end]) => ({ ...line, ...spotOn(line, (start + end) / 2), length: end - start, floor: part.height, loft: part.loft }))
        .filter((wall) => !others.some(({ spots }) => pointInside(wall, spots)) && Math.max(...wallTop(dims, wall, part.height).map(([, y]) => y)) > part.height + 0.02);
    });
  }).map((wall, i) => ({ id: `up${i}`, ...wall, right: 1 }));
  const faces = parts.flatMap(({ spots, height }) => {
    const over = dims.roof?.length ? roofFaces({ ...dims, outline: spots })
      : [{ id: 'ceiling', plane: [0, 0, dims.height], spots: spots.map((p) => ({ ...p, y: dims.height })), normal: [0, -1, 0], level: true }];
    return over.map((face) => {
      const [a, b, c] = face.plane;
      const kept = cut(face.spots, (p) => onPlane(face.plane, p.x, p.z) - height).map(({ x, z }) => ({ x, z, y: a * x + b * z + c }));
      return { ...face, spots: kept, middle: ['x', 'y', 'z'].map((key) => kept.reduce((sum, p) => sum + p[key], 0) / kept.length) };
    }).filter((face) => face.spots.length >= 3 && Math.abs(areaOf(face.spots)) > 0.01);
  });
  const found = { parts, walls, faces };
  upstairs.set(dims, found);
  return found;
}

// The upper edge of a wall as it really is: open from the boards up where an extra floor runs on behind it.
export function wallEdge(dims, wall) {
  let edge = wallTop(dims, wall);
  const heightOn = (line, t) => {
    const i = Math.max(1, line.findIndex(([at]) => at >= t));
    const [[t0, y0], [t1, y1]] = [line[i - 1], line[i]];
    return t1 - t0 < EPS ? y1 : y0 + ((y1 - y0) * (t - t0)) / (t1 - t0);
  };
  const top = edge;
  for (const [from, to, height] of against(wall, upstairsOf(dims).parts)) {
    const inner = [[from, heightOn(top, from)], ...top.filter(([t]) => t > from && t < to), [to, heightOn(top, to)]];
    // Where the roof comes down below the boards the wall ends at the roof.
    const low = inner.flatMap(([t, y], i) => {
      const [t1, y1] = inner[i + 1] ?? [t, y];
      const cross = (y - height) * (y1 - height) < 0 ? [[t + ((t1 - t) * (height - y)) / (y1 - y), height]] : [];
      return [[t, Math.min(y, height)], ...cross];
    });
    edge = [...edge.filter(([t]) => t < from), inner[0], ...low, inner.at(-1), ...edge.filter(([t]) => t > to)];
  }
  return edge.filter(([t, y], i) => i === 0 || Math.abs(t - edge[i - 1][0]) + Math.abs(y - edge[i - 1][1]) > 1e-6);
}

// From the middle to the farthest spot on the plan: how far away you have to look from.
export const roomReach = (dims) => Math.max(Math.hypot(dims.width, dims.depth) / 2, ...upstairsOf(dims).parts.flatMap(({ spots }) => spots.map(({ x, z }) => Math.hypot(x, z))));

// The planes of a roof with their number, side by side. The highest point closes the roof off, unless a flat part of
// the roof already lies there.
function numbered({ roof, height }) {
  let count = 0;
  const sides = roof.map((side) => planesOf(side).map((plane) => ({ plane, id: `roof${count++}` })));
  const closed = roof.some((side) => planesOf(side).length === 1 && planesOf(side)[0].every((v, k) => Math.abs(v - [0, 0, height][k]) < 1e-6));
  return closed ? sides : [...sides, [{ plane: [0, 0, height], id: `roof${count}` }]];
}
export const isLevel = ([a, b]) => Math.hypot(a, b) < 0.06; // almost flat: a ceiling, not a slope

// The surfaces of a roof: { id, plane, spots: [{ x, y, z }], normal (into the room), middle, level }. None under a flat ceiling.
export function roofFaces({ roof, outline, height }) {
  if (!roof?.length) return [];
  const sides = numbered({ roof, height });
  return sides.flatMap((side, i) => side.flatMap(({ plane, id }) => {
    const over = (other) => (p) => onPlane(plane, p.x, p.z) - onPlane(other, p.x, p.z);
    // Where this plane is the highest of its own side, and not above any other side.
    let areas = [cut(outline, (p) => onPlane(plane, p.x, p.z))];
    for (const other of side) if (other.plane !== plane) areas = areas.map((spots) => cut(spots, over(other.plane)));
    sides.forEach((others, k) => {
      if (k === i) return;
      // Another side with a bend: look at each of its parts on its own.
      areas = areas.flatMap((spots) => others.map((part) => {
        const own = others.filter((o) => o !== part).reduce((rest, o) => cut(rest, (p) => onPlane(part.plane, p.x, p.z) - onPlane(o.plane, p.x, p.z)), spots);
        return cut(own, (p) => -over(part.plane)(p));
      }));
    });
    return areas.flatMap((spots) => {
      const size = pairs(spots).reduce((sum, [p, q]) => sum + p.x * q.z - q.x * p.z, 0) / 2;
      if (spots.length < 3 || Math.abs(size) < 0.01) return [];
      const [a, b] = plane;
      const long = Math.hypot(a, b, 1);
      const raised = spots.map((p) => ({ ...p, y: onPlane(plane, p.x, p.z) }));
      const middle = ['x', 'y', 'z'].map((key) => raised.reduce((sum, p) => sum + p[key], 0) / raised.length);
      return [{ id, plane, spots: raised, normal: [a / long, -1 / long, b / long], middle, level: isLevel(plane) }];
    });
  }));
}
// The surface of the roof above a spot; "ceiling" when the ceiling is flat.
export const ceilingAt = (dims, spot) => {
  if (!dims.roof?.length) return 'ceiling';
  const tops = numbered(dims).map((side) => side.map(({ plane, id }) => ({ id, y: onPlane(plane, spot.x, spot.z) })).reduce((best, part) => (part.y > best.y ? part : best)));
  return tops.reduce((best, top) => (top.y < best.y ? top : best)).id;
};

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
