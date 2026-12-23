// Draws the shell of a scanned room (feedback Ilian, 23 Dec): the floor and ceiling in their real shape, every
// wall, and the doors, windows and passages where the scan saw them. Only drawing: the shape is in room-shape.js.
import * as THREE from 'three';
import { wallsOf, wallTurn } from './room-shape.js';

// on(face, ...objects) puts objects on a face, so they hide together with it.
export function drawShell(dims, { materials, box, on }) {
  const { width: W, height: H, depth: D, outline, openings } = dims;
  // The textures of the room repeat from 0 to 1 over the full width and depth.
  const scaleUv = (geometry, u, v) => {
    const { uv } = geometry.attributes;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, u(uv.getX(i)), v(uv.getY(i)));
    return geometry;
  };
  const surface = (geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    return mesh;
  };
  const level = (flip) => {
    const shape = new THREE.Shape(outline.map(({ x, z }) => new THREE.Vector2(x, flip * z)));
    return scaleUv(new THREE.ShapeGeometry(shape), (x) => (x + W / 2) / W, (z) => (z + D / 2) / D);
  };
  const floor = surface(level(-1), materials.floor);
  floor.rotation.x = -Math.PI / 2;
  const ceiling = surface(level(1), materials.ceiling);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  on('floor', floor);
  on('ceiling', ceiling);

  for (const wall of wallsOf(dims)) {
    // Everything on a wall stands in its own group: x along the wall, y up, z into the room.
    const group = new THREE.Group();
    group.position.set(wall.x, 0, wall.z);
    group.rotation.y = wallTurn(wall);
    const put = (mesh, x, y, z) => {
      mesh.position.set(x, y, z);
      group.add(mesh);
    };
    const L = wall.length;
    const holes = openings.filter((o) => o.wall === wall.id);
    const face = new THREE.Shape([[-L / 2, 0], [L / 2, 0], [L / 2, H], [-L / 2, H]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const { kind, center, width, bottom, top } of holes) {
      if (kind !== 'opening') continue;
      const [l, r] = [Math.max(-L / 2 + 0.01, center - width / 2), Math.min(L / 2 - 0.01, center + width / 2)];
      const [low, high] = [Math.max(0.001, bottom), Math.min(H - 0.01, top)];
      face.holes.push(new THREE.Path([[l, low], [l, high], [r, high], [r, low]].map(([x, y]) => new THREE.Vector2(x, y))));
    }
    put(surface(scaleUv(new THREE.ShapeGeometry(face), (x) => (x + L / 2) / W, (y) => y / H), materials.wall), 0, 0, 0);

    // Skirting boards, not in front of a door or a passage.
    const doors = holes.filter((o) => o.bottom < 0.1).sort((a, b) => a.center - b.center);
    let from = -L / 2;
    for (const end of [...doors.map((o) => [o.center - o.width / 2, o.center + o.width / 2]), [L / 2, 0]]) {
      if (end[0] - from > 0.02) put(box(end[0] - from, 0.08, 0.012, materials.white), (from + end[0]) / 2, 0.04, 0.006);
      from = end[1];
    }

    for (const { kind, center, width, bottom, top } of holes) {
      const high = top - bottom;
      const middle = bottom + high / 2;
      const frame = (x, y, w, h, deep = 0.05) => put(box(w, h, deep, materials.white), x, y, deep / 2);
      for (const side of [-1, 1]) frame(center + (side * (width + 0.05)) / 2, middle, 0.05, high);
      frame(center, top + 0.025, width + 0.1, 0.05);
      if (kind === 'window') {
        put(surface(new THREE.PlaneGeometry(width, high), materials.glass), center, middle, 0.004);
        frame(center, bottom, width + 0.1, 0.05, 0.12);
        // A bar about every 70 cm, as in most windows.
        const parts = Math.max(1, Math.round(width / 0.7));
        for (let i = 1; i < parts; i += 1) frame(center - width / 2 + (width * i) / parts, middle, 0.03, high, 0.04);
      } else if (kind === 'door') {
        put(box(width, high, 0.03, materials.white), center, middle, 0.016);
        put(box(0.12, 0.02, 0.06, materials.metal), center + width / 2 - 0.12, bottom + Math.min(1, high * 0.5), 0.05);
      }
    }
    on(wall.id, group);
  }
}

// Daylight comes in through the widest window; without one from the left, as in a normal room.
export function sunSpot(dims) {
  const [window] = dims.openings.filter((o) => o.kind === 'window').sort((a, b) => b.width - a.width);
  const wall = window && wallsOf(dims).find(({ id }) => id === window.wall);
  if (!wall) return [-dims.width / 2 - 3, dims.height + 2.5, 1.2];
  const [x, z] = [wall.x + wall.along[0] * (window.center + 1.2), wall.z + wall.along[1] * (window.center + 1.2)];
  return [x - wall.normal[0] * 3, dims.height + 2.5, z - wall.normal[1] * 3];
}
