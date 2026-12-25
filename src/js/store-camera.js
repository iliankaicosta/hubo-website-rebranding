// Where the camera stands in the 3D store. Pure logic, no DOM and no three.js, so it can be tested in Node.
// Places in meters: x to the right, z towards the entrance, y up. A view looks at (x, y, z) from `distance` away;
// yaw 0 looks into the store with the entrance behind you, pitch is how far it looks down.
const PER_METRE = 12; // the plan of store-map.js
const FIELD = (42 * Math.PI) / 180; // from top to bottom
const STORE = { x: 16.5, z: 24.5, width: 33, depth: 49 };

export const FIELD_OF_VIEW = 42;
export const metres = (points) => points.map(({ x, y }) => ({ x: x / PER_METRE, z: y / PER_METRE }));

export const lengthAlong = (path) => path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - path[i].x, p.z - path[i].z), 0);

// t: 0 at the begin, 1 at the end.
export function pointAlong(path, t) {
  let left = Math.min(1, Math.max(0, t)) * lengthAlong(path);
  for (let i = 1; i < path.length; i += 1) {
    const [a, b] = [path[i - 1], path[i]];
    const part = Math.hypot(b.x - a.x, b.z - a.z);
    if (left < part) return { x: a.x + ((b.x - a.x) * left) / part, z: a.z + ((b.z - a.z) * left) / part };
    left -= part;
  }
  return { ...path.at(-1) };
}

// Which way you walk there; around a corner it turns gently.
export function headingAlong(path, t) {
  const length = lengthAlong(path);
  if (length < 0.01) return 0;
  const [a, b] = [pointAlong(path, t - 1.5 / length), pointAlong(path, t + 1.5 / length)];
  const yaw = Math.atan2(a.x - b.x, a.z - b.z);
  return yaw === 0 ? 0 : yaw; // never -0
}

export function cameraOf({ x, y, z, yaw, pitch, distance }) {
  const flat = Math.cos(pitch) * distance;
  return { x: x + Math.sin(yaw) * flat, y: y + Math.sin(pitch) * distance, z: z + Math.cos(yaw) * flat };
}

// Where a place lands in the picture: -1 to 1 from left to right and from bottom to top.
export function project(view, p, aspect) {
  const eye = cameraOf(view);
  const d = [p.x - eye.x, (p.y ?? 0) - eye.y, p.z - eye.z];
  const [sy, cy, sp, cp] = [Math.sin(view.yaw), Math.cos(view.yaw), Math.sin(view.pitch), Math.cos(view.pitch)];
  const ahead = -(d[0] * sy * cp + d[1] * sp + d[2] * cy * cp);
  const right = d[0] * cy - d[2] * sy;
  const up = -d[0] * sy * sp + d[1] * cp - d[2] * cy * sp;
  const half = Math.tan(FIELD / 2);
  return { x: right / (ahead * half * aspect), y: up / (ahead * half), ahead };
}

// What one finger means after moving this many pixels; null: too early to tell.
export function dragMeans(dx, dy) {
  if (Math.hypot(dx, dy) < 8) return null;
  return Math.abs(dx) > Math.abs(dy) ? 'turn' : 'scroll';
}

const middle = (values) => (Math.min(...values) + Math.max(...values)) / 2;

// As close as possible with every place in the picture; room is left at the top for the pin.
function fitted(view, places, aspect, { side = 0.86, top = 0.4, bottom = -0.84 } = {}) {
  let best = view;
  for (let turn = 0; turn < 6; turn += 1) {
    let [near, far] = [3, 140];
    for (let i = 0; i < 24; i += 1) {
      const distance = (near + far) / 2;
      const fits = places.every((p) => {
        const at = project({ ...best, distance }, p, aspect);
        return at.ahead > 0 && Math.abs(at.x) < side && at.y < top && at.y > bottom;
      });
      if (fits) far = distance;
      else near = distance;
    }
    best = { ...best, distance: far };
    if (turn === 5) break;
    // Look a little further up or down, so there is as much room above as below; then it can come closer.
    const heights = places.map((p) => project(best, p, aspect).y);
    const off = middle(heights) - (top + bottom) / 2;
    best.z -= (off * far * Math.tan(FIELD / 2)) / Math.sin(view.pitch);
  }
  return best;
}

// The way from you to the product, with some of the store around it.
export function wayView(path, aspect) {
  const view = { x: middle(path.map((p) => p.x)), y: 0, z: middle(path.map((p) => p.z)), yaw: 0, pitch: 0.95 };
  const around = path.flatMap(({ x, z }) => [{ x: x - 3, z: z - 2 }, { x: x + 3, z: z + 1.5 }]);
  return fitted(view, around, aspect);
}

export function storeView(aspect) {
  const { x, z, width, depth } = STORE;
  const corners = [-1, 1].flatMap((i) => [-1, 1].map((k) => ({ x: x + (i * width) / 2, z: z + (k * depth) / 2 })));
  return fitted({ x, y: 0, z, yaw: 0, pitch: 0.95 }, corners, aspect, { side: 0.95, top: 0.62, bottom: -0.92 });
}

// Right in front of the shelf, over the one behind you. side: -1 the shelf on the left, 1 on the right.
export const shelfView = ({ x, z }, side) => ({ x: x + side * 0.9, y: 1.35, z, yaw: -side * 1.05, pitch: 0.52, distance: 6 });

// Behind you while you walk.
export function followView(path, t) {
  const yaw = headingAlong(path, t);
  const { x, z } = pointAlong(path, t);
  return { x: x - Math.sin(yaw) * 2, y: 0.9, z: z - Math.cos(yaw) * 2, yaw, pitch: 0.6, distance: 8.5 };
}

export const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function between(a, b, t) {
  const turn = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
  const mix = (key) => a[key] + (b[key] - a[key]) * t;
  return { x: mix('x'), y: mix('y'), z: mix('z'), yaw: a.yaw + turn * t, pitch: mix('pitch'), distance: mix('distance') };
}
