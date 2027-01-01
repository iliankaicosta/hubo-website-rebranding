// Draws the room of a photo (photo-rooms.js) in the realistic room: its windows and doors, its lamp and its
// furniture (feedback Ilian, 27 Dec). Only drawing, so not tested in jsdom: checked in the browser next to the photo.
// Every piece is built around its own centre: x across (w), y up from its bottom (h), back at -d/2, front at d/2.
import * as THREE from 'three';
import { wallsOf, wallTurn } from './room-shape.js';
import { soft } from './room-pieces.js';

const DEG = Math.PI / 180;
const cylinder = (top, bottom, h, material, sides = 32) => new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, sides), material);

// The materials of one photo room; made once, freed with the scene (room-webgl.js, dispose).
export function createPhotoRoom(document, { photo, materials, mats, box, environment }) {
  const kept = new Map();
  const keep = (key, make) => {
    if (!kept.has(key)) kept.set(key, make());
    return kept.get(key);
  };
  const plain = (color, roughness = 0.6, more = {}) => keep(`${color}-${roughness}-${more.metalness ?? 0}`, () => new THREE.MeshStandardMaterial({ color, roughness, ...more }));
  // A drawn pattern. over: how many meters one repeat covers, for shapes that carry their measures as texture places.
  const drawn = (name, size, draw, { over = 1, roughness = 0.9, glow = 0 } = {}) => keep(name, () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
    draw(canvas.getContext('2d'), size);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1 / over, 1 / over);
    return new THREE.MeshStandardMaterial({ map, roughness, ...(glow && { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow }) });
  });
  const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // What you see through the windows: soft trees and light, or only bright white.
  const outside = () => photo.look.outside === 'garden'
    ? drawn('garden', 512, (ctx, s) => {
      const sky = ctx.createLinearGradient(0, 0, 0, s);
      [[0, '#f4f6f2'], [0.45, '#dfe8d6'], [0.75, '#a9c088'], [1, '#c9cdb6']].forEach(([at, colour]) => sky.addColorStop(at, colour));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, s, s);
      const rnd = seeded(5);
      for (let i = 0; i < 420; i += 1) {
        const y = s * (0.12 + rnd() * 0.8);
        ctx.fillStyle = ['rgba(120,150,80,.2)', 'rgba(160,185,115,.24)', 'rgba(240,244,228,.28)', 'rgba(90,120,66,.16)'][i % 4];
        ctx.beginPath();
        ctx.arc(rnd() * s, y, 6 + rnd() * 24, 0, 7);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(105,95,80,.55)';
      for (const [x, lean, width] of [[0.24, 0.05, 15], [0.7, -0.07, 10], [0.88, 0.03, 6]]) {
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x * s, s);
        ctx.quadraticCurveTo((x + lean) * s, s * 0.5, (x + lean * 2.4) * s, 0);
        ctx.stroke();
      }
    }, { roughness: 0.2, glow: 0.62 })
    : plain('#ffffff', 0.3, { emissive: 0xffffff, emissiveIntensity: 0.75 });

  const stripes = () => drawn('stripes', 256, (ctx, s) => {
    const bands = [['#1f2c4a', 5], ['#c9a878', 1], ['#7d3b35', 2], ['#c9a878', 1], ['#35594f', 5], ['#c9a878', 1], ['#1f2c4a', 3], ['#a9653f', 2]];
    const total = bands.reduce((sum, [, wide]) => sum + wide, 0);
    let x = 0;
    for (const [colour, wide] of bands) {
      ctx.fillStyle = colour;
      ctx.fillRect(x, 0, (wide / total) * s + 1, s);
      x += (wide / total) * s;
    }
  }, { over: 0.34 });
  const spotted = () => drawn('leopard', 256, (ctx, s) => {
    ctx.fillStyle = '#a89c8d';
    ctx.fillRect(0, 0, s, s);
    const rnd = seeded(9);
    ctx.strokeStyle = '#2d2723';
    for (let i = 0; i < 150; i += 1) {
      ctx.lineWidth = 4 + rnd() * 3;
      const turn = rnd() * 6;
      ctx.beginPath();
      ctx.arc(rnd() * s, rnd() * s, 5 + rnd() * 4, turn, turn + 4);
      ctx.stroke();
    }
  }, { over: 0.3 });
  const kilim = () => drawn('kilim', 512, (ctx, s) => {
    const rows = 24;
    const step = s / rows;
    for (let i = 0; i < rows; i += 1) {
      ctx.fillStyle = ['#7a4a4b', '#6a4550', '#4b4654', '#85605a'][i % 4];
      ctx.fillRect(0, i * step, s, step + 1);
      ctx.fillStyle = ['#b79a86', '#3d3a47', '#a5716a'][i % 3];
      const parts = [32, 16, 24][i % 3];
      for (let k = 0; k < parts; k += 1) {
        const x = (k * s) / parts;
        ctx.beginPath();
        ctx.moveTo(x, (i + 0.5) * step);
        ctx.lineTo(x + s / parts / 2, (i + 0.2) * step);
        ctx.lineTo(x + s / parts, (i + 0.5) * step);
        ctx.lineTo(x + s / parts / 2, (i + 0.8) * step);
        ctx.fill();
      }
    }
  });
  const diamonds = () => drawn('diamonds', 128, (ctx, s) => {
    ctx.fillStyle = '#d5d2cc';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#2e2e33';
    for (const [x, y] of [[0.25, 0.25], [0.75, 0.75]]) {
      ctx.beginPath();
      ctx.moveTo(x * s, (y - 0.2) * s);
      ctx.lineTo((x + 0.2) * s, y * s);
      ctx.lineTo(x * s, (y + 0.2) * s);
      ctx.lineTo((x - 0.2) * s, y * s);
      ctx.fill();
    }
  }, { over: 0.12 });
  const greyWood = () => drawn('greywood', 256, (ctx, s) => {
    ctx.fillStyle = '#7f7a75';
    ctx.fillRect(0, 0, s, s);
    const rnd = seeded(3);
    for (let i = 0; i < 130; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(50,46,43,.22)' : 'rgba(190,184,176,.2)';
      ctx.fillRect(0, rnd() * s, s, 1 + rnd() * 3);
    }
  }, { over: 0.8, roughness: 0.7 });
  // A golden tree of thin lines on black, another one for each poster.
  const network = (n) => drawn(`network${n}`, 256, (ctx, s) => {
    ctx.fillStyle = '#17181d';
    ctx.fillRect(0, 0, s, s);
    const rnd = seeded(20 + n * 13);
    const grow = (x, y, angle, long, wide) => {
      if (wide < 0.4) return;
      const [x2, y2] = [x + Math.cos(angle) * long, y + Math.sin(angle) * long];
      ctx.strokeStyle = '#c9a55e';
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      for (let i = 0; i < 2; i += 1) grow(x2, y2, angle + (rnd() - 0.5) * 1.7, long * (0.72 + rnd() * 0.2), wide * 0.72);
    };
    for (let i = 0; i < 9; i += 1) grow(s / 2, s * 0.47, (i / 9) * Math.PI * 2 + rnd(), s * 0.09, 2.6);
  });
  const snapshots = (rows, paper) => drawn(`snapshots${rows}`, 256, (ctx, s) => {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < rows; i += 1) {
      const [y, high] = [s * (0.08 + (i * 0.86) / rows), (s * 0.74) / rows];
      ctx.fillStyle = ['#a8483f', '#4e5a63', '#8a6a52', '#b9a48c'][i % 4];
      ctx.fillRect(s * 0.2, y, s * 0.6, high);
      ctx.fillStyle = '#d9b397';
      ctx.beginPath();
      ctx.arc(s * 0.5, y + high * 0.45, high * 0.24, 0, 7);
      ctx.fill();
    }
  });
  const flower = () => drawn('flower', 256, (ctx, s) => {
    ctx.fillStyle = '#6f6c50';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#3f4a33';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(s * 0.3, s * 0.95);
    ctx.quadraticCurveTo(s * 0.75, s * 0.6, s * 0.45, s * 0.12);
    ctx.stroke();
    const rnd = seeded(4);
    for (let i = 0; i < 26; i += 1) {
      ctx.fillStyle = i % 3 ? '#d8c9b4' : '#a9625a';
      ctx.beginPath();
      ctx.arc(s * (0.3 + rnd() * 0.42), s * (0.12 + rnd() * 0.65), 6 + rnd() * 9, 0, 7);
      ctx.fill();
    }
  });

  // Texture places in meters, so a pattern is as large on every side of a block.
  const inMeters = (mesh, w, h, d, [over, high] = [1, 1]) => {
    const { uv } = mesh.geometry.attributes;
    const sides = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let i = 0; i < uv.count; i += 1) {
      const [a, b] = sides[Math.floor(i / 4)];
      uv.setXY(i, (uv.getX(i) * a) / over, (uv.getY(i) * b) / high);
    }
    return mesh;
  };
  const clothBox = (w, h, d, material) => inMeters(box(w, h, d, material), w, h, d);
  const { width: roomW, height: roomH } = { width: photo.room.width, height: photo.room.height };
  const tiled = (w, h, d) => inMeters(box(w, h, d, materials.wall), w, h, d, [roomW, roomH]); // the wall texture runs over the whole room
  const chrome = keep('chrome', () => new THREE.MeshStandardMaterial({ color: 0xd8dadb, roughness: 0.18, metalness: 0.9, envMap: environment, envMapIntensity: 1.3 }));
  const glass = keep('pane', () => new THREE.MeshStandardMaterial({ color: 0xdfeaec, roughness: 0.05, transparent: true, opacity: 0.32, depthWrite: false }));
  // A mirror shows the room across: white tiles, the ceiling and the door. low: the cabinet doors, which show the floor.
  const mirror = (low) => drawn(low ? 'mirror-low' : 'mirror', 512, (ctx, s) => {
    const light = ctx.createLinearGradient(0, 0, s, s);
    light.addColorStop(0, '#dfe2e2');
    light.addColorStop(0.5, '#f1f2f1');
    light.addColorStop(1, '#d3d7d7');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#a9adae';
    ctx.lineWidth = 2;
    const line = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1 * s, y1 * s); ctx.lineTo(x2 * s, y2 * s); ctx.stroke(); };
    if (low) {
      for (let i = 0; i < 4; i += 1) line(0, i * 0.12, 1, i * 0.12);
      for (let i = 0; i <= 3; i += 1) line(i / 3, 0, i / 3, 0.42);
      for (let i = 0; i < 5; i += 1) line(0, 0.42 + i * i * 0.032, 1, 0.42 + i * i * 0.032);
      for (let i = -3; i < 7; i += 1) line(0.5 + (i - 1.5) * 0.2, 0.42, 0.5 + (i - 1.5) * 0.5, 1);
      return;
    }
    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, s, s * 0.2);
    for (let i = 0; i < 6; i += 1) line(0, 0.2 + i * 0.16, 1, 0.2 + i * 0.16);
    for (let i = 0; i < 16; i += 1) line(i / 15, 0.2, i / 15, 1);
    ctx.lineWidth = 5;
    line(0, 0.36, 1, 0.36);
    ctx.fillStyle = '#e6e0d3';
    ctx.fillRect(s * 0.16, s * 0.3, s * 0.24, s * 0.7);
    ctx.fillStyle = '#f2eee4';
    ctx.fillRect(s * 0.175, s * 0.33, s * 0.21, s * 0.67);
  }, { roughness: 0.22, glow: 0.12 });
  const darkWood = plain('#4a2a1c', 0.45);
  const warmWood = plain('#8a5a36', 0.5);
  const gold = plain('#a37b41', 0.4, { metalness: 0.4 });

  // Upholstery in simple soft parts: seat, back and arms, in one cloth.
  function couch(add, { w, d, h }, cloth, { arm = 0.18, seats = 3, legs = chrome, armTop = 0.62 } = {}) {
    add(soft(w - 0.02, 0.26, d - 0.04, cloth, 0.05), 0, 0.25, 0);
    const long = (w - 2 * arm) / seats;
    for (let i = 0; i < seats; i += 1) {
      const x = -w / 2 + arm + long * (i + 0.5);
      add(soft(long - 0.015, 0.16, d - 0.24, cloth, 0.06), x, 0.44, 0.09);
      add(soft(long - 0.015, h - 0.42, 0.24, cloth, 0.09), x, 0.42 + (h - 0.42) / 2, -d / 2 + 0.2).rotation.x = -0.1;
    }
    add(soft(w - 0.04, h - 0.18, 0.14, cloth, 0.06), 0, 0.12 + (h - 0.18) / 2, -d / 2 + 0.08);
    for (const i of [-1, 1]) add(soft(arm, armTop - 0.1, d - 0.02, cloth, 0.07), i * (w / 2 - arm / 2), 0.1 + (armTop - 0.1) / 2, 0);
    for (const i of [-1, 1]) for (const k of [-1, 1]) add(cylinder(0.018, 0.012, 0.13, legs, 12), i * (w / 2 - 0.1), 0.065, k * (d / 2 - 0.1));
  }
  const cushion = (add, x, y, z, size, cloth, turn = 0) => {
    const mesh = add(soft(size, size, 0.13, cloth, 0.06), x, y, z);
    mesh.rotation.set(-0.3, turn, 0);
    return mesh;
  };
  const framed = (add, { w, d, h }, edge, picture, rim = 0.03) => {
    add(box(w, h, d, edge), 0, h / 2, 0);
    add(new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * rim, h - 2 * rim), picture), 0, h / 2, d / 2 + 0.002);
  };
  // A leg turned on a lathe.
  const turned = (h, material, thick = 0.03) => new THREE.Mesh(new THREE.LatheGeometry([[0.5, 0], [0.8, 0.12], [0.45, 0.2], [1, 0.38], [0.6, 0.55], [1, 0.62], [0.6, 0.7], [0.9, 1]].map(([r, y]) => new THREE.Vector2(r * thick, y * h)), 16), material);

  const DRAW = {
  // The striped sofa with its curved back and rolled arms.
  camelback(add, { w, d, h }) {
    const cloth = stripes();
    add(clothBox(w - 0.22, 0.2, d - 0.14, cloth), 0, 0.31, 0.02);
    add(clothBox(w - 0.3, 0.12, d - 0.24, cloth), 0, 0.46, 0.08);
    const back = new THREE.Shape();
    const half = w / 2 - 0.06;
    back.moveTo(-half, 0);
    back.lineTo(half, 0);
    back.lineTo(half, 0.28);
    back.bezierCurveTo(half * 0.72, 0.3, half * 0.55, h - 0.38, 0, h - 0.38);
    back.bezierCurveTo(-half * 0.55, h - 0.38, -half * 0.72, 0.3, -half, 0.28);
    const shape = new THREE.Mesh(new THREE.ExtrudeGeometry(back, { depth: 0.12, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 20 }), cloth);
    add(shape, 0, 0.36, -d / 2 + 0.06).rotation.x = -0.1;
    for (const i of [-1, 1]) {
      add(clothBox(0.12, 0.42, d - 0.12, cloth), i * (w / 2 - 0.1), 0.42, 0);
      add(cylinder(0.09, 0.09, d - 0.08, cloth), i * (w / 2 - 0.09), 0.66, 0).rotation.x = Math.PI / 2;
      for (const k of [-1, 1]) add(turned(0.22, darkWood, 0.035), i * (w / 2 - 0.12), 0, k * (d / 2 - 0.12));
    }
    cushion(add, -0.1, 0.72, -0.12, 0.42, plain('#6fa3a0', 0.95), 0.15);
    cushion(add, 0.02, 0.66, 0.04, 0.4, plain('#e6dfd0', 1), -0.1);
  },
  // The orange velvet armchair with wings.
  wingchair(add, { w, d, h }) {
    const cloth = plain('#a8662a', 0.85);
    add(soft(w - 0.06, 0.2, d - 0.1, cloth, 0.07), 0, 0.33, 0.02);
    add(soft(w - 0.26, 0.13, d - 0.24, cloth, 0.06), 0, 0.47, 0.08);
    add(soft(w - 0.12, h - 0.34, 0.16, cloth, 0.07), 0, 0.34 + (h - 0.34) / 2, -d / 2 + 0.12).rotation.x = -0.12;
    for (const i of [-1, 1]) {
      add(soft(0.12, 0.36, d - 0.12, cloth, 0.06), i * (w / 2 - 0.08), 0.46, 0.02);
      add(soft(0.08, h - 0.72, 0.3, cloth, 0.04), i * (w / 2 - 0.1), 0.62 + (h - 0.72) / 2, -d / 2 + 0.2);
      for (const k of [-1, 1]) add(turned(0.25, darkWood, 0.035), i * (w / 2 - 0.1), 0, k * (d / 2 - 0.12));
    }
  },
  turnedtable(add, { w, d, h }) {
    add(soft(w, 0.035, d, warmWood, 0.03), 0, h - 0.018, 0);
    for (const i of [-1, 0, 1]) {
      for (const k of [-1, 1]) add(turned(h - 0.03, darkWood, 0.028), i * (w / 2 - 0.16), 0, k * (d / 2 - 0.1)).rotation.x = -k * 0.08;
      add(box(0.03, 0.03, d - 0.18, darkWood), i * (w / 2 - 0.16), 0.13, 0);
    }
    add(box(w - 0.32, 0.03, 0.03, darkWood), 0, 0.13, 0);
    add(box(0.32, 0.025, 0.24, plain('#d9d6cf')), 0.18, h + 0.013, 0.02).rotation.y = 0.2;
    add(box(0.27, 0.02, 0.2, plain('#f1efe9')), 0.19, h + 0.036, 0.02).rotation.y = 0.05;
    add(cylinder(0.042, 0.036, 0.09, plain('#ece8dd', 0.3)), -0.26, h + 0.045, 0.06);
  },
  rug(add, { w, d }) {
    add(box(w, 0.008, d, kilim()), 0, 0.004, 0).userData.flat = true;
  },
  plainrug(add, { w, d }) {
    add(box(w, 0.008, d, plain('#d3cbbd', 1)), 0, 0.004, 0).userData.flat = true;
  },
  floorlamp(add, { w, h }) {
    add(cylinder(0.14, 0.15, 0.03, darkWood), 0, 0.015, 0);
    add(cylinder(0.012, 0.014, h - 0.25, darkWood, 12), 0, (h - 0.25) / 2, 0);
    const shade = keep('lampshade', () => new THREE.MeshStandardMaterial({ color: 0xe9d2a6, emissive: 0xffcf8a, emissiveIntensity: 0.35, roughness: 0.9, side: THREE.DoubleSide }));
    add(new THREE.Mesh(new THREE.CylinderGeometry(w * 0.22, w / 2, 0.3, 32, 1, true), shade), 0, h - 0.15, 0);
  },
  // The barrister bookcase: four glass doors above each other.
  glasscase(add, { w, d, h }) {
    const wood = plain('#54291c', 0.35);
    for (const i of [-1, 1]) add(box(0.03, h, d, wood), i * (w / 2 - 0.015), h / 2, 0);
    add(box(w, h, 0.02, wood), 0, h / 2, -d / 2 + 0.01);
    const rows = 4;
    const [foot, top] = [0.14, h - 0.04];
    add(box(w, foot, d, wood), 0, foot / 2, 0);
    for (let i = 0; i <= rows; i += 1) add(box(w, 0.045, d + 0.01, wood), 0, foot + ((top - foot) * i) / rows, 0);
    const books = ['#a33a32', '#2f5a6d', '#d8d0c0', '#c08a3e', '#4e6b4c'];
    for (let i = 0; i < 14; i += 1) add(box(0.026, 0.2 + (i % 4) * 0.018, 0.18, plain(books[i % 5])), -w / 2 + 0.07 + i * 0.046, foot + 0.13, 0);
    for (const [x, row, colour] of [[-0.18, 1, '#cfc6b4'], [0.12, 1, '#6f8c94'], [0, 2, '#b9a386'], [0.2, 3, '#8d9c86'], [-0.16, 3, '#d6cdbb']]) add(cylinder(0.055, 0.04, 0.14, plain(colour, 0.35)), x, foot + ((top - foot) * row) / rows + 0.09, 0);
    add(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, top - foot), glass), 0, foot + (top - foot) / 2, d / 2 + 0.002);
    add(box(0.24, 0.12, 0.13, plain('#8b6f4c')), 0.02, h + 0.06, 0);
  },
  chesstable(add, { w, d, h }) {
    add(box(w, 0.04, d, warmWood), 0, h - 0.02, 0);
    add(box(w - 0.1, 0.1, d - 0.1, warmWood), 0, h - 0.09, 0);
    for (const i of [-1, 1]) for (const k of [-1, 1]) add(box(0.055, h - 0.04, 0.055, warmWood), i * (w / 2 - 0.07), (h - 0.04) / 2, k * (d / 2 - 0.07));
    const board = drawn('chess', 128, (ctx, s) => {
      for (let i = 0; i < 64; i += 1) {
        ctx.fillStyle = (i + Math.floor(i / 8)) % 2 ? '#4a2c1c' : '#d9bd8f';
        ctx.fillRect((i % 8) * (s / 8), Math.floor(i / 8) * (s / 8), s / 8, s / 8);
      }
    }, { roughness: 0.5 });
    add(box(0.42, 0.02, 0.42, board), 0, h + 0.01, 0);
    for (const [side, colour] of [[-1, '#2c1a12'], [1, '#d8b47c']]) {
      for (let i = 0; i < 16; i += 1) {
        const tall = i < 8 ? 0.045 : 0.075;
        add(cylinder(0.006, 0.014, tall, plain(colour, 0.4), 10), ((i % 8) - 3.5) * 0.052, h + 0.02 + tall / 2, side * (i < 8 ? 0.13 : 0.182));
      }
    }
  },
  splatchair(add, { w, d, h }) {
    const seat = 0.46;
    add(soft(w, 0.045, d - 0.04, warmWood, 0.06), 0, seat, 0.02);
    for (const i of [-1, 1]) for (const k of [-1, 1]) add(cylinder(0.02, 0.017, seat, warmWood, 12), i * (w / 2 - 0.05), seat / 2, k * (d / 2 - 0.07));
    for (const i of [-1, 1]) add(box(0.025, 0.025, d - 0.14, warmWood), i * (w / 2 - 0.05), 0.2, 0);
    add(soft(w * 0.78, h - seat - 0.02, 0.03, warmWood, 0.014), 0, seat + (h - seat) / 2, -d / 2 + 0.03).rotation.x = -0.08;
    add(soft(w * 0.5, 0.09, 0.032, warmWood, 0.015), 0, h, -d / 2 + 0.005);
  },
  goldframe(add, size) {
    framed(add, size, gold, flower(), 0.045);
  },
  // The dark sofa with its spotted cushions.
  sofa(add, size) {
    couch(add, size, plain('#25202f', 0.95), { seats: 3 });
    for (const [x, turn] of [[-0.86, 0.12], [0.62, 0.1]]) {
      cushion(add, x + 0.17, 0.72, -0.08, 0.44, plain('#57504a', 0.95), turn);
      cushion(add, x, 0.7, 0.06, 0.44, spotted(), turn);
    }
  },
  beigesofa(add, size) {
    couch(add, size, plain('#a99e8e', 0.95), { seats: 2 });
    cushion(add, 0.55, 0.68, 0.02, 0.38, plain('#26262b', 0.95), 0.2);
    cushion(add, -0.5, 0.68, 0.02, 0.38, diamonds(), -0.2);
  },
  patternchair(add, size) {
    couch(add, size, diamonds(), { seats: 1, arm: 0.15 });
  },
  // Grey wood on two crosses of chrome.
  crosstable(add, { w, d, h }) {
    add(inMeters(box(w, 0.07, d, greyWood()), w, 0.07, d), 0, h - 0.035, 0);
    const rise = h - 0.07;
    for (const k of [-1, 1]) {
      const long = Math.hypot(w - 0.12, rise);
      for (const i of [-1, 1]) add(box(long, 0.03, 0.045, chrome), 0, rise / 2, k * (d / 2 - 0.08)).rotation.z = i * Math.atan2(rise, w - 0.12);
    }
    for (const i of [-1, 1]) add(box(0.045, 0.02, d - 0.12, chrome), i * (w / 2 - 0.07), 0.01, 0);
    add(box(0.3, 0.03, 0.22, plain('#e9e7e2')), -0.3, h + 0.015, 0.08).rotation.y = 0.25;
    const bowl = add(new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 10, 0, Math.PI * 2, Math.PI * 0.72, Math.PI * 0.28), keep('bowl', () => new THREE.MeshStandardMaterial({ color: 0x5f6e6d, roughness: 0.25, side: THREE.DoubleSide }))), 0.08, h + 0.17, -0.1);
    bowl.scale.set(1.5, 1, 1);
  },
  glasstable(add, { w, d, h }) {
    add(box(w, 0.012, d, glass), 0, h - 0.006, 0).castShadow = false;
    for (const i of [-1, 1]) for (const k of [-1, 1]) add(box(0.018, h - 0.012, 0.018, gold), i * (w / 2 - 0.01), (h - 0.012) / 2, k * (d / 2 - 0.01));
    for (const k of [-1, 1]) add(box(w, 0.018, 0.018, gold), 0, h - 0.022, k * (d / 2 - 0.01));
    for (const i of [-1, 1]) add(box(0.018, 0.018, d, gold), i * (w / 2 - 0.01), h - 0.022, 0);
    add(cylinder(0.06, 0.05, 0.2, glass), 0.1, h + 0.1, 0);
  },
  photoframe(add, size) {
    framed(add, size, warmWood, snapshots(3, '#f3f0ea'), 0.02);
  },
  photostrip(add, size) {
    framed(add, size, mats.black, snapshots(4, '#f3f0ea'), 0.03);
  },
  thermostat(add, { w, d, h }) {
    add(box(w, h, d, materials.white), 0, h / 2, 0);
    add(box(w * 0.5, h * 0.4, 0.002, mats.black), 0, h / 2, d / 2 + 0.001);
  },
  poster(add, { w, d, h, at }) {
    framed(add, { w, d, h }, mats.black, network(Math.round(at * 10)), 0.001);
  },
  curtain(add, { w, d, h }) {
    const cloth = plain('#5a4d40', 1);
    const folds = 7;
    for (let i = 0; i < folds; i += 1) add(cylinder(0.055, 0.06, h, cloth, 14), -w / 2 + (w * (i + 0.5)) / folds, h / 2, (i % 2 ? 0.02 : -0.02));
  },
  // The boxed-in cistern behind the toilet, with a white ledge and a round button.
  ledge(add, { w, d, h }) {
    add(tiled(w, h - 0.04, d), 0, (h - 0.04) / 2, 0);
    add(box(w, 0.04, d + 0.03, mats.ceramic), 0, h - 0.02, 0.015);
    add(cylinder(0.055, 0.055, 0.015, chrome), 0, h - 0.26, d / 2 + 0.006).rotation.x = Math.PI / 2;
  },
  toilet(add, { w, d, h }) {
    add(cylinder(0.5, 0.32, h - 0.14, mats.ceramic, 48), 0, 0.1 + (h - 0.14) / 2, 0.02).scale.set(w, 1, d - 0.04);
    add(soft(w * 0.8, h - 0.14, 0.2, mats.ceramic, 0.05), 0, 0.1 + (h - 0.14) / 2, -d / 2 + 0.1);
    add(cylinder(0.5, 0.5, 0.035, mats.ceramic, 48), 0, h - 0.018, 0.02).scale.set(w * 1.02, 1, d - 0.03);
  },
  tiledwall(add, { w, d, h }) {
    add(tiled(w, h - 0.002, d), 0, h / 2, 0);
  },
  // Three mirrored doors under a thick white top with an oval basin.
  vanity(add, { w, d, h }) {
    add(box(w, 0.1, d, mats.ceramic), 0, h - 0.05, 0);
    add(box(w - 0.02, h - 0.24, d - 0.08, materials.white), 0, 0.14 + (h - 0.24) / 2, -0.03);
    const door = (w - 0.02) / 3;
    for (let i = 0; i < 3; i += 1) {
      const x = -w / 2 + 0.01 + door * (i + 0.5);
      add(box(door - 0.008, h - 0.26, 0.012, mirror(true)), x, 0.15 + (h - 0.26) / 2, d / 2 - 0.06);
      add(cylinder(0.014, 0.014, 0.03, chrome, 16), x + (i ? -1 : 1) * (door / 2 - 0.05), h - 0.18, d / 2 - 0.045).rotation.x = Math.PI / 2;
    }
    const rim = add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 12, 48), mats.ceramic), 0.12, h + 0.002, 0.03);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1.3, 0.85, 1);
    add(cylinder(0.2, 0.2, 0.004, plain('#dfe2e2', 0.15), 48), 0.12, h + 0.001, 0.03).scale.set(1.25, 1, 0.8);
    add(cylinder(0.022, 0.026, 0.1, chrome), 0.12, h + 0.05, -d / 2 + 0.09);
    add(box(0.03, 0.022, 0.15, chrome), 0.12, h + 0.09, -d / 2 + 0.15).rotation.x = 0.15;
    add(box(0.02, 0.012, 0.09, chrome), 0.12, h + 0.12, -d / 2 + 0.09).rotation.x = -0.4;
  },
  mirror(add, { w, d, h }) {
    add(box(w, h, d, mirror(false)), 0, h / 2, 0);
  },
  // The bath stands along the wall; its front is tiled.
  bathtub(add, { w, d, h }) {
    const rim = 0.07;
    add(tiled(w, h - 0.05, 0.03), 0, (h - 0.05) / 2, d / 2 - 0.02);
    for (const i of [-1, 1]) add(tiled(0.03, h - 0.05, d - 0.04), i * (w / 2 - 0.016), (h - 0.05) / 2, 0);
    for (const k of [-1, 1]) add(box(w, 0.05, rim, mats.ceramic), 0, h - 0.025, k * (d / 2 - rim / 2));
    for (const i of [-1, 1]) add(box(rim, 0.05, d - 2 * rim, mats.ceramic), i * (w / 2 - rim / 2), h - 0.025, 0);
    const [iw, id, deep] = [w - 2 * rim, d - 2 * rim, 0.42];
    add(box(iw, 0.02, id, mats.ceramic), 0, h - deep, 0);
    for (const k of [-1, 1]) add(box(iw, deep, 0.02, mats.ceramic), 0, h - deep / 2 - 0.02, k * (id / 2));
    for (const i of [-1, 1]) add(box(0.02, deep, id, mats.ceramic), i * (iw / 2), h - deep / 2 - 0.02, 0);
  },
  towelrail(add, { w, d }) {
    add(cylinder(0.01, 0.01, w, chrome, 12), 0, 0.015, d / 2).rotation.z = Math.PI / 2;
    for (const i of [-1, 1]) add(box(0.02, 0.02, d, chrome), i * (w / 2 - 0.02), 0.015, 0);
  },
  // The rack of the photo: a black frame, a thick wooden board, a hanging plant, a jar and a bowl.
  framerack(add, { w, d, h }) {
    const metal = plain('#23261f', 0.55);
    const bar = 0.028;
    for (const y of [bar / 2, h - bar / 2]) add(box(w - 0.04, bar, 0.05, metal), 0, y, 0);
    for (const i of [-1, 1]) add(box(bar, h, 0.05, metal), i * (w / 2 - 0.02 - bar / 2), h / 2, 0);
    const board = 0.095;
    add(box(w, 0.055, d, plain('#9a5a30', 0.55)), 0, board + 0.0275, 0);
    const top = board + 0.055;
    // The bowl.
    const white = keep('enamel', () => new THREE.MeshStandardMaterial({ color: 0xece6d8, roughness: 0.35, side: THREE.DoubleSide }));
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.065, 0.12, 40, 1, true), white), 0.28, top + 0.06, 0.01);
    add(cylinder(0.066, 0.066, 0.006, white), 0.28, top + 0.004, 0.01);
    add(new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.003, 8, 40), metal), 0.28, top + 0.12, 0.01).rotation.x = Math.PI / 2;
    // The jar, with an orange ring and shells inside.
    add(cylinder(0.088, 0.088, 0.17, glass, 40), 0.03, top + 0.085, 0.01).castShadow = false;
    add(cylinder(0.07, 0.085, 0.03, glass, 40), 0.03, top + 0.185, 0.01).castShadow = false;
    add(cylinder(0.073, 0.073, 0.008, plain('#d9733c')), 0.03, top + 0.204, 0.01);
    add(cylinder(0.073, 0.073, 0.022, glass, 40), 0.03, top + 0.22, 0.01).castShadow = false;
    for (const [x, z, colour] of [[-0.03, 0.02, '#e6e0d5'], [0.02, 0.03, '#efeae0'], [0.045, -0.02, '#8d4f35'], [-0.02, -0.03, '#8d4f35']]) add(new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), plain(colour)), 0.03 + x, top + 0.026, 0.01 + z).scale.y = 0.75;
    add(new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.002, 6, 24), chrome), 0.03, top + 0.17, 0.1);
    // The plant: thin stems that rise from the pot and hang over the board, with small pointed leaves.
    const pot = [-0.27, top, 0.005];
    add(cylinder(0.092, 0.078, 0.2, plain('#f1efe9', 0.7)), pot[0], top + 0.1, pot[2]);
    add(cylinder(0.082, 0.082, 0.004, plain('#4b3a2b', 1)), pot[0], top + 0.199, pot[2]);
    const rnd = seeded(17);
    const green = [plain('#4f7a3f', 0.7), plain('#3e6633', 0.7)];
    const leaf = new THREE.SphereGeometry(1, 6, 5);
    const leaves = green.map((material) => ({ material, places: [] }));
    for (let i = 0; i < 26; i += 1) {
      const angle = -0.5 + rnd() * (Math.PI + 1); // to the front and the sides, not into the wall
      const out = 0.1 + rnd() * 0.12;
      const [dx, dz] = [Math.cos(angle) * out, Math.max(-0.05, Math.sin(angle) * out)];
      const hang = i % 5 ? 0.02 + rnd() * 0.12 : 0.3 + rnd() * 0.24; // most stay around the pot, some hang far down
      const from = new THREE.Vector3(pot[0] + dx * 0.3, top + 0.2, pot[2] + dz * 0.3);
      const curve = new THREE.CubicBezierCurve3(from, from.clone().add(new THREE.Vector3(dx * 0.4, 0.09 + rnd() * 0.07, dz * 0.4)), new THREE.Vector3(pot[0] + dx, top + 0.2, pot[2] + dz + 0.05), new THREE.Vector3(pot[0] + dx * 1.15, top + 0.2 - hang, pot[2] + dz + 0.05));
      add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.0022, 5), green[1]), 0, 0, 0);
      const count = Math.round(12 + hang * 34);
      for (let k = 2; k < count; k += 1) {
        const at = curve.getPoint(k / count);
        const turn = new THREE.Euler(rnd() * 0.9 - 0.2, rnd() * 6.3, (k % 2 ? 1 : -1) * (0.6 + rnd() * 0.6));
        const axis = new THREE.Vector3(0.014, 0, 0).applyEuler(turn);
        leaves[k % 2].places.push(new THREE.Matrix4().compose(at.add(axis), new THREE.Quaternion().setFromEuler(turn), new THREE.Vector3(0.017, 0.0035, 0.004)));
      }
    }
    for (const { material, places } of leaves) {
      const mesh = new THREE.InstancedMesh(leaf, material, places.length);
      places.forEach((place, i) => mesh.setMatrixAt(i, place));
      add(mesh, 0, 0, 0);
    }
  },
  };

  // The lamps on the ceiling of the photo.
  const LAMPS = {
    bronze(group, H) {
      const bronze = plain('#3b2f24', 0.4, { metalness: 0.6 });
      const shade = plain('#cdb896', 0.5, { emissive: 0xffd9a0, emissiveIntensity: 0.35 });
      const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); group.add(mesh); return mesh; };
      add(cylinder(0.05, 0.02, 0.05, bronze), 0, H - 0.025, 0);
      add(cylinder(0.01, 0.01, 0.16, bronze, 10), 0, H - 0.12, 0);
      for (const i of [-1, 1]) {
        add(box(0.16, 0.015, 0.015, bronze), i * 0.08, H - 0.2, 0);
        add(cylinder(0.01, 0.01, 0.08, bronze, 10), i * 0.16, H - 0.24, 0);
        add(cylinder(0.035, 0.065, 0.15, shade), i * 0.16, H - 0.35, 0);
      }
    },
    branch(group, H) {
      const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); group.add(mesh); return mesh; };
      add(cylinder(0.05, 0.05, 0.03, mats.black), 0, H - 0.015, 0);
      add(cylinder(0.006, 0.006, 0.34, mats.black, 8), 0, H - 0.18, 0);
      for (let i = 0; i < 9; i += 1) {
        const turn = (i / 9) * Math.PI * 2;
        const arm = add(cylinder(0.004, 0.006, 0.26, mats.black, 6), Math.cos(turn) * 0.09, H - 0.38 + (i % 3) * 0.05, Math.sin(turn) * 0.09);
        arm.rotation.set(Math.sin(turn) * 0.9, 0, -Math.cos(turn) * 0.9);
        add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), mats.black), Math.cos(turn) * 0.19, H - 0.3 + (i % 3) * 0.05, Math.sin(turn) * 0.19);
      }
    },
    spots(group, H, { at }, place) {
      const bulb = keep('bulb', () => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3dd, emissiveIntensity: 1.6 }));
      for (const [x, z] of at) {
        const spot = place(x, z);
        for (const [r, y, material] of [[0.065, 0.006, chrome], [0.042, 0.009, bulb]]) {
          const disc = cylinder(r, r, 0.012, material);
          disc.position.set(spot.x, H - y, spot.z);
          group.add(disc);
        }
      }
    },
  };

  // Windows and doors with their own look (room-shell.js asks for them). put(mesh, x, y, z): on the wall.
  function opening({ look, center, width, bottom, top }, put) {
    if (!['french', 'sash', 'blind', 'ajar'].includes(look)) return false;
    const white = materials.white;
    const high = top - bottom;
    const middle = bottom + high / 2;
    const rim = 0.11; // the wide white trim around it
    const [low, tall] = bottom < 0.1 ? [0, top] : [bottom - rim, high + rim];
    for (const i of [-1, 1]) put(box(rim, tall, 0.045, white), center + i * (width + rim) / 2, low + tall / 2, 0.022);
    put(box(width + 2 * rim, rim, 0.045, white), center, top + rim / 2, 0.022);
    if (bottom >= 0.1) put(box(width + 2 * rim + 0.04, 0.04, 0.12, white), center, bottom - 0.02, 0.06);
    if (look === 'ajar') {
      // A light hall behind it; the door itself stands open into the room, hinged at the corner of the walls.
      put(new THREE.Mesh(new THREE.PlaneGeometry(width, high), plain('#c3d3d1', 0.8, { emissive: 0xaebfbd, emissiveIntensity: 0.35 })), center, middle, 0.003);
      put(box(0.02, high, 0.004, plain('#93a5a4', 0.8)), center + width * 0.16, middle, 0.006);
      const leaf = new THREE.Group();
      const panel = box(width - 0.02, high - 0.02, 0.04, white);
      panel.position.set((width - 0.02) / 2, high / 2, 0);
      const handle = box(0.12, 0.02, 0.1, chrome);
      handle.position.set(width - 0.12, 1.02, 0);
      leaf.add(panel, handle);
      leaf.rotation.y = -72 * DEG;
      put(leaf, center - width / 2 + 0.02, bottom, 0.05);
      return true;
    }
    put(new THREE.Mesh(new THREE.PlaneGeometry(width, high), outside()), center, middle, 0.004);
    const barAcross = (y, thick, deep = 0.05) => put(box(width, thick, deep, white), center, y, deep / 2);
    const upright = (x, thick, deep = 0.05) => put(box(thick, high, deep, white), x, middle, deep / 2);
    if (look === 'french') {
      for (const side of [-1, 1]) {
        const x = center + (side * width) / 4;
        for (const i of [-1, 1]) upright(x + i * (width / 4 - 0.045), 0.085);
      }
      barAcross(top - 0.05, 0.1);
      barAcross(bottom + 0.15, 0.3);
      for (const part of [0.27, 0.5, 0.74]) barAcross(bottom + 0.3 + (high - 0.4) * part, 0.03, 0.035);
      for (const i of [-1, 1]) put(new THREE.Mesh(new THREE.SphereGeometry(0.025, 16, 12), mats.black), center + i * 0.06, 1.02, 0.08);
    } else {
      const parts = Math.max(1, Math.round(width / 0.75));
      for (let i = 0; i <= parts; i += 1) upright(center - width / 2 + (width * i) / parts, i === 0 || i === parts ? 0.05 : 0.09);
      barAcross(bottom + 0.03, 0.06);
      barAcross(top - 0.03, 0.06);
      if (look === 'sash') {
        barAcross(middle, 0.05);
        for (let i = 0; i < parts; i += 1) put(box(0.022, high, 0.03, white), center - width / 2 + (width * (i + 0.5)) / parts, middle, 0.015);
      }
    }
    return true;
  }

  // Everything in the room. on(face, ...objects): hides together with that face.
  function build(dims, on) {
    const { height: H } = dims;
    const place = (x, z) => ({ x: x - dims.width / 2, z: z - dims.depth / 2 });
    const walls = wallsOf(dims);
    const onWall = (wall) => {
      const group = new THREE.Group();
      group.position.set(wall.x, 0, wall.z);
      group.rotation.y = wallTurn(wall);
      on(wall.id, group);
      return (mesh, x, y, z) => { mesh.position.set(x, y, z); group.add(mesh); return mesh; };
    };
    for (const wall of walls) {
      const put = onWall(wall);
      if (photo.look.crown) {
        const wood = plain(photo.look.crown, 0.6);
        put(box(wall.length, 0.09, 0.05, wood), 0, H - 0.045, 0.025);
        put(box(wall.length, 0.035, 0.1, wood), 0, H - 0.018, 0.05);
      }
      // A thin dark line in the tiles, not through the door.
      for (const y of photo.look.bands ?? []) {
        const door = dims.openings.find((o) => o.wall === wall.id && o.top > y && o.bottom < y);
        for (const [from, to] of door ? [[-wall.length / 2, door.center - door.width / 2 - 0.05], [door.center + door.width / 2 + 0.05, wall.length / 2]] : [[-wall.length / 2, wall.length / 2]]) {
          if (to - from > 0.02) put(box(to - from, 0.014, 0.004, plain('#6d6e70', 0.4)), (from + to) / 2, y, 0.002);
        }
      }
    }
    if (photo.passage) {
      const { wall, from, to, back, front, top } = photo.passage;
      const [a, b] = [place(from, back), place(to, front)];
      const [cx, cz, w, d] = [(a.x + b.x) / 2, (a.z + b.z) / 2, b.x - a.x, b.z - a.z];
      const part = (pw, ph, pd, material, x, y, z) => {
        const mesh = box(pw, ph, pd, material);
        mesh.position.set(x, y, z);
        on(`w${wall}`, mesh);
      };
      part(w, H - top, d - 0.002, materials.wall, cx, top + (H - top) / 2, cz);
      part(w + 0.24, 0.12, d + 0.05, materials.white, cx, top + 0.06, cz);
      for (const [i, x] of [[-1, a.x], [1, b.x]]) part(0.13, top, d + 0.05, materials.white, x + i * 0.055, top / 2, cz);
    }
    if (photo.lamp) {
      const group = new THREE.Group();
      if (photo.lamp.x !== undefined) {
        const { x, z } = place(photo.lamp.x, photo.lamp.z);
        group.position.set(x, 0, z);
      }
      LAMPS[photo.lamp.what](group, H, photo.lamp, place);
      on('ceiling', group);
    }
  }

  // One piece of the photo, drawn once: dragging another one must not draw them all again.
  const drawnPieces = new Map();
  function piece(index) {
    if (!drawnPieces.has(index)) {
      const group = new THREE.Group();
      const add = (mesh, x, y, z) => { mesh.position.set(x, y, z); group.add(mesh); return mesh; };
      const from = photo.pieces[index];
      DRAW[from.what](add, from);
      group.traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.receiveShadow = true;
        mesh.castShadow = mesh.material !== glass && !mesh.userData.flat;
      });
      drawnPieces.set(index, { group, size: [from.w, from.h, from.d] });
    }
    return drawnPieces.get(index);
  }

  return { build, opening, piece, dispose: () => { for (const { group } of drawnPieces.values()) group.traverse((mesh) => mesh.geometry?.dispose()); for (const material of kept.values()) { material.map?.dispose(); material.dispose(); } } };
}
