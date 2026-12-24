// How the furniture for a scanned room is drawn (feedback Ilian, 23 Dec): simple shapes that take any size.
// Every piece is built around its own centre: x across (w), y up from its bottom (h), back at -d/2, front at d/2.
// Only drawing, so not tested in jsdom: checked in the browser. The other pieces are drawn in room-webgl.js.
import * as THREE from 'three';

// userData.detail: left out while the piece is see-through, or it becomes a blur.
// kit: { add(mesh, x, y, z), box(w, h, d, material), main (the chosen colour), mats }.
const cylinder = (top, bottom, h, material, sides = 40) => new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, sides), material);

// A soft block with rounded edges, for cushions, mattresses and a bath.
function soft(w, h, d, material, radius = 0.05) {
  const r = Math.min(radius, w / 2 - 0.001, d / 2 - 0.001, h / 2 - 0.001);
  const [x, z] = [w / 2 - r, d / 2 - r];
  const shape = new THREE.Shape();
  shape.absarc(x, z, r, 0, Math.PI / 2);
  shape.absarc(-x, z, r, Math.PI / 2, Math.PI);
  shape.absarc(-x, -z, r, Math.PI, Math.PI * 1.5);
  shape.absarc(x, -z, r, Math.PI * 1.5, Math.PI * 2);
  const bevel = Math.min(r, h / 2) * 0.6;
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * bevel, bevelSize: 0, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 });
  geometry.translate(0, 0, -(h - 2 * bevel) / 2);
  geometry.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geometry, material);
}

function legs({ add, box }, w, d, h, thick, material) {
  const [x, z] = [w / 2 - thick, d / 2 - thick];
  for (const i of [-1, 1]) for (const k of [-1, 1]) add(box(thick, h, thick, material), i * x, h / 2, k * z);
}

// The front of an appliance: a body, a line around the door and a handle.
function appliance(kit, { w, d, h }) {
  const { add, box, main, mats } = kit;
  add(box(w - 0.006, h, d - 0.03, main), 0, h / 2, -0.015);
  add(box(w - 0.02, h - 0.03, 0.025, main), 0, h / 2 + 0.005, d / 2 - 0.0125);
  add(box(w - 0.006, 0.05, 0.004, mats.black), 0, 0.025, d / 2 - 0.02);
}
const bar = ({ add, box, mats }, long, y, z, upright = false, x = 0) => add(box(upright ? 0.018 : long, upright ? long : 0.018, 0.03, mats.chrome), x, y, z);

const DRAW = {
  hoekzetel(kit, { w, d, h }) {
    const { add, main, mats, box } = kit;
    const seat = Math.min(0.95, d * 0.6);
    const chaise = Math.min(1.0, w * 0.4);
    const back = 0.2;
    add(soft(w, 0.24, seat, main), 0, 0.2, -d / 2 + seat / 2);
    add(soft(chaise, 0.24, d, main), -w / 2 + chaise / 2, 0.2, 0);
    add(soft(w, h - 0.1, back, main, 0.08), 0, 0.1 + (h - 0.1) / 2, -d / 2 + back / 2);
    add(soft(back, h - 0.22, d, main, 0.08), -w / 2 + back / 2, 0.1 + (h - 0.22) / 2, 0);
    add(soft(0.18, 0.5, seat, main, 0.07), w / 2 - 0.09, 0.33, -d / 2 + seat / 2);
    add(soft(chaise - back - 0.02, 0.14, d - back - 0.04, main), -w / 2 + back + (chaise - back) / 2, 0.39, back / 2);
    const rest = w - chaise - 0.18;
    for (const i of [0, 1]) add(soft(rest / 2 - 0.02, 0.14, seat - back - 0.02, main), -w / 2 + chaise + rest * (i + 0.5) / 2, 0.39, -d / 2 + back + (seat - back) / 2);
    for (const [x, z] of [[-w / 2 + 0.1, -d / 2 + 0.1], [w / 2 - 0.1, -d / 2 + 0.1], [-w / 2 + 0.1, d / 2 - 0.1], [-w / 2 + chaise - 0.1, d / 2 - 0.1], [w / 2 - 0.1, -d / 2 + seat - 0.1]]) add(box(0.04, 0.08, 0.04, mats.black), x, 0.04, z);
  },
  fauteuil(kit, { w, d, h }) {
    const { add, main, mats } = kit;
    const arm = Math.min(0.14, w * 0.18);
    add(soft(w - 0.02, 0.2, d - 0.04, main), 0, 0.24, 0);
    add(soft(w - 2 * arm - 0.02, 0.14, d - 0.24, main, 0.06), 0, 0.41, 0.08);
    add(soft(w - 0.02, h - 0.16, 0.2, main, 0.09), 0, 0.16 + (h - 0.16) / 2, -d / 2 + 0.1);
    for (const i of [-1, 1]) add(soft(arm, 0.46, d - 0.02, main, 0.06), i * (w / 2 - arm / 2), 0.39, 0);
    legs(kit, w - 0.08, d - 0.08, 0.15, 0.035, mats.wood);
  },
  eettafel(kit, { w, d, h }) {
    const { add, box, main } = kit;
    add(box(w, 0.04, d, main), 0, h - 0.02, 0);
    legs(kit, w - 0.06, d - 0.06, h - 0.04, 0.06, main);
  },
  salontafel(kit, { w, d, h }) {
    const { add, main, mats } = kit;
    add(soft(w, 0.05, d, main, 0.08), 0, h - 0.025, 0);
    legs(kit, w - 0.1, d - 0.1, h - 0.05, 0.03, mats.black);
  },
  rondetafel({ add, main, mats }, { w, d, h }) {
    add(cylinder(0.5, 0.5, 0.04, main, 64), 0, h - 0.02, 0).scale.set(w, 1, d);
    add(cylinder(0.04, 0.05, h - 0.06, mats.black), 0, (h - 0.06) / 2, 0);
    add(cylinder(0.5, 0.5, 0.03, mats.black, 48), 0, 0.015, 0).scale.set(w * 0.5, 1, d * 0.5);
  },
  stoel(kit, { w, d, h }) {
    const { add, main } = kit;
    const seat = Math.min(0.46, h * 0.6);
    add(soft(w, 0.045, d - 0.04, main, 0.06), 0, seat, 0.02);
    legs(kit, w - 0.02, d - 0.06, seat - 0.02, 0.032, main);
    const back = add(soft(w - 0.02, (h - seat) * 0.6, 0.03, main, 0.015), 0, h - (h - seat) * 0.3, -d / 2 + 0.025);
    back.castShadow = true;
    for (const i of [-1, 1]) add(kit.box(0.026, h - seat, 0.026, main), i * (w / 2 - 0.05), seat + (h - seat) / 2, -d / 2 + 0.03);
  },
  kruk({ add, main, mats }, { w, d, h }) {
    add(cylinder(0.5, 0.48, 0.045, main), 0, h - 0.0225, 0).scale.set(w, 1, d);
    for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const leg = add(cylinder(0.013, 0.013, h - 0.04, mats.black, 12), i * w * 0.32, (h - 0.04) / 2, k * d * 0.32);
      leg.rotation.set(-k * 0.08, 0, i * 0.08);
    }
  },
  bureaustoel(kit, { w, d, h }) {
    const { add, box, main, mats } = kit;
    const seat = Math.min(0.48, h * 0.5);
    add(soft(w * 0.8, 0.08, d * 0.78, main, 0.08), 0, seat, 0);
    add(soft(w * 0.72, h - seat - 0.12, 0.07, main, 0.03), 0, seat + 0.12 + (h - seat - 0.12) / 2, -d * 0.36);
    add(box(0.05, 0.26, 0.03, mats.black), 0, seat + 0.08, -d * 0.4);
    add(cylinder(0.028, 0.028, seat - 0.08, mats.chrome, 16), 0, seat / 2 + 0.02, 0);
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2;
      const [x, z] = [Math.sin(angle) * w * 0.22, Math.cos(angle) * w * 0.22];
      add(box(0.04, 0.03, w * 0.44, mats.black), x, 0.08, z).rotation.y = angle;
      add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), mats.black), x * 1.95, 0.03, z * 1.95);
    }
  },
  boekenkast({ add, box, main, mats }, { w, d, h }) {
    const board = 0.022;
    for (const i of [-1, 1]) add(box(board, h, d, main), i * (w / 2 - board / 2), h / 2, 0);
    add(box(w - 2 * board, h, 0.01, main), 0, h / 2, -d / 2 + 0.005);
    const rows = Math.max(1, Math.round(h / 0.36));
    const books = [mats.blue, mats.paper, mats.red, mats.wood, mats.leaf];
    for (let row = 0; row <= rows; row += 1) {
      const y = board / 2 + ((h - board) * row) / rows;
      add(box(w - 2 * board, board, d, main), 0, y, 0);
      if (row === rows) continue;
      // Some books on every shelf, always the same ones.
      const high = (h - board) / rows - board;
      for (let x = -w / 2 + 0.05, i = row * 3; x < w * (row % 2 ? 0.05 : 0.28); i += 1) {
        const thick = 0.025 + ((i * 7) % 4) * 0.007;
        const tall = high * (0.6 + ((i * 5) % 4) * 0.08);
        add(box(thick, tall, d * 0.62, books[(i * 3) % books.length]), x + thick / 2, y + board / 2 + tall / 2, -d * 0.08).userData.detail = true;
        x += thick + 0.003;
      }
    }
  },
  bed(kit, { w, d, h }) {
    const { add, box, main, mats } = kit;
    const lying = Math.min(0.55, Math.max(0.3, h * 0.6));
    add(box(w, lying - 0.18, d - 0.06, main), 0, (lying - 0.18) / 2 + 0.03, 0.03);
    add(soft(w - 0.04, 0.2, d - 0.1, mats.paper, 0.07), 0, lying - 0.08, 0.03);
    add(soft(w + 0.01, 0.1, d * 0.62, mats.linen, 0.05), 0, lying, d * 0.19);
    add(soft(w, Math.max(h, lying + 0.2), 0.06, main, 0.03), 0, Math.max(h, lying + 0.2) / 2, -d / 2 + 0.03);
    const pillows = w > 1.2 ? 2 : 1;
    const wide = (w - 0.12) / pillows;
    for (let i = 0; i < pillows; i += 1) add(soft(wide - 0.06, 0.13, 0.4, mats.paper, 0.06), -w / 2 + 0.06 + wide * (i + 0.5), lying + 0.07, -d / 2 + 0.32);
  },
  koelkast(kit, size) {
    appliance(kit, size);
    const { w, d, h } = size;
    const tall = h > 1.2;
    if (tall) kit.add(kit.box(w - 0.02, 0.008, 0.004, kit.mats.black), 0, h * 0.36, d / 2 + 0.001);
    bar(kit, tall ? 0.4 : 0.25, tall ? h * 0.58 : h * 0.68, d / 2 + 0.018, true, -w / 2 + 0.07);
    if (tall) bar(kit, 0.25, h * 0.24, d / 2 + 0.018, true, -w / 2 + 0.07);
  },
  oven(kit, size) {
    appliance(kit, size);
    const { w, d, h } = size;
    kit.add(kit.box(w - 0.1, h * 0.52, 0.008, kit.mats.screen), 0, h * 0.4, d / 2 + 0.002);
    bar(kit, w - 0.12, h * 0.74, d / 2 + 0.025);
    knobs(kit, size, h * 0.88);
  },
  fornuis(kit, size) {
    DRAW.oven(kit, size);
    const { w, d, h } = size;
    kit.add(kit.box(w, 0.014, d - 0.02, kit.mats.screen), 0, h + 0.004, -0.01);
    for (const [i, k, r] of [[-1, -1, 0.075], [1, -1, 0.095], [-1, 1, 0.095], [1, 1, 0.075]]) kit.add(cylinder(r, r, 0.004, kit.mats.groove), i * w * 0.24, h + 0.013, k * d * 0.22 - 0.01);
  },
  vaatwasser(kit, size) {
    appliance(kit, size);
    const { w, d, h } = size;
    kit.add(kit.box(w - 0.03, 0.09, 0.004, kit.mats.black), 0, h - 0.07, d / 2 + 0.001);
    bar(kit, w - 0.16, h - 0.16, d / 2 + 0.018);
  },
  wasmachine(kit, size) {
    appliance(kit, size);
    const { w, d, h } = size;
    const r = Math.min(w * 0.33, h * 0.25);
    const ring = (radius, deep, material, z) => { kit.add(cylinder(radius, radius, deep, material, 48), 0, h * 0.45, z).rotation.x = Math.PI / 2; };
    ring(r, 0.04, kit.mats.chrome, d / 2 + 0.01);
    ring(r * 0.78, 0.045, kit.mats.screen, d / 2 + 0.012);
    kit.add(kit.box(w * 0.34, 0.07, 0.004, kit.mats.black), w * 0.24, h - 0.08, d / 2 + 0.002);
    knob(kit, -w * 0.05, h - 0.08, d / 2 + 0.01, 0.03);
  },
  lavabo({ add, box, mats }, { w, d, h }) {
    // Low ones stand on a foot; a flat one is the basin in a worktop.
    const deep = Math.min(0.17, h);
    if (h > 0.5) add(cylinder(0.09, 0.12, h - deep, mats.ceramic), 0, (h - deep) / 2, -d / 2 + 0.16);
    add(soft(w, deep, d, mats.ceramic, 0.09), 0, h - deep / 2, 0);
    add(cylinder(0.5, 0.42, 0.012, mats.groove, 48), 0, h, 0.04).scale.set(w * 0.72, 1, d * 0.62);
    add(cylinder(0.016, 0.016, 0.14, mats.chrome, 16), 0, h + 0.07, -d / 2 + 0.06);
    add(box(0.022, 0.022, 0.12, mats.chrome), 0, h + 0.13, -d / 2 + 0.11);
  },
  toilet({ add, box, mats }, { w, d, h }) {
    const sit = Math.min(0.42, h * 0.55);
    const tank = 0.17;
    add(soft(w, h - sit, tank, mats.ceramic, 0.04), 0, sit + (h - sit) / 2, -d / 2 + tank / 2);
    add(cylinder(0.5, 0.34, sit - 0.03, mats.ceramic, 48), 0, (sit - 0.03) / 2, tank / 2).scale.set(w * 0.94, 1, d - tank);
    add(soft(w * 0.6, sit - 0.04, tank + 0.12, mats.ceramic, 0.04), 0, (sit - 0.04) / 2, -d / 2 + tank / 2 + 0.04);
    add(cylinder(0.5, 0.5, 0.035, mats.paper, 48), 0, sit, tank / 2).scale.set(w * 0.98, 1, d - tank + 0.01);
    add(box(0.06, 0.012, 0.035, mats.chrome), 0, h + 0.006, -d / 2 + tank / 2);
  },
  bad({ add, box, mats }, { w, d, h }) {
    add(soft(w, h, d, mats.ceramic, 0.1), 0, h / 2, 0);
    add(soft(w - 0.14, 0.02, d - 0.14, mats.water, 0.2), 0, h + 0.002, 0);
    add(cylinder(0.018, 0.018, 0.14, mats.chrome, 16), -w / 2 + 0.05, h + 0.07, 0);
    add(box(0.14, 0.024, 0.024, mats.chrome), -w / 2 + 0.11, h + 0.13, 0);
  },
  haard({ add, box, mats }, { w, d, h }) {
    add(box(w, 0.06, d, mats.wood), 0, h - 0.03, 0);
    const side = Math.min(0.24, w * 0.2);
    for (const i of [-1, 1]) add(box(side, h - 0.06, d - 0.06, mats.white), i * (w / 2 - side / 2 - 0.02), (h - 0.06) / 2, -0.02);
    add(box(w - 0.04, h * 0.28, d - 0.06, mats.white), 0, h - 0.06 - h * 0.14, -0.02);
    add(box(w - 2 * side, h * 0.66, 0.03, mats.black), 0, h * 0.33, -d / 2 + 0.05);
    for (const [x, y, turn] of [[-0.1, 0.06, 0.2], [0.1, 0.06, -0.2], [0, 0.15, 0.5]]) {
      const log = add(cylinder(0.045, 0.045, w * 0.35, mats.wood, 16), x * w, y, 0);
      log.rotation.set(0, turn, Math.PI / 2);
    }
  },
  // A mattress on the floor or on slats: no frame and no headboard, only the bedding.
  matras({ add, box, main, mats }, { w, d, h }) {
    const slats = Math.min(0.08, h * 0.3);
    for (let i = 0; i < 9; i += 1) add(box(w - 0.04, slats, 0.06, mats.wood), 0, slats / 2, -d / 2 + 0.08 + (i * (d - 0.16)) / 8);
    add(soft(w, h - slats, d, mats.paper, 0.06), 0, slats + (h - slats) / 2, 0);
    add(soft(w + 0.03, 0.07, d * 0.64, main, 0.03), 0, h, d * 0.18);
    const pillows = w > 1.2 ? 2 : 1;
    const wide = (w - 0.12) / pillows;
    for (let i = 0; i < pillows; i += 1) add(soft(wide - 0.06, 0.12, 0.4, mats.linen, 0.05), -w / 2 + 0.06 + wide * (i + 0.5), h + 0.05, -d / 2 + 0.3);
  },
  trap({ add, box, mats }, { w, d, h }) {
    // A steep stair to an extra floor: open treads between two wooden sides.
    if (h / d > 1.3) {
      const count = Math.max(2, Math.round(h / 0.27));
      for (let i = 1; i < count; i += 1) add(box(w - 0.06, 0.035, 0.2, mats.wood), 0, (h * i) / count, d / 2 - (d * i) / count);
      for (const i of [-1, 1]) add(box(0.035, Math.hypot(h, d), 0.14, mats.wood), i * (w / 2 - 0.018), h / 2, 0).rotation.x = -Math.atan2(d, h);
      return;
    }
    const steps = Math.max(2, Math.round(h / 0.19));
    for (let i = 0; i < steps; i += 1) {
      const [high, deep] = [h / steps, d / steps];
      const z = d / 2 - deep * (i + 0.5);
      add(box(w - 0.04, high * (i + 1) - 0.03, deep, mats.white), 0, (high * (i + 1) - 0.03) / 2, z);
      add(box(w, 0.03, deep + 0.02, mats.wood), 0, high * (i + 1) - 0.015, z);
    }
  },
  blok({ add, main }, { w, d, h }) {
    add(soft(w, h, d, main, 0.02), 0, h / 2, 0);
  },
};

function knob({ add, mats }, x, y, z, r = 0.02) {
  add(cylinder(r, r, 0.025, mats.chrome, 20), x, y, z).rotation.x = Math.PI / 2;
}
function knobs(kit, { w, d }, y) {
  for (const i of [-1.5, -0.5, 0.5, 1.5]) knob(kit, i * w * 0.18, y, d / 2 + 0.01);
}

// Draws the piece and answers true, or false when it is one of the pieces of room-webgl.js.
export function drawPiece(piece, kit) {
  const draw = Object.hasOwn(DRAW, piece.id) && DRAW[piece.id];
  if (draw) draw(kit, piece);
  return Boolean(draw);
}
