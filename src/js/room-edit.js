// Corrects a scanned room by hand (feedback Ilian, 24 Dec). Pure logic, no DOM: every change takes a saved room
// (room-shape.js) and gives a new one, or null when such a room cannot exist. Wall i runs from corner i to the next,
// slope n is the n-th plane of the roof ("roofN" in roofFaces).
import { roomOf } from './room-furniture.js';
import { readRoom, scaledRoom, withMainWall, roofFaces, planesOf, mapRoof, isLevel, crossesItself, wallsOf, wallTop, ceilingAt } from './room-shape.js';

const DEG = Math.PI / 180;
const LONGEST = 20; // meters, as in the size fields
const SHORTEST = 0.1;
const mm = (v) => Math.round(v * 1000) / 1000;
const next = (list, i) => list[(i + 1) % list.length];
const between = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const boundsOf = (corners) => [0, 1].map((k) => [Math.min(...corners.map((c) => c[k])), Math.max(...corners.map((c) => c[k]))]);

export const wallLengths = ({ corners }) => corners.map((a, i) => between(a, next(corners, i)));
// The angle inside the room at every corner, in degrees.
export const anglesOf = ({ corners }) => corners.map(([x, z], i) => {
  const [before, after] = [corners.at(i - 1), next(corners, i)];
  const turn = Math.atan2(before[1] - z, before[0] - x) - Math.atan2(after[1] - z, after[0] - x);
  return ((turn / DEG) % 360 + 360) % 360;
});

const outlineOf = ({ corners }) => corners.map(([x, z]) => ({ x, z }));
const facesOf = (room) => roofFaces({ roof: room.roof, outline: outlineOf(room), height: room.height });
const planesIn = (room) => (room.roof ?? []).flatMap(planesOf);
// Does a flat ceiling close the slopes off, or do they meet in a ridge?
// A height just under the ridge comes from rounding to whole millimeters.
const peakOf = (room) => Math.max(...facesOf({ ...room, height: 99 }).flatMap(({ spots }) => spots.map(({ y }) => y)));
const isCapped = (room) => peakOf(room) - room.height > 0.005;

// What is wrong with an outline. A scan may already have a very short wall; a change may only not add anything.
const faults = ({ corners, height }) => {
  const lengths = wallLengths({ corners });
  const sizes = [...boundsOf(corners).map(([from, to]) => to - from), height];
  return [lengths.filter((v) => v < SHORTEST - 1e-6).length, sizes.filter((v) => v > LONGEST).length, Number(crossesItself(corners))];
};

// Checks a changed room and measures it again. before: the room it was, to know what closed its roof.
function measured(changed, before = changed) {
  const corners = changed.corners.map((corner) => corner.map(mm));
  const [[left, right], [back, front]] = boundsOf(corners);
  const room = { ...changed, corners, width: mm(right - left), length: mm(front - back) };
  if (room.roof) room.height = mm(isCapped(before) ? Math.min(room.height, peakOf(room)) : peakOf(room));
  const lengths = wallLengths(room);
  room.wall = Math.max(...lengths);
  delete room.main;
  delete room.wallShare;
  const old = faults(before);
  if (Math.min(...lengths) < 0.01 || !(room.height > 0.5) || faults(room).some((count, i) => count > old[i])) return null;
  // A lower ceiling takes an extra floor along.
  if (room.lofts) room.lofts = room.lofts.map((l) => (l.height < room.height - 0.1 ? l : { ...l, height: mm(room.height - 0.2) }));
  const good = readRoom(room);
  if (!good || good.openings.length !== room.openings.length) return null;
  for (const key of ['roof', 'lofts', 'skylights']) if ((room[key]?.length ?? 0) !== (good[key]?.length ?? 0)) return null;
  // A wall that got shorter or a lower ceiling takes its doors and windows along.
  good.openings = good.openings.map((o) => {
    const [long, width] = [lengths[o.wall], Math.min(o.width, lengths[o.wall])];
    return { ...o, width, at: Math.max(width / 2, Math.min(long - width / 2, o.at)), bottom: Math.max(0, o.bottom), top: Math.min(o.top, good.height) };
  }).filter((o) => o.top - o.bottom > 0.1);
  return withMainWall(good);
}

// The room in the sizes it has in the planner now, with its middle at 0, 0.
export function editableRoom(room, size) {
  const dims = scaledRoom(room, size);
  // The openings as measured, not cut off by the slope: the roof may still change.
  const { openings } = scaledRoom({ ...room, roof: undefined, lofts: undefined }, size);
  const corners = dims.outline.map(({ x, z }) => [x, z]);
  const lengths = wallLengths({ corners });
  return measured({
    id: room.id, corners, height: dims.height, ...(room.raw && { raw: room.raw }),
    openings: openings.map(({ kind, wall, center, width, bottom, top }) => {
      const index = Number(wall.slice(1));
      return { kind, wall: index, at: mm(center + lengths[index] / 2), width, bottom, top };
    }),
    ...(dims.roof?.length && { roof: dims.roof }),
    ...(dims.lofts?.length && { lofts: dims.lofts.map((l) => ({ ...l, x: mm(l.x - l.width / 2), z: mm(l.z - l.depth / 2) })) }),
    ...(dims.skylights?.length && { skylights: dims.skylights }),
  }, { corners, height: dims.height, roof: dims.roof?.length ? dims.roof : undefined });
}

const withCorners = (room, corners) => measured({ ...room, corners }, room);

// The wall gets longer at its end and pushes the next wall along, so straight corners stay straight.
export function setWall(room, i, length) {
  if (!(length >= SHORTEST)) return null;
  const { corners } = room;
  const [a, b] = [corners[i], next(corners, i)];
  const grow = (length - between(a, b)) / between(a, b);
  const [dx, dz] = [(b[0] - a[0]) * grow, (b[1] - a[1]) * grow];
  const moved = [(i + 1) % corners.length, (i + 2) % corners.length].filter((k) => k !== i);
  return withCorners(room, corners.map((c, k) => (moved.includes(k) ? [c[0] + dx, c[1] + dz] : c)));
}

// Turns the wall after this corner until the angle inside the room is this many degrees.
export function setAngle(room, i, degrees) {
  if (!(degrees >= 10 && degrees <= 350)) return null;
  const { corners } = room;
  const turn = (anglesOf(room)[i] - degrees) * DEG;
  const [[x, z], b] = [corners[i], next(corners, i)];
  const [dx, dz] = [b[0] - x, b[1] - z];
  const end = [x + dx * Math.cos(turn) - dz * Math.sin(turn), z + dx * Math.sin(turn) + dz * Math.cos(turn)];
  return withCorners(room, corners.map((c, k) => (k === (i + 1) % corners.length ? end : c)));
}

export const moveCorner = (room, i, spot) => withCorners(room, room.corners.map((c, k) => (k === i ? spot : c)));

export function addCorner(room, wall) {
  const [a, b] = [room.corners[wall], next(room.corners, wall)];
  const half = between(a, b) / 2;
  const openings = room.openings.map((o) => {
    if (o.wall !== wall) return o.wall > wall ? { ...o, wall: o.wall + 1 } : o;
    return o.at <= half ? o : { ...o, wall: wall + 1, at: mm(o.at - half) };
  });
  return measured({ ...room, corners: room.corners.toSpliced(wall + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), openings }, room);
}

// The two walls at this corner become one.
export function removeCorner(room, i) {
  const count = room.corners.length;
  if (count <= 3) return null;
  const before = (i + count - 1) % count;
  const lengths = wallLengths(room);
  const corners = room.corners.toSpliced(i, 1);
  const long = between(room.corners[before], next(room.corners, i));
  const share = long / (lengths[before] + lengths[i]);
  const openings = room.openings.map((o) => {
    const [wall, at] = o.wall === i ? [before, (lengths[before] + o.at) * share] : [o.wall, o.wall === before ? o.at * share : o.at];
    return { ...o, wall: wall > i ? wall - 1 : wall, at: mm(at) };
  });
  return measured({ ...room, corners, openings }, room);
}

export function setHeight(room, height) {
  if (!(height > 0)) return null;
  if (!room.roof || isCapped(room)) return measured({ ...room, height }, room);
  // A pointed roof keeps its shape and goes up as a whole.
  return measured({ ...room, height, roof: mapRoof(room.roof, ([a, b, c]) => [a, b, c + height - room.height]) }, room);
}

// The floor gets wider (k = 0) or deeper (k = 1), and everything on the walls and above it stretches along.
export function setFloor(room, k, size) {
  if (!(size >= SHORTEST)) return null;
  const [from, to] = boundsOf(room.corners)[k];
  const grow = size / (to - from);
  const at = (v) => from + (v - from) * grow;
  const corners = room.corners.map((c) => c.map((v, axis) => (axis === k ? at(v) : v)));
  const [before, after] = [wallLengths(room), wallLengths({ corners })];
  const [spot, side] = [['x', 'z'][k], ['width', 'depth'][k]];
  return measured({
    ...room, corners,
    openings: room.openings.map((o) => ({ ...o, at: mm((o.at * after[o.wall]) / before[o.wall]) })),
    ...(room.roof && { roof: mapRoof(room.roof, ([a, b, c]) => {
      const steep = [a, b][k];
      return [...[a, b].map((v, axis) => (axis === k ? v / grow : v)), c + steep * from * (1 - 1 / grow)];
    }) }),
    ...(room.lofts && { lofts: room.lofts.map((l) => ({ ...l, [spot]: mm(at(l[spot])), [side]: mm(l[side] * grow) })) }),
    ...(room.skylights && { skylights: room.skylights.map((s) => ({ ...s, [spot]: mm(at(s[spot])) })) }),
  }, room);
}

// Every plane of the roof: its degrees, the height of its lowest edge and whether you see any of it.
export function slopesOf(room) {
  const faces = facesOf(room);
  return planesIn(room).map((plane, n) => {
    const own = faces.filter(({ id }) => id === `roof${n}`).flatMap(({ spots }) => spots);
    const spots = own.length ? own : outlineOf(room).map(({ x, z }) => ({ x, z, y: plane[0] * x + plane[1] * z + plane[2] }));
    return { degrees: Math.atan(Math.hypot(plane[0], plane[1])) / DEG, low: Math.min(...spots.map(({ y }) => y)), high: Math.max(...spots.map(({ y }) => y)), level: isLevel(plane), seen: own.length > 0 };
  });
}
export const slopeOf = (room, n) => slopesOf(room)[n];

function changePlane(room, n, change) {
  let count = -1;
  return measured({ ...room, roof: mapRoof(room.roof, (plane) => { count += 1; return count === n ? change(plane) : plane; }) }, room);
}

// Turns around the highest edge you see, so the ridge stays where it is.
export function setSlope(room, n, degrees) {
  const { level, high } = slopeOf(room, n);
  if (level || !(degrees >= 4 && degrees <= 85)) return null;
  return changePlane(room, n, ([a, b, c]) => {
    const steep = Math.hypot(a, b);
    const now = Math.tan(degrees * DEG);
    return [(a / steep) * now, (b / steep) * now, high - ((high - c) / steep) * now];
  });
}

// Only a change that gives the size you asked for: a ceiling or another slope may be in the way.
const reaches = (changed, sizeOf, wanted) => (changed && Math.abs(sizeOf(changed) - wanted) < 0.01 ? changed : null);

export function setLow(room, n, low) {
  if (!(low >= 0)) return null;
  const lowOf = (now) => (slopeOf(now, n).seen ? slopeOf(now, n).low : NaN);
  const lifted = (by) => changePlane(room, n, ([a, b, c]) => [a, b, c + by]);
  // Above a bend the lower edge moves along with the plane, faster or slower than the plane itself: a few steps find it.
  let [before, by] = [{ by: 0, low: lowOf(room) }, low - lowOf(room)];
  for (let step = 0; step < 12; step += 1) {
    const changed = lifted(by);
    if (!changed || reaches(changed, lowOf, low)) return changed;
    const now = { by, low: lowOf(changed) };
    by += ((low - now.low) * (now.by - before.by)) / (now.low - before.low);
    if (!Number.isFinite(by)) return null;
    before = now;
  }
  return null;
}

// The highest spot of a wall: { x, z, y }.
function topOf(room, i) {
  const dims = { outline: outlineOf(room), height: room.height, roof: room.roof };
  const wall = wallsOf(dims)[i];
  const [t, y] = wallTop(dims, wall).reduce((best, spot) => (spot[1] > best[1] ? spot : best));
  return { dims, x: wall.x + wall.along[0] * t, z: wall.z + wall.along[1] * t, y };
}
export const wallHeight = (room, i) => topOf(room, i).y;

// A wall that reaches the highest point takes the ceiling or the ridge along. Any other stands under a slope: that
// one gets flatter or steeper, and its highest edge stays.
export const setWallHeight = (room, i, height) => reaches(raiseWall(room, i, height), (now) => wallHeight(now, i), height);
function raiseWall(room, i, height) {
  const { dims, y, ...spot } = topOf(room, i);
  if (!(height > 0)) return null;
  if (!room.roof || y > room.height - 0.005) return setHeight(room, height);
  const n = Number(ceilingAt(dims, spot).slice(4));
  const { level, high, degrees } = slopeOf(room, n);
  const run = (high - y) / Math.tan(degrees * DEG);
  if (!level && run > 0.3) return setSlope(room, n, Math.atan((high - height) / run) / DEG);
  // So close to the ridge there is nothing left to tilt: the roof goes up or down as a whole.
  if (!level && !isCapped(room)) return setHeight(room, room.height + height - y);
  return changePlane(room, n, ([a, b, c]) => [a, b, c + height - y]);
}

// A slope as you would measure it: its width, and its length along the roof (long).
export function slopeSize(room, n) {
  const [a, b] = planesIn(room)[n];
  const steep = Math.hypot(a, b);
  const spots = facesOf(room).filter(({ id }) => id === `roof${n}`).flatMap((face) => face.spots);
  if (!spots.length || steep < 1e-6) return null;
  const extent = ([p, q]) => {
    const values = spots.map(({ x, z }) => (x * p + z * q) / steep);
    return Math.max(...values) - Math.min(...values);
  };
  return { width: extent([-b, a]), long: extent([a, b]) * Math.hypot(1, steep) };
}
// Longer along the roof means another tilt: the floor under it stays as it is. Beside a bend the edge moves along with
// the tilt, so this looks for the right degrees in a few steps.
export function setSlopeLong(room, n, long) {
  const tilted = (degrees) => {
    const changed = setSlope(room, n, degrees);
    const size = changed && slopeSize(changed, n);
    return size && { room: changed, degrees, off: size.long - long };
  };
  let before = tilted(slopeOf(room, n).degrees);
  let now = tilted(slopeOf(room, n).degrees + (long > slopeSize(room, n).long ? 0.5 : -0.5));
  for (let step = 0; before && now && step < 12; step += 1) {
    if (Math.abs(now.off) < 0.003) return now.room;
    const change = (now.off * (now.degrees - before.degrees)) / (now.off - before.off);
    if (!Number.isFinite(change)) return null;
    [before, now] = [now, tilted(now.degrees - Math.max(-15, Math.min(15, change)))];
  }
  return null;
}
// The wall that the slope comes down to gets longer.
export function setSlopeWidth(room, n, width) {
  const size = slopeSize(room, n);
  const [a, b] = planesIn(room)[n];
  const steep = Math.hypot(a, b);
  const walls = linesOf(room).map(({ length, middle, along }, i) => ({ i, length, up: dot(middle, [a, b]) / steep, off: Math.abs(dot(along, [a, b])) / steep }));
  const under = walls.filter(({ off }) => off < 0.1).sort((p, q) => p.up - q.up)[0];
  const changed = under && size && setWall(room, under.i, under.length + width - size.width);
  return reaches(changed, (now) => slopeSize(now, n)?.width, width);
}

// The lower half gets half the degrees.
export function addBend(room, n) {
  const { level, low, high, degrees } = slopeOf(room, n);
  if (level) return null;
  const [a, b, c] = planesIn(room)[n];
  const steep = Math.hypot(a, b);
  const now = Math.tan((degrees / 2) * DEG);
  const middle = (low + high) / 2;
  const lower = [(a / steep) * now, (b / steep) * now, middle - ((middle - c) / steep) * now];
  let count = -1;
  const roof = room.roof.map((side) => planesOf(side).flatMap((plane) => { count += 1; return count === n ? [plane, lower] : [plane]; })).map((side) => (side.length === 1 ? side[0] : side));
  return measured({ ...room, roof }, room);
}

// A slope that starts 1 m high at this wall and rises into the room at 45 degrees.
export function addSlope(room, wall) {
  const [a, b] = [room.corners[wall], next(room.corners, wall)];
  const long = between(a, b);
  const [nx, nz] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
  const low = Math.min(1, room.height - 0.5);
  const roof = [...(room.roof ?? []), [nx, nz, low - nx * a[0] - nz * a[1]]];
  // A flat ceiling still closes it off at the height it had.
  const changed = { ...room, roof };
  return measured(changed, room.roof ? room : { ...changed, roof: [[0, 0, room.height + 1]] });
}

export function removeSlope(room, n) {
  let count = -1;
  const roof = room.roof.map((side) => planesOf(side).filter(() => { count += 1; return count !== n; })).filter((side) => side.length).map((side) => (side.length === 1 ? side[0] : side));
  const { roof: _, ...bare } = room;
  if (!roof.length) {
    delete bare.skylights;
    return measured(bare);
  }
  // What is left may never meet: then the height it had closes it off.
  return measured({ ...room, roof }, { ...room, roof: [[0, 0, room.height + 1]] });
}

// Doors and windows (openings), roof windows (skylights) and extra floors (lofts).
const withList = (room, key, list) => {
  const { [key]: _, ...rest } = room;
  return measured(list.length || key === 'openings' ? { ...rest, [key]: list } : rest);
};
export function setItem(room, key, i, change) {
  const item = { ...room[key][i], ...change };
  const long = key === 'openings' ? wallLengths(room)[item.wall] : LONGEST;
  if (![item.width, item.depth ?? 1, item.long ?? 1].every((v) => v >= SHORTEST && v <= long)) return null;
  if (key === 'openings' && (item.bottom < 0 || item.top - item.bottom < SHORTEST || item.top > room.height)) return null;
  if (key === 'openings') item.at = mm(Math.max(item.width / 2, Math.min(long - item.width / 2, item.at)));
  if (key === 'lofts' && !(item.height > 0.5 && item.height < room.height)) return null;
  return withList(room, key, room[key].map((old, k) => (k === i ? item : old)));
}
export const removeItem = (room, key, i) => withList(room, key, room[key].toSpliced(i, 1));

// on: the wall for a door or window, the slope for a roof window.
export function addItem(room, key, on = 0, kind = 'window') {
  const [[left, right], [back, front]] = boundsOf(room.corners);
  const add = (item) => withList(room, key, [...(room[key] ?? []), item]);
  if (key === 'lofts') return add({ x: left, z: back, width: mm(right - left), depth: mm(Math.min(1.5, (front - back) / 2)), height: mm(room.height * 0.6) });
  if (key === 'skylights') {
    const face = facesOf(room).find(({ id }) => id === `roof${on}`);
    return face ? add({ x: mm(face.middle[0]), z: mm(face.middle[2]), width: 0.78, long: 1.18 }) : null;
  }
  const long = wallLengths(room)[on];
  const top = Math.min(kind === 'door' ? 2.05 : 2, room.height);
  return add({ kind, wall: on, at: mm(long / 2), width: mm(Math.min(0.9, long)), bottom: kind === 'door' ? 0 : Math.min(0.9, top / 2), top });
}

const linesOf = ({ corners }) => corners.map((a, i) => {
  const b = next(corners, i);
  const length = between(a, b);
  return { length, middle: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], along: [(b[0] - a[0]) / length, (b[1] - a[1]) / length] };
});
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

// Your own piece on a wall goes to that same wall, also when it got another number or moved.
function onSameWall(piece, before, after) {
  const old = linesOf(before)[Number(/^w(\d+)$/.exec(piece.wall)?.[1] ?? -1)];
  if (!old) return piece;
  const spot = old.middle.map((v, k) => v + old.along[k] * piece.along);
  const lines = linesOf(after).map((line, i) => {
    const off = spot.map((v, k) => v - line.middle[k]);
    const along = Math.max(-line.length / 2, Math.min(line.length / 2, dot(off, line.along)));
    return { i, along, same: dot(line.along, old.along) > 0.7, far: Math.hypot(...off.map((v, k) => v - line.along[k] * along)) };
  });
  const same = lines.filter((line) => line.same);
  const { i, along } = (same.length ? same : lines).reduce((best, line) => (line.far < best.far ? line : best));
  return { ...piece, wall: `w${i}`, along: mm(along) };
}

// The corrected room under a new name, with all furniture at the same spots. before: the room as it was.
export function finishRoom(room, pieces, id, before = room) {
  let { corners, openings } = room;
  if (!room.roof) {
    // Without a roof the first wall is the one a wall job is about.
    const lengths = wallLengths(room);
    const first = lengths.findIndex((v) => v > Math.max(...lengths) - 0.001);
    corners = [...corners.slice(first), ...corners.slice(0, first)];
    openings = openings.map((o) => ({ ...o, wall: (o.wall - first + corners.length) % corners.length }));
  }
  const [mx, mz] = boundsOf(room.corners).map(([from, to]) => (from + to) / 2);
  return {
    room: { ...room, id, corners, openings },
    pieces: pieces.map((piece, i) => ({
      ...(piece.scan ? { ...piece, scan: id } : onSameWall(piece, before, { corners })),
      ...(roomOf(piece) !== undefined && { uid: `${piece.id}-${id}-${i + 1}` }),
      ...(piece.room !== undefined && { room: id }),
      x: mm(piece.x - mx), z: mm(piece.z - mz),
    })),
  };
}
