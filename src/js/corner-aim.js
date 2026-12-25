// Trial (feedback Ilian, 25 Dec): a rough floor plan without LiDAR. Pure logic, no DOM.
// You stand still in the room, aim the middle of the camera at a corner on the floor and tap. The motion sensor tells
// how far you turned and how low you aim; with the height of the phone that gives the spot on the floor.
// Spots are [x, z] in meters around you, x to the right and z towards you, as in room-shape.js.
import { crossesItself } from './room-shape.js';

export const ARM = 0.3; // you turn around yourself, not around the phone: it is about this far in front of you
const FARTHEST = 12; // further away a tiny movement is a meter: better no answer
const STRAIGHT = 20; // degrees: a wall closer than this to the direction of the room is made straight
const SAME = 0.12; // aimed at the first corner again: this close, as a part of the size of the room
const TWICE = 0.1; // meters: two corners this close after each other are a double tap
const rad = Math.PI / 180;

// A person of 175 cm looks at a phone at about 1,43 m.
export const phoneHeight = (body) => (body / 100) * 0.82;

// Where the back camera looks: [east, north, up], from the angles of a deviceorientation event.
export function directionOf({ alpha, beta, gamma }) {
  const [a, b, c] = [alpha * rad, beta * rad, gamma * rad];
  return [
    -(Math.cos(a) * Math.sin(c) + Math.sin(a) * Math.sin(b) * Math.cos(c)),
    -(Math.sin(a) * Math.sin(c) - Math.cos(a) * Math.sin(b) * Math.cos(c)),
    -Math.cos(b) * Math.cos(c),
  ];
}

export function floorSpot([east, north, up], height) {
  const flat = Math.hypot(east, north);
  if (up >= 0) return null;
  const far = (height * flat) / -up;
  if (far > FARTHEST) return null;
  if (flat < 1e-6) return [0, 0];
  return [(east / flat) * (far + ARM), (-north / flat) * (far + ARM)];
}

// The tap itself moves the phone, so take the moment just before it. samples: [{ t, direction }], oldest first.
export function aimOf(samples, now) {
  const steady = samples.filter(({ t }) => t >= now - 400 && t <= now - 80);
  const used = steady.length ? steady : samples.slice(-1);
  if (!used.length) return null;
  const sum = [0, 1, 2].map((i) => used.reduce((total, { direction }) => total + direction[i], 0));
  const long = Math.hypot(...sum);
  return sum.map((v) => v / long);
}

const next = (list, i) => list[(i + 1) % list.length];
const between = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const turned = ([x, z], angle) => [x * Math.cos(angle) + z * Math.sin(angle), z * Math.cos(angle) - x * Math.sin(angle)];

function measured(corners, raw) {
  const area = Math.abs(corners.reduce((sum, a, i) => sum + a[0] * next(corners, i)[1] - next(corners, i)[0] * a[1], 0)) / 2;
  return { corners, raw, walls: corners.map((a, i) => between(a, next(corners, i))), area, crossed: crossesItself(corners) };
}

// The direction most walls follow: long walls count more, and walls square to each other count as the same.
function mainDirection(corners) {
  let [s, c] = [0, 0];
  corners.forEach((a, i) => {
    const b = next(corners, i);
    const angle = 4 * Math.atan2(b[1] - a[1], b[0] - a[0]);
    s += between(a, b) * Math.sin(angle);
    c += between(a, b) * Math.cos(angle);
  });
  return Math.atan2(s, c) / 4;
}

// Corners joined by a straight wall get the same x (or z): the middle of what was measured.
function levelled(corners, axis, isStraight) {
  const group = corners.map((_, i) => i);
  corners.forEach((_, i) => {
    if (!isStraight[i]) return;
    const [from, to] = [group[(i + 1) % corners.length], group[i]];
    group.forEach((g, k) => { if (g === from) group[k] = to; });
  });
  return corners.map((_, i) => {
    const same = corners.filter((__, k) => group[k] === group[i]);
    return same.reduce((sum, corner) => sum + corner[axis], 0) / same.length;
  });
}

export function planOf(spots) {
  let used = spots.filter((spot, i) => !i || between(spot, spots[i - 1]) > TWICE);
  const size = Math.max(...used.map((spot) => between(spot, used[0])));
  const closed = used.length > 3 && between(used[0], used.at(-1)) < size * SAME;
  if (closed) used = used.slice(0, -1);
  if (used.length < 3) return null;
  const angle = mainDirection(used);
  const raw = used.map((spot) => turned(spot, angle));
  const off = raw.map((a, i) => { // 0 degrees: along x, 90: along z
    const b = next(raw, i);
    return Math.atan2(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0])) / rad;
  });
  const xs = levelled(raw, 0, off.map((d) => d > 90 - STRAIGHT));
  const zs = levelled(raw, 1, off.map((d) => d < STRAIGHT));
  return { ...measured(xs.map((x, i) => [x, zs[i]]), raw), closed };
}

// You measured one wall: everything grows or shrinks with it.
export function planWithWall(plan, wall, meters) {
  const scale = meters / plan.walls[wall];
  const sized = (list) => list.map((spot) => spot.map((v) => v * scale));
  return measured(sized(plan.corners), sized(plan.raw));
}
