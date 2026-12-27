// Draws the shell of a scanned room (feedback Ilian, 23 Dec): the floor and ceiling in their real shape, every
// wall, and the doors, windows and passages where the scan saw them. Under a roof (feedback Ilian, 24 Dec) also its
// sloping sides, the windows in them and an extra floor. Only drawing: the shape is in room-shape.js.
import * as THREE from 'three';
import { wallsOf, wallTurn, wallTop, wallEdge, heightAt, roofFaces, ceilingAt, upstairsOf } from './room-shape.js';

// on(face, ...objects) puts objects on a face, so they hide together with it.
// special(opening, put): draws a window or door with its own look (room-photo.js) and answers true.
export function drawShell(dims, { materials, box, on, special = () => false }) {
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
  on('floor', floor);
  const sides = roofFaces(dims);
  const upper = upstairsOf(dims);
  if (sides.length) {
    // Seen from outside a side turns see-through instead of disappearing, so you always see the shape of the roof.
    for (const side of [...sides, ...upper.faces]) {
      const mesh = surface(slope(side, dims), side.level ? materials.ceiling : materials.wall); // a slope is painted like the walls
      const edges = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(side.spots.map(({ x, y, z }) => new THREE.Vector3(x, y, z))), materials.edge);
      on(side.id, mesh, edges);
      Object.assign(mesh.userData, { through: materials.through });
      Object.assign(edges.userData, { through: materials.edge });
    }
  } else {
    const ceiling = surface(level(1), materials.ceiling);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = H;
    on('ceiling', ceiling);
    for (const face of upper.faces) on('ceiling', surface(slope(face, dims), materials.ceiling));
  }
  for (const skylight of dims.skylights ?? []) drawSkylight(skylight, sides.find(({ id }) => id === ceilingAt(dims, skylight)), dims, { materials, box, surface, on });
  for (const loft of dims.lofts ?? []) drawLoft(loft, { materials, box, on });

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
    const edge = upper.parts.length ? wallEdge(dims, wall) : wallTop(dims, wall);
    const face = new THREE.Shape([[-L / 2, 0], [L / 2, 0], ...edge.toReversed()].map(([x, y]) => new THREE.Vector2(x, y)));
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

    for (const hole of holes) {
      if (special(hole, put)) continue;
      const { kind, center, width, bottom, top } = hole;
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

  // Upstairs, past the walls of the room below: boards you can stand on and the walls around them.
  for (const { spots, height } of upper.parts) {
    const boards = surface(new THREE.ShapeGeometry(new THREE.Shape(spots.map(({ x, z }) => new THREE.Vector2(x, -z)))), materials.wood);
    boards.rotation.x = -Math.PI / 2;
    boards.position.y = height + 0.002;
    on('floor', boards);
  }
  for (const wall of upper.walls) {
    const L = wall.length;
    const face = new THREE.Shape([[-L / 2, wall.floor], [L / 2, wall.floor], ...wallTop(dims, wall, wall.floor).toReversed()].map(([x, y]) => new THREE.Vector2(x, y)));
    const mesh = surface(scaleUv(new THREE.ShapeGeometry(face), (x) => (x + L / 2) / W, (y) => y / H), materials.wall);
    mesh.position.set(wall.x, 0, wall.z);
    mesh.rotation.y = wallTurn(wall);
    on(wall.id, mesh);
  }
}

// One surface of the roof, seen from inside the room.
function slope({ spots, plane: [a, b], level }, { width: W, height: H, depth: D }) {
  const flat = spots.map(({ x, z }) => new THREE.Vector2(x, z));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(spots.flatMap(({ x, y, z }) => [x, y, z]), 3));
  // The texture of a slope runs along it and up, in the same size as on the walls.
  const steep = Math.hypot(a, b);
  const uv = level ? ({ x, z }) => [(x + W / 2) / W, (z + D / 2) / D] : ({ x, z }) => [(x * b - z * a) / steep / W, (((x * a + z * b) / steep) * Math.hypot(1, steep)) / H];
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(spots.flatMap(uv), 2));
  geometry.setIndex(THREE.ShapeUtils.triangulateShape(flat, []).flat());
  geometry.computeVertexNormals();
  return geometry;
}

// A window in the slope: its width runs level, its length up along the roof.
function drawSkylight({ x, z, width, long }, side, dims, { materials, box, surface, on }) {
  if (!side) return;
  const normal = new THREE.Vector3(...side.normal);
  const across = new THREE.Vector3(normal.z, 0, -normal.x);
  if (across.length() < 0.05) across.set(1, 0, 0);
  across.normalize();
  const group = new THREE.Group();
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, new THREE.Vector3().crossVectors(normal, across), normal));
  group.position.set(x, heightAt(dims, { x, z }), z);
  const put = (mesh, px, py, pz) => {
    mesh.position.set(px, py, pz);
    group.add(mesh);
  };
  put(surface(new THREE.PlaneGeometry(width, long), materials.glass), 0, 0, 0.006);
  for (const end of [-1, 1]) {
    put(box(0.05, long + 0.1, 0.05, materials.white), (end * (width + 0.05)) / 2, 0, 0.025);
    put(box(width, 0.05, 0.05, materials.white), 0, (end * (long + 0.05)) / 2, 0.025);
  }
  on('skylight', group);
}

// An extra floor: wooden edges, and boards you can look through so the room below stays visible.
const BEAM = 0.1;
function drawLoft({ x, z, width, depth, height }, { materials, box, on }) {
  const boards = box(width - 0.02, 0.03, depth - 0.02, materials.loft);
  boards.castShadow = false;
  boards.position.set(x, height - 0.015, z);
  on('loft', boards);
  for (const end of [-1, 1]) {
    const long = box(width, BEAM, 0.06, materials.wood);
    long.position.set(x, height - BEAM / 2, z + end * (depth / 2 - 0.03));
    const short = box(0.06, BEAM, depth, materials.wood);
    short.position.set(x + end * (width / 2 - 0.03), height - BEAM / 2, z);
    on('loft', long, short);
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
