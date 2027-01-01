// The realistic room drawn with three.js (WebGL), on by default; ?kamer=css keeps the CSS room (plan-3d-kamer.md).
// It only draws and turns; what to draw comes from room-scene.js and the room panel (attachView).
// Not tested in jsdom (no WebGL): checked in the browser on desktop and at 375 px.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { pieceOf, shapeOf, colourOf, topsFor, measure, noRoomMessage, openings, addPiece, moveTo, moveOnWall, moveToWall, resize as resizePiece, recolor, nudge, raise, shift, turn, nextWall, removePiece, fitLayout, keepWishes, belongsIn, wallBehind } from './room-furniture.js';
import { loadFurniture, saveFurniture } from './furniture-store.js';
import { scaledRoom, wallsOf, wallTurn, fromWall, middleOf, mainWall, heightAt, ceilingAt, roomReach } from './room-shape.js';
import { drawShell, sunSpot } from './room-shell.js';
import { drawPiece } from './room-pieces.js';
import { createPhotoRoom } from './room-photo.js';
import { photoFurniture } from './photo-furniture.js';
import { createPieceFan, barFits } from './room-fan.js';
import { createFurniturePanel, createFurnishButton } from './room-furniture-ui.js';
import { createResizer } from './room-lifecycle.js';
import { spanOnStage } from './room-fold.js';
import { startPress } from './room-press.js';
import { createCoaster, releaseVelocity, rubberBand, pullPastEdge } from './momentum.js';
import { roomDimensions, surfacesFor, plankRects, hiddenFaces, turnCentre, spanSpots, dragAngles, keyAngles, orientation, clampTilt, clampZoom, START_ZOOM, ZOOM_STEP, swipeZoomFactor, wheelZoomFactor, keyZoomFactor } from './room-scene.js';

const DEFAULT_SIZE = { width: 420, second: 260, isFloor: false };
const TILT = 24; // degrees: the first view from above, as in the CSS room
const FOV = 35;
const LAMP_COLOR = 0xffd6a0;
const PLANK_CELLS = 16; // cells per floor texture; a plank is 1 x 4 cells
const PLANK_WIDTH = 0.2; // meters per cell
const SVG_NS = 'http://www.w3.org/2000/svg';
const DEG = Math.PI / 180;

function token(document, name, fallback) {
  const value = document.defaultView.getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

// A repeating texture drawn on a canvas. Colour maps are sRGB; bump maps are plain data.
function canvasTexture(document, size, draw, { data = false } = {}) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  draw(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

// Seeded noise, so textures look the same on every visit.
function random(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Each plank: colour with grain, and in the bump map a slightly different height and a sunken joint.
function forEachPlank(pattern, size, paint) {
  const cell = size / PLANK_CELLS;
  for (const r of plankRects(pattern, PLANK_CELLS)) {
    // Draw each plank, and again one texture size to the left or up when it sticks out past the edge.
    for (const dx of [0, -PLANK_CELLS]) {
      for (const dy of [0, -PLANK_CELLS]) paint(r, (r.x + dx) * cell, (r.y + dy) * cell, r.w * cell, r.h * cell);
    }
  }
}

function grainLines(ctx, r, x, y, w, h, wobble) {
  const along = w > h;
  for (let i = 1; i < 9; i += 1) {
    ctx.beginPath();
    if (along) {
      const gy = y + (h * i) / 9 + Math.sin(i * 3 + r.x) * wobble;
      ctx.moveTo(x, gy);
      ctx.bezierCurveTo(x + w / 3, gy + wobble, x + (2 * w) / 3, gy - wobble, x + w, gy);
    } else {
      const gx = x + (w * i) / 9 + Math.sin(i * 3 + r.y) * wobble;
      ctx.moveTo(gx, y);
      ctx.bezierCurveTo(gx + wobble, y + h / 3, gx - wobble, y + (2 * h) / 3, gx, y + h);
    }
    ctx.stroke();
  }
}

function plankTextures(document, pattern, own = null) {
  const tones = own?.tones ?? [token(document, '--color-product-plank-light', '#c58a55'), token(document, '--color-product-plank', '#b5733f'), token(document, '--color-product-plank-dark', '#a05f31')];
  const grain = own?.grain ?? token(document, '--color-product-plank-grain', '#6b3615');
  const map = canvasTexture(document, 1024, (ctx, size) =>
    forEachPlank(pattern, size, (r, x, y, w, h) => {
      ctx.fillStyle = tones[r.tone];
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = grain;
      ctx.globalAlpha = 0.1;
      ctx.lineWidth = 1.5;
      grainLines(ctx, r, x, y, w, h, 3);
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      ctx.globalAlpha = 1;
    })
  );
  const bump = canvasTexture(
    document,
    1024,
    (ctx, size) =>
      forEachPlank(pattern, size, (r, x, y, w, h) => {
        const height = 170 + r.tone * 12;
        ctx.fillStyle = `rgb(${height}, ${height}, ${height})`;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
        ctx.lineWidth = 1;
        grainLines(ctx, r, x, y, w, h, 3);
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      }),
    { data: true }
  );
  for (const texture of [map, bump]) {
    if (pattern === 'visgraat') {
      texture.center.set(0.5, 0.5);
      texture.rotation = Math.PI / 4;
    }
  }
  return { map, bump, bumpScale: 2.2, roughness: 0.5 };
}

// Square tiles with joints, slightly different per tile; the joints sink in the bump map.
function tileTextures(document, groutColor) {
  const tiles = 4;
  const grout = 5;
  const map = canvasTexture(document, 512, (ctx, size) => {
    ctx.fillStyle = groutColor;
    ctx.fillRect(0, 0, size, size);
    const t = size / tiles;
    for (let i = 0; i < tiles; i += 1) {
      for (let j = 0; j < tiles; j += 1) {
        const shade = 246 - ((i * 3 + j * 5) % 4) * 3;
        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade - 2})`;
        ctx.fillRect(i * t + grout / 2, j * t + grout / 2, t - grout, t - grout);
      }
    }
  });
  const bump = canvasTexture(
    document,
    512,
    (ctx, size) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, size, size);
      const t = size / tiles;
      ctx.fillStyle = '#fff';
      for (let i = 0; i < tiles; i += 1) for (let j = 0; j < tiles; j += 1) ctx.fillRect(i * t + grout / 2, j * t + grout / 2, t - grout, t - grout);
    },
    { data: true }
  );
  return { map, bump, bumpScale: 0.8, roughness: 0.18 };
}

// Paint on the walls: how rough, how much plaster you see and how much of the room it reflects.
// look: a drawing of its own under the colour; towards: how far the colour goes to chalk or bare concrete (--color-product-concrete).
const PAINTS = {
  mat: { roughness: 0.95, bumpScale: 0.35 },
  zijdeglans: { roughness: 0.3, bumpScale: 0.06, reflection: 0.6 },
  hoogglans: { roughness: 0.05, bumpScale: 0.01, reflection: 1.1 },
  kalkverf: { roughness: 1, bumpScale: 0.3, look: 'kalkverf', towards: ['#ffffff', 0.045] },
  betonlook: { roughness: 0.5, bumpScale: 0.15, reflection: 0.35, look: 'betonlook', towards: ['#c6c7c6', 0.85, '--color-product-concrete'] },
};
const LOOK_METERS = 2.4; // what one drawing of lime paint or concrete look covers

// Strokes that run on over the edges, so the drawing repeats without seams.
function wrapped(size, draw) {
  for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) draw(dx, dy);
}
// Lime paint: crossing strokes of a wide brush, that dry into soft clouds.
function limeTextures(document) {
  const strokes = (ctx, size, { seed, count, alpha, tones }) => {
    const rnd = random(seed);
    for (let i = 0; i < count; i += 1) {
      const [x, y, turn, long] = [rnd() * size, rnd() * size, (i % 2 ? 0.8 : -0.8) + (rnd() - 0.5) * 0.9, 50 + rnd() * 90];
      const tone = tones[Math.floor(rnd() * tones.length)];
      const wide = 26 + rnd() * 34;
      wrapped(size, (dx, dy) => {
        if (Math.hypot(x + dx - size / 2, y + dy - size / 2) > size) return;
        ctx.save();
        ctx.translate(x + dx, y + dy);
        ctx.rotate(turn);
        const soft = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        soft.addColorStop(0, `rgba(${tone}, ${tone}, ${tone}, ${alpha})`);
        soft.addColorStop(1, `rgba(${tone}, ${tone}, ${tone}, 0)`);
        ctx.scale(long, wide);
        ctx.fillStyle = soft;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      });
    }
  };
  const map = canvasTexture(document, 512, (ctx, size) => {
    ctx.fillStyle = 'rgb(244, 244, 244)';
    ctx.fillRect(0, 0, size, size);
    strokes(ctx, size, { seed: 23, count: 300, alpha: 0.3, tones: [255, 255, 250, 222, 210] });
  });
  const bump = canvasTexture(document, 512, (ctx, size) => {
    ctx.fillStyle = 'rgb(128, 128, 128)';
    ctx.fillRect(0, 0, size, size);
    strokes(ctx, size, { seed: 23, count: 320, alpha: 0.3, tones: [90, 170] });
  }, { data: true });
  return { map, bump };
}
// Concrete look: grey clouds, long flat strokes of the trowel and small holes.
function concreteTextures(document) {
  const draw = (ctx, size, { base, clouds, strokes, holes }) => {
    const rnd = random(41);
    ctx.fillStyle = `rgb(${base}, ${base}, ${base})`;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 70; i += 1) {
      const [x, y, r, tone] = [rnd() * size, rnd() * size, 40 + rnd() * 110, rnd() < 0.5 ? 0 : 255];
      wrapped(size, (dx, dy) => {
        const soft = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        soft.addColorStop(0, `rgba(${tone}, ${tone}, ${tone}, ${clouds})`);
        soft.addColorStop(1, `rgba(${tone}, ${tone}, ${tone}, 0)`);
        ctx.fillStyle = soft;
        ctx.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
      });
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 90; i += 1) {
      const [x, y, turn, long, tone] = [rnd() * size, rnd() * size, rnd() * Math.PI, 40 + rnd() * 120, rnd() < 0.6 ? 255 : 0];
      ctx.strokeStyle = `rgba(${tone}, ${tone}, ${tone}, ${strokes})`;
      ctx.lineWidth = 1 + rnd() * 5;
      wrapped(size, (dx, dy) => {
        ctx.beginPath();
        ctx.arc(x + dx, y + dy, long, turn, turn + 0.7);
        ctx.stroke();
      });
    }
    for (let i = 0; i < 130; i += 1) {
      ctx.fillStyle = `rgba(0, 0, 0, ${holes * (0.4 + rnd() * 0.6)})`;
      ctx.beginPath();
      ctx.arc(rnd() * size, rnd() * size, 0.6 + rnd() * 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  return {
    map: canvasTexture(document, 512, (ctx, size) => draw(ctx, size, { base: 244, clouds: 0.05, strokes: 0.035, holes: 0.3 })),
    bump: canvasTexture(document, 512, (ctx, size) => draw(ctx, size, { base: 170, clouds: 0, strokes: 0.03, holes: 0.7 }), { data: true }),
  };
}

// Fine plaster for walls and ceiling: no colour (the paint gives that), only a soft, uneven surface.
function plasterBump(document) {
  const rnd = random(7);
  return canvasTexture(
    document,
    256,
    (ctx, size) => {
      ctx.fillStyle = 'rgb(128, 128, 128)';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 2600; i += 1) {
        const v = 100 + Math.floor(rnd() * 56);
        ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.5)`;
        const r = 1 + rnd() * 3;
        ctx.beginPath();
        ctx.arc(rnd() * size, rnd() * size, r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    { data: true }
  );
}

// A smooth floor (concrete look) for jobs that do not change the floor.
function plainFloorTextures(document) {
  const rnd = random(11);
  const specks = (ctx, size, colour) => {
    for (let i = 0; i < 2200; i += 1) {
      ctx.fillStyle = colour(rnd());
      ctx.fillRect(rnd() * size, rnd() * size, 2, 2);
    }
  };
  const map = canvasTexture(document, 256, (ctx, size) => {
    ctx.fillStyle = token(document, '--color-room-floor', '#dcc3a1');
    ctx.fillRect(0, 0, size, size);
    specks(ctx, size, (v) => `rgba(255, 255, 255, ${0.1 + v * 0.15})`);
  });
  const bump = canvasTexture(document, 256, (ctx, size) => {
    ctx.fillStyle = 'rgb(128, 128, 128)';
    ctx.fillRect(0, 0, size, size);
    specks(ctx, size, (v) => `rgba(${Math.floor(v * 255)}, ${Math.floor(v * 255)}, ${Math.floor(v * 255)}, 0.4)`);
  }, { data: true });
  return { map, bump, bumpScale: 0.6, roughness: 0.7 };
}

// A simple landscape for the photo frames: sky, hills and a sun.
function pictureTexture(document) {
  return canvasTexture(document, 256, (ctx, size) => {
    const sky = ctx.createLinearGradient(0, 0, 0, size);
    sky.addColorStop(0, '#9cc3dd');
    sky.addColorStop(1, '#e8d9bd');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#f3c76b';
    ctx.beginPath();
    ctx.arc(size * 0.72, size * 0.32, size * 0.09, 0, Math.PI * 2);
    ctx.fill();
    for (const [colour, top] of [['#7f9a6f', 0.62], ['#5d7a55', 0.74]]) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(0, size);
      ctx.lineTo(0, size * top);
      ctx.quadraticCurveTo(size * 0.35, size * (top - 0.18), size * 0.6, size * top);
      ctx.quadraticCurveTo(size * 0.8, size * (top + 0.08), size, size * (top - 0.04));
      ctx.lineTo(size, size);
      ctx.fill();
    }
  });
}

function box(w, h, d, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function iconButton(document, label, path, onClick) {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'room-turn' });
  button.setAttribute('aria-label', label);
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 28 28');
  svg.setAttribute('aria-hidden', 'true');
  const icon = document.createElementNS(SVG_NS, 'path');
  icon.setAttribute('d', path);
  icon.setAttribute('fill-rule', 'evenodd'); // so a ring (the magnifier) keeps its hole
  svg.append(icon);
  button.append(svg);
  button.addEventListener('click', onClick);
  return button;
}

// tools: where the buttons of the room go (on the stage itself, or in a layer over it that scrolls with the page).
// panelHost: where the furniture part goes, a fixed place in the right-hand planner panel (feedback 20 dec).
// With state.photo it shows the room of a photo (photo-rooms.js), with its own look and furniture. You can move that too; nothing of it is kept.
export function createWebglRoom(stage, { panelHost = null, tools = stage } = {}) {
  let photo = null;
  let photoRoom = null;
  const document = stage.ownerDocument;
  const win = document.defaultView;
  const canvas = Object.assign(document.createElement('canvas'), { className: 'room-webgl' });
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const small = stage.clientWidth < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoftShadowMap is gone in three.js 0.187; radius softens
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  // Soft reflections and fill light from a neutral studio room (image based lighting).
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  scene.environment = pmrem.fromScene(studio, 0.04).texture;
  scene.environmentIntensity = 0.3;
  studio.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  const pivot = new THREE.Group(); // turns around the centre of the room
  const room = new THREE.Group(); // floor at y = 0, lowered so the centre sits in the pivot
  pivot.add(room);
  scene.add(pivot);

  // Light: a little sky light, daylight through the window (with shadow) and a warm pendant lamp.
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a58c, 0.45));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  room.add(sun, sun.target);
  const lamp = new THREE.PointLight(LAMP_COLOR, 5, 0, 2);
  room.add(lamp);

  const wallColor = new THREE.Color(token(document, '--color-product-wall', '#f2efe9'));
  const plaster = plasterBump(document);
  const materials = {
    wall: new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.95, bumpMap: plaster, bumpScale: 0.35 }),
    floor: new THREE.MeshStandardMaterial({ roughness: 0.6 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, bumpMap: plaster, bumpScale: 0.25 }),
    wood: new THREE.MeshStandardMaterial({ color: token(document, '--color-room-wood', '#b98d5e'), roughness: 0.55 }),
    white: new THREE.MeshStandardMaterial({ color: token(document, '--color-room-door', '#f7f3ec'), roughness: 0.45 }),
    through: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }),
    edge: new THREE.LineBasicMaterial({ color: 0x9a9a9a }),
    loft: new THREE.MeshStandardMaterial({ color: token(document, '--color-room-wood', '#b98d5e'), roughness: 0.55, transparent: true, opacity: 0.35, depthWrite: false }),
    metal: new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.35, metalness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ color: token(document, '--color-room-glass-light', '#eaf4fb'), emissive: token(document, '--color-room-glass', '#cfe4f5'), emissiveIntensity: 1.2, roughness: 0.05 }),
    pot: new THREE.MeshStandardMaterial({ color: token(document, '--color-room-pot', '#f7f3ec'), roughness: 0.7 }),
    leaf: new THREE.MeshStandardMaterial({ color: token(document, '--color-room-plant', '#6f8f6a'), roughness: 0.75, flatShading: true }),
    shade: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe2b8, emissiveIntensity: 0.6, roughness: 0.6, side: THREE.DoubleSide }),
  };
  // Textures are drawn the first time a job needs them, then kept.
  const makers = { kalkverf: () => limeTextures(document), betonlook: () => concreteTextures(document), recht: () => plankTextures(document, 'recht'), visgraat: () => plankTextures(document, 'visgraat'), 'tiles-wit': () => tileTextures(document, token(document, '--color-room-grout-wit', '#e9e7e2')), 'tiles-grijs': () => tileTextures(document, token(document, '--color-room-grout-grijs', '#85888c')), 'tiles-zwart': () => tileTextures(document, token(document, '--color-room-grout-zwart', '#26282b')), plain: () => plainFloorTextures(document), 'photo-planks': () => plankTextures(document, 'recht', photo.look.floor), 'photo-tiles': () => tileTextures(document, token(document, '--color-room-grout-grijs', '#85888c')) };
  const made = {};
  const lookOf = (name) => {
    if (!made[name]) {
      made[name] = makers[name]();
      const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      made[name].map.anisotropy = anisotropy;
      made[name].bump.anisotropy = anisotropy;
    }
    return made[name];
  };
  const setRepeat = (look, x, y) => {
    look.map.repeat.set(x, y);
    look.bump.repeat.set(x, y);
  };

  let parts = null; // the meshes of the current room size, rebuilt when the size changes
  let builtFor = '';
  function build(dims) {
    // Free the old shapes on the graphics card; otherwise every new size (a slider drag) leaks memory.
    if (parts) {
      room.remove(parts);
      parts.traverse((mesh) => {
        mesh.geometry?.dispose();
        if (mesh.isInstancedMesh) mesh.dispose();
      });
    }
    parts = new THREE.Group();
    const { width: W, height: H, depth: D } = dims;
    // Everything on a face (skirting, window, door, shelf, furniture, lamp) hides together with that face.
    const on = (face, ...meshes) => {
      meshes.forEach((mesh) => Object.assign(mesh.userData, { face }));
      parts.add(...meshes);
    };
    if (dims.outline) drawShell(dims, { materials, box, on, special: photoRoom?.opening });
    else drawPlainShell(dims, on);
    for (const material of [materials.wall, materials.ceiling]) material.bumpMap.repeat.set(2, 2);

    // A pendant lamp in the middle of the ceiling, with its warm light just below the shade.
    const middle = middleOf(dims); // in an L the middle of the room can be outside it
    const top = heightAt(dims, middle); // under a slope lower than the highest point
    const drop = Math.min(0.6, top * 0.25);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, drop, 6), materials.metal);
    cord.position.set(middle.x, top - drop / 2, middle.z);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.18, 32, 1, true), materials.shade);
    shade.position.set(middle.x, top - drop - 0.05, middle.z);
    if (photoRoom) for (const mesh of [cord, shade]) mesh.geometry.dispose(); // its own lamp
    else on(ceilingAt(dims, middle), cord, shade);
    lamp.position.set(middle.x, top - drop - 0.15, middle.z);

    // The shelf (rek ophangen): a board on two consoles, on the back wall (after a scan: the longest wall, or the largest one under a roof).
    const home = mainWall(dims);
    const homeTop = heightAt(dims, home);
    const shelf = new THREE.Group();
    const board = box(Math.min(1.2, home.length * 0.5), 0.03, 0.25, materials.wood);
    board.position.set(0, Math.min(1.5, homeTop * 0.6), 0.125);
    shelf.add(board);
    for (const x of [-0.4, 0.4].map((v) => v * Math.min(1, home.length / 2.4))) {
      const bracket = box(0.03, 0.18, 0.2, materials.metal);
      bracket.position.set(x, board.position.y - 0.105, 0.1);
      shelf.add(bracket);
    }
    shelf.position.set(home.x, 0, home.z);
    shelf.rotation.y = wallTurn(home);
    shelf.name = 'shelf';
    on(home.id, shelf);

    // Daylight from outside the window, aimed at the floor in the middle.
    sun.position.set(...(dims.outline ? sunSpot(dims) : [-W / 2 - 3, H + 2.5, 1.2]));
    sun.target.position.set(0, 0, 0);
    const reach = Math.max(W, D, H) * 0.9;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 20 });
    sun.shadow.camera.updateProjectionMatrix();

    photoRoom?.build(dims, on);
    room.add(parts);
    centre = null; // another room: its middle at once, without gliding there
  }

  // The normal room: four walls, a window on the left and a door on the right.
  function drawPlainShell(dims, on) {
    const { width: W, height: H, depth: D } = dims;
    const plane = (w, h, material) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
      mesh.receiveShadow = true;
      return mesh;
    };
    // All walls share one material; the texture runs on per meter, so a tile is as big on a short wall.
    const wallPlane = (w, h) => {
      const mesh = plane(w, h, materials.wall);
      const { uv } = mesh.geometry.attributes;
      for (let i = 0; i < uv.count; i += 1) uv.setX(i, uv.getX(i) * (w / W));
      return mesh;
    };
    // Inner sides face into the room.
    const floor = plane(W, D, materials.floor);
    floor.rotation.x = -Math.PI / 2;
    const ceiling = plane(W, D, materials.ceiling);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = H;
    const back = wallPlane(W, H);
    back.position.set(0, H / 2, -D / 2);
    const front = wallPlane(W, H);
    front.rotation.y = Math.PI;
    front.position.set(0, H / 2, D / 2);
    const left = wallPlane(D, H);
    left.rotation.y = Math.PI / 2;
    left.position.set(-W / 2, H / 2, 0);
    const right = wallPlane(D, H);
    right.rotation.y = -Math.PI / 2;
    right.position.set(W / 2, H / 2, 0);
    on('floor', floor);
    on('ceiling', ceiling);
    on('back', back);
    on('front', front);
    on('left', left);
    on('right', right);

    // Skirting boards along the walls.
    const skirt = 0.08;
    for (const [face, w, x, z, turn] of [['back', W, 0, -D / 2 + 0.006, 0], ['left', D, -W / 2 + 0.006, 0, Math.PI / 2], ['right', D, W / 2 - 0.006, 0, Math.PI / 2], ['front', W, 0, D / 2 - 0.006, 0]]) {
      const board = box(w, skirt, 0.012, materials.white);
      board.position.set(x, skirt / 2, z);
      board.rotation.y = turn;
      on(face, board);
    }

    // Window in the left wall, door in the right wall, as in the CSS room.
    // Door and window sizes come from room-furniture.js, so furniture keeps clear of exactly these.
    const holes = openings(dims);
    const winW = holes.window.width;
    const winH = holes.window.top - holes.window.bottom;
    const sill = holes.window.bottom;
    const pane = plane(winW, winH, materials.glass);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(-W / 2 + 0.004, sill + winH / 2, 0);
    on('left', pane);
    for (const [w, h, y, z, deep] of [[winW + 0.1, 0.05, sill, 0, 0.12], [winW + 0.1, 0.05, sill + winH, 0, 0.05], [0.05, winH, sill + winH / 2, -winW / 2, 0.05], [0.05, winH, sill + winH / 2, winW / 2, 0.05], [0.03, winH, sill + winH / 2, 0, 0.05]]) {
      const bar = box(deep, h, w, materials.white);
      bar.position.set(-W / 2 + deep / 2, y, z);
      on('left', bar);
    }
    const doorW = holes.door.width;
    const doorH = holes.door.top;
    const door = box(0.03, doorH, doorW, materials.white);
    door.position.set(W / 2 - 0.016, doorH / 2, holes.door.center);
    const frameTop = box(0.04, 0.05, doorW + 0.1, materials.white);
    frameTop.position.set(W / 2 - 0.02, doorH + 0.025, holes.door.center);
    const handle = box(0.06, 0.02, 0.12, materials.metal);
    handle.position.set(W / 2 - 0.05, Math.min(1.0, doorH * 0.5), holes.door.center + doorW / 2 - 0.12);
    on('right', door, frameTop, handle);

    // A bench and a plant along the side walls, so the room has depth and shadows.
    if (W >= 1.5 && H >= 1.5) {
      const bench = box(0.38, 0.42, D * 0.26, materials.wood);
      bench.position.set(-W / 2 + 0.24, 0.21, D * 0.18);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.34, 32), materials.pot);
      pot.position.set(W / 2 - 0.3, 0.17, D / 2 - 0.35);
      const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 2), materials.leaf);
      plant.position.set(W / 2 - 0.3, 0.6, D / 2 - 0.35);
      for (const mesh of [pot, plant]) mesh.castShadow = mesh.receiveShadow = true;
      for (const mesh of [bench, pot, plant]) mesh.userData.decor = true;
      on('floor', bench, pot, plant);
    }
  }

  // Keep the whole room in view from any side: distance from its size, the field of view and the stage shape.
  function frame(dims) {
    const aspect = camera.aspect || 1;
    const radius = Math.hypot(roomReach(dims), dims.height / 2);
    const vertical = (FOV * DEG) / 2;
    const horizontal = Math.atan(Math.tan(vertical) * aspect);
    // At zoom 1 the room just fits from any side; the zoom moves the camera closer or farther (see draw).
    baseDistance = radius / Math.sin(Math.min(vertical, horizontal));
    placeCamera();
  }
  // The spot the room turns around (feedback Ilian, 24 Dec): the chosen piece, or else the middle of the room.
  let centre = null;
  function askedCentre() {
    if (carry && centre) return centre; // while you drag a piece the room stays still under your finger
    if (photo) {
      const [x, y, z] = photo.view.spot;
      return [x - dims.width / 2, y, z - dims.depth / 2];
    }
    const item = layout.find((other) => other.uid === selected);
    const piece = item && shapeOf(item);
    return turnCentre(dims, piece && { x: item.x, z: item.z, bottom: piece.lift, h: piece.h });
  }
  let baseDistance = 10;
  const PLAIN_VIEW = { yaw: 0, tilt: TILT, zoom: START_ZOOM };
  let first = PLAIN_VIEW; // the first look
  const zoom = { asked: first.zoom, shown: first.zoom };
  const placeCamera = () => {
    camera.position.set(0, 0, baseDistance / zoom.shown);
    camera.lookAt(0, 0, 0);
  };
  const zoomBy = (factor, { now = false } = {}) => {
    zoom.asked = clampZoom(zoom.asked * factor);
    if (now) zoom.shown = zoom.asked;
    request();
  };

  // Turning keeps the floor level (feedback 20 dec): the room turns around its own vertical axis (the panel's
  // yaw from the left and right buttons and keys, plus your drags) and you look from higher or lower (tilt).
  const asked = { yaw: first.yaw, tilt: first.tilt }; // yaw here is the extra turn from dragging, in degrees
  const shown = { ...asked };
  const yawTurn = new THREE.Quaternion();
  const tiltTurn = new THREE.Quaternion();
  const X_AXIS = new THREE.Vector3(1, 0, 0);
  const Y_AXIS = new THREE.Vector3(0, 1, 0);
  let stretch = 0; // degrees pulled past the tilt limit; springs back once nobody holds the room
  let held = false;
  let lastDraw = 0;
  const lessMotion = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const turnBy = (angles, { now = false, keepRolling = false } = {}) => {
    if (!keepRolling) coaster.stop(); // buttons and keys take over from a rolling room
    asked.yaw += angles.yaw;
    // A finger or a rolling room may pull a little past the limit; buttons and keys stop at it.
    if (now && !lessMotion()) ({ tilt: asked.tilt, stretch } = pullPastEdge({ tilt: asked.tilt, stretch }, angles.tilt));
    else asked.tilt = clampTilt(asked.tilt + angles.tilt);
    if (now) Object.assign(shown, asked);
    request();
  };
  const totalYaw = () => (shownYaw ?? 0) / DEG + shown.yaw;

  let shelfOn = false;
  function hideNearFaces() {
    const hidden = hiddenFaces(orientation(totalYaw(), shown.tilt), dims, camera.position.z, centre);
    parts.traverse((mesh) => {
      const { face, through } = mesh.userData;
      if (through) {
        mesh.userData.solid ??= mesh.material;
        mesh.material = hidden.includes(face) ? through : mesh.userData.solid;
        return;
      }
      // The bench and plant are only decoration: they make way as soon as you place your own furniture.
      if (mesh.userData.face) mesh.visible = !hidden.includes(mesh.userData.face) && (mesh.name !== 'shelf' || shelfOn) && !(mesh.userData.decor && (layout.length || wished.some((item) => !item.scan && belongsIn(item, dims.scan))));
    });
    // Furniture against a hidden wall turns see-through, so it does not block your view but you still see it.
    for (const group of furniture.children) {
      const ghost = hidden.includes(group.userData.wall);
      if (group.userData.ghost === ghost) continue;
      group.userData.ghost = ghost;
      if (photo) {
        group.visible = !ghost; // in a photo room it goes away together with its wall
        continue;
      }
      group.traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.userData.solid ??= mesh.material;
        mesh.material = ghost ? furnitureMaterials.ghost : mesh.userData.solid;
        mesh.castShadow = !ghost;
        mesh.visible = !(ghost && mesh.userData.detail);
      });
    }
  }

  // Furniture (step 3): the layout logic is in room-furniture.js; here it is drawn and dragged.
  const blue = token(document, '--color-blue', '#1f2a6b');
  const furnitureMaterials = {
    ceramic: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdddddd, roughness: 0.12, metalness: 1 }),
    groove: new THREE.MeshStandardMaterial({ color: 0x8c877f, roughness: 0.8 }),
    outline: new THREE.LineBasicMaterial({ color: blue }),
    ghost: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true, opacity: 0.22, depthWrite: false }),
    fabric: new THREE.MeshStandardMaterial({ color: 0x7d8590, roughness: 0.95 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.4 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x0b0f14, roughness: 0.15, metalness: 0.2 }),
    linen: new THREE.MeshStandardMaterial({ color: 0xdcd8cf, roughness: 1 }),
    water: new THREE.MeshStandardMaterial({ color: 0xdbe9ee, roughness: 0.05 }),
    blue: new THREE.MeshStandardMaterial({ color: blue, roughness: 0.8 }),
    red: new THREE.MeshStandardMaterial({ color: token(document, '--color-red', '#e61f3b'), roughness: 0.8 }),
    rug: new THREE.MeshStandardMaterial({ color: 0xa8957a, roughness: 1 }),
    rugInner: new THREE.MeshStandardMaterial({ color: 0xcdbfa8, roughness: 1 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 0.9 }),
    picture: new THREE.MeshStandardMaterial({ roughness: 0.7, map: pictureTexture(document) }),
  };
  const furniture = new THREE.Group();
  room.add(furniture);
  // wished: every piece at the spot where you put it (this is what is kept). layout: the pieces as they stand
  // in the room at its size now; a small room pushes or hides pieces, a larger one brings them back.
  const readFurniture = () => {
    if (photo) return photoFurniture(photo, dims);
    try {
      return loadFurniture(win.localStorage);
    } catch {
      return [];
    }
  };
  let wished = readFurniture();
  let layout = [];
  let selected = null;
  let firstBuild = true;

  // One material per chosen colour, shared by all pieces in that colour.
  const colourMaterials = new Map();
  const colourMaterial = (hex, roughness = 0.6, shade = 1) => {
    const key = `${hex}-${roughness}-${shade}`;
    if (!colourMaterials.has(key)) colourMaterials.set(key, new THREE.MeshStandardMaterial({ color: new THREE.Color(hex).multiplyScalar(shade), roughness }));
    return colourMaterials.get(key);
  };

  // One piece in its size and colour, built from boxes around its own centre: x across, y up from its bottom,
  // back at -d/2. "main" is the part that takes the chosen colour.
  // These two have a fixed depth and height in their drawing; a measured one is drawn standard and then stretched.
  const STRETCHED = { zetel: { d: 0.9, h: 0.85 }, tv: { d: 0.06 }, tafel: { d: 1.5, h: 0.9 } };
  // Drawn at least this large and then made smaller, so handles and grooves stay on a very small one.
  const SMALLEST = { w: 0.3, d: 0.2, h: 0.3 };
  const DETAILED = ['onderkast', 'hangkast', 'wastafelkast', 'hogekast', 'tvmeubel', 'zetel', 'tafel'];
  function pieceMesh(item) {
    if (photo) {
      // Of the photo, in its own size or stretched to the one you chose.
      const { group, size: [pw, ph, pd] } = photoRoom.piece(item.from);
      group.scale.set(item.w / pw, item.h / ph, item.d / pd);
      group.userData.kept = true;
      return group;
    }
    const measured = shapeOf(item);
    const piece = { ...measured, ...(item.w && STRETCHED[item.id]) };
    if (item.w && DETAILED.includes(item.id)) for (const k of ['w', 'd', 'h']) piece[k] = Math.max(piece[k], SMALLEST[k]);
    if (item.w && item.id === 'plant') piece.d = piece.w; // round, so another depth is a stretch
    const hex = colourOf(item);
    const roughness = ['zetel', 'hoekzetel', 'fauteuil', 'bureaustoel', 'bed', 'tapijt'].includes(piece.id) ? 0.95 : ['lavabo', 'toilet', 'bad'].includes(piece.id) ? 0.1 : 0.55;
    const main = hex ? colourMaterial(hex, roughness) : materials.white;
    const group = new THREE.Group();
    const { w, d, h } = piece;
    const add = (mesh, x, y, z) => {
      mesh.position.set(x, y, z);
      group.add(mesh);
      return mesh;
    };
    const handleBar = (x, y, vertical) => add(box(vertical ? 0.012 : 0.12, vertical ? 0.12 : 0.012, 0.02, materials.metal), x, y, d / 2 + 0.012);
    group.scale.set(measured.w / piece.w, measured.h / piece.h, measured.d / piece.d);
    if (drawPiece(piece, { add, box, main, mats: { ...materials, ...furnitureMaterials } })) {
      // drawn in room-pieces.js
    } else if (piece.id === 'onderkast') {
      add(box(w - 0.004, h - 0.04, d - 0.03, main), 0, (h - 0.04) / 2, -0.015);
      add(box(w, 0.04, d, item.scan ? main : materials.wood), 0, h - 0.02, 0); // a scanned one is no kitchen cabinet for sure
      add(box(0.004, h - 0.12, 0.004, furnitureMaterials.groove), 0, (h - 0.04) / 2, d / 2 - 0.028);
      handleBar(-0.05, h - 0.16, true);
      handleBar(0.05, h - 0.16, true);
    } else if (piece.id === 'hangkast') {
      add(box(w, h, d, main), 0, h / 2, 0);
      add(box(0.004, h - 0.04, 0.004, furnitureMaterials.groove), 0, h / 2, d / 2 + 0.001);
      handleBar(-0.05, 0.1, true);
      handleBar(0.05, 0.1, true);
    } else if (piece.id === 'wastafelkast') {
      add(box(w, h - 0.06, d - 0.02, main), 0, (h - 0.06) / 2, -0.01);
      add(box(0.004, w - 0.08, 0.004, furnitureMaterials.groove), 0, (h - 0.06) / 2, d / 2 - 0.018).rotation.z = Math.PI / 2;
      handleBar(0, h - 0.2, false);
      handleBar(0, (h - 0.06) / 2 - 0.12, false);
      // The washbasin: a ceramic top with a sunken bowl, and a chrome tap at the back.
      add(box(w + 0.02, 0.06, d + 0.01, furnitureMaterials.ceramic), 0, h - 0.03, 0);
      const bowl = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.05, 40), furnitureMaterials.groove), 0, h - 0.004, 0.02);
      bowl.scale.set(1, 1, 0.7);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 16), furnitureMaterials.chrome), 0, h + 0.08, -d / 2 + 0.07);
      add(box(0.025, 0.025, 0.12, furnitureMaterials.chrome), 0, h + 0.15, -d / 2 + 0.12);
    } else if (piece.id === 'hogekast') {
      add(box(w, h, d - 0.02, colourMaterial(hex, roughness, 0.9)), 0, h / 2, -0.01);
      for (const x of [-w / 4, w / 4]) add(box(w / 2 - 0.006, h - 0.02, 0.02, main), x, h / 2, d / 2 - 0.01);
      handleBar(-0.04, h / 2, true);
      handleBar(0.04, h / 2, true);
    } else if (piece.id === 'tvmeubel') {
      add(box(w, h - 0.06, d, main), 0, 0.06 + (h - 0.06) / 2, 0);
      for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) add(box(0.04, 0.06, d - 0.06, materials.black), x, 0.03, 0);
      for (const x of [-w / 6, w / 6]) add(box(0.004, h - 0.12, 0.004, furnitureMaterials.groove), x, 0.06 + (h - 0.06) / 2, d / 2 + 0.001);
    } else if (piece.id === 'tv') {
      add(box(w, h, d, main), 0, h / 2, 0);
      add(box(w - 0.03, h - 0.03, 0.004, furnitureMaterials.screen), 0, h / 2, d / 2 + 0.002);
    } else if (piece.id === 'zetel') {
      add(box(w, 0.25, d, main), 0, 0.18, 0);
      for (const x of [-w / 4 + 0.05, w / 4 - 0.05]) add(box(w / 2 - 0.24, 0.14, d - 0.25, main), x, 0.37, 0.08);
      add(box(w, 0.5, 0.22, main), 0, 0.55, -d / 2 + 0.11);
      for (const x of [-w / 2 + 0.09, w / 2 - 0.09]) add(box(0.18, 0.62, d, main), x, 0.31, 0);
      for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) add(box(0.04, 0.06, 0.04, furnitureMaterials.black), x, 0.03, z);
    } else if (piece.id === 'tafel') {
      // A table with chairs along both long sides (1, 2 or 3 a side, by its size); the footprint includes them.
      const [tw, td, th] = [w - 0.2, 0.85, 0.75];
      add(box(tw, 0.04, td, main), 0, th - 0.02, 0);
      for (const x of [-tw / 2 + 0.06, tw / 2 - 0.06]) for (const z of [-td / 2 + 0.06, td / 2 - 0.06]) add(box(0.05, th - 0.04, 0.05, main), x, (th - 0.04) / 2, z);
      const perSide = Math.max(1, Math.round(tw / 0.7));
      const seats = Array.from({ length: perSide }, (_, k) => -tw / 2 + (tw * (k + 0.5)) / perSide);
      for (const side of [-1, 1]) {
        for (const x of seats) {
          const z = side * (td / 2 + 0.12);
          add(box(0.42, 0.04, 0.42, materials.white), x, 0.45, z);
          add(box(0.42, 0.42, 0.03, materials.white), x, 0.68, z + side * 0.2);
          for (const lx of [-0.18, 0.18]) for (const lz of [-0.18, 0.18]) add(box(0.025, 0.43, 0.025, furnitureMaterials.black), x + lx, 0.215, z + lz);
        }
      }
    } else if (piece.id === 'tapijt') {
      add(box(w, 0.008, d, colourMaterial(hex, roughness, 0.78)), 0, 0.004, 0);
      add(box(w - 0.16, 0.002, d - 0.16, main), 0, 0.009, 0);
    } else if (piece.id === 'kader') {
      add(box(w, h, d, main), 0, h / 2, 0);
      add(box(w - 0.03, h - 0.03, 0.004, furnitureMaterials.paper), 0, h / 2, d / 2 + 0.002);
      const picture = add(new THREE.Mesh(new THREE.PlaneGeometry(w - 0.13, h - 0.13), furnitureMaterials.picture), 0, h / 2, d / 2 + 0.005);
      picture.receiveShadow = true;
    } else if (piece.id === 'plant') {
      // Pot and leaves grow with the chosen size (the middle size is 45 cm wide and 1 m high).
      const [k, kh] = [w / 0.45, h / 1.0];
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.17 * k, 0.13 * k, 0.36 * kh, 32), main), 0, 0.18 * kh, 0);
      for (const [x, y, z, r] of [[0, 0.62, 0, 0.24], [-0.09, 0.8, 0.05, 0.16], [0.1, 0.86, -0.04, 0.14]]) add(new THREE.Mesh(new THREE.IcosahedronGeometry(r * k, 2), materials.leaf), x * k, y * kh, z * k);
    }
    // Everything casts and gets shadows, except the flat rug, which only gets them.
    group.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.receiveShadow = true;
      mesh.castShadow = piece.id !== 'tapijt';
    });
    return group;
  }

  function drawFurniture() {
    // Pulling through the colour chooser passes many colours: start again when they pile up.
    if (colourMaterials.size > 80) {
      for (const material of colourMaterials.values()) material.dispose();
      colourMaterials.clear();
    }
    for (const group of [...furniture.children]) {
      furniture.remove(group);
      // What is drawn once (a piece of a photo) goes along into its next group; its shapes stay.
      for (const child of [...group.children]) if (child.userData.kept) group.remove(child);
      group.traverse((mesh) => mesh.geometry?.dispose());
    }
    for (const item of layout) {
      const piece = shapeOf(item);
      const group = new THREE.Group();
      group.add(pieceMesh(item));
      if (piece.mount === 'floor') {
        group.position.set(item.x, piece.lift, item.z);
        group.rotation.y = (item.rot ?? 0) * DEG;
      } else {
        group.position.set(item.x, piece.lift, item.z);
        group.rotation.y = wallTurn(wallsOf(dims).find((wall) => wall.id === item.wall));
      }
      Object.assign(group.userData, { uid: item.uid, wall: wallBehind(item, dims, photo ? 0.8 : undefined) });
      if (item.uid === selected) {
        // A blue outline around the chosen piece.
        const outlineBox = new THREE.BoxGeometry(piece.w + 0.03, piece.h + 0.03, piece.d + 0.03);
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(outlineBox), furnitureMaterials.outline);
        outlineBox.dispose();
        edges.position.y = piece.h / 2;
        group.add(edges);
      }
      furniture.add(group);
    }
  }

  const panel = createFurniturePanel(document, {
    onAdd(id) {
      const next = addPiece(layout, id, dims, wished);
      if (!next) return setLayout(layout, selected, noRoomMessage(id));
      setLayout(next, next.at(-1).uid, `${pieceOf(id).name} staat in je kamer.`);
    },
    onSelect: (uid) => setLayout(layout, uid === selected ? null : uid),
    onNudge(uid, direction) {
      const next = nudge(layout, uid, direction, dims);
      setLayout(next, uid, next === layout ? 'Daar is geen plaats: de muur, de deur, het raam of een ander meubel zit in de weg.' : '');
    },
    onRaise(uid, direction) {
      const next = raise(layout, uid, direction, dims);
      setLayout(next, uid, next === layout ? 'Hoger of lager kan niet: het plafond, de vloer, een deur, een raam of een ander meubel zit in de weg.' : '');
    },
    onShift(uid, direction) {
      const next = shift(layout, uid, direction, dims);
      setLayout(next, uid, next === layout ? 'Daar is geen plaats: een muur, de deur of een ander meubel zit in de weg.' : '');
    },
    onTurn(uid) {
      const next = turn(layout, uid, dims);
      setLayout(next, uid, next === layout ? 'Draaien kan hier niet: er is te weinig plaats.' : '');
    },
    onNextWall(uid) {
      const next = nextWall(layout, uid, dims);
      setLayout(next, uid, next === layout ? 'Op de andere muren is geen plaats.' : '');
    },
    onRemove: (uid) => setLayout(removePiece(layout, uid, dims), null, 'Het meubel is weg.'),
  });
  // Options fan out around the chosen piece in the room (feedback 20 dec).
  const report = (next, uid, failMessage) => setLayout(next, uid, next === layout ? failMessage : '');
  const fan = createPieceFan(document, {
    onWall: (uid, wall) => report(moveToWall(layout, uid, wall, dims), uid, 'Op die muur is geen plaats: de deur, het raam of een ander meubel zit in de weg.'),
    onSize: (uid, size) => report(resizePiece(layout, uid, size, dims), uid, 'Die maat past nergens in je kamer.'),
    onColor: (uid, color) => report(recolor(layout, uid, color), uid, ''),
    onRaise: (uid, direction) => report(raise(layout, uid, direction, dims), uid, 'Hoger of lager kan niet: het plafond, de vloer, een deur, een raam of een ander meubel zit in de weg.'),
    onMeasure(uid, size) {
      const next = measure(layout, uid, size, dims);
      const fits = next !== layout || Object.entries(size).every(([key, v]) => Math.abs(shapeOf(layout.find((item) => item.uid === uid))[key] - v) < 0.006);
      report(next, uid, fits ? '' : 'Die maat past hier niet.');
      return fits;
    },
    onTurn: (uid) => report(turn(layout, uid, dims), uid, 'Draaien kan hier niet: er is te weinig plaats.'),
    onRemove: (uid) => {
      setLayout(removePiece(layout, uid, dims), null, 'Het meubel is weg.');
      stage.focus(); // the fan is gone: keyboard users go on from the room
    },
    onClose: () => {
      setLayout(layout, null);
      stage.focus();
    },
    onToggle: () => request(),
    walls: () => (dims.outline ? wallsOf(dims).map(({ id }, i) => [id, `Muur ${i + 1}`]) : undefined),
  });
  stage.append(fan.element);

  function setLayout(next, uid, message = '') {
    if (disposed) return;
    if (next !== layout && !photo) {
      wished = keepWishes(wished, layout, next, dims.scan ?? '');
      // Kept per profile (feedback 20 dec).
      try {
        saveFurniture(win.localStorage, wished);
      } catch { /* storage blocked: the room still works, it is just not kept */ }
    }
    showLayout(next, uid, message);
  }

  // Shows the pieces, without changing what is kept.
  function showLayout(next, uid, message = '') {
    layout = next;
    selected = layout.some((item) => item.uid === uid) ? uid : null;
    drawFurniture();
    panel.update(layout, selected, message);
    const item = layout.find((other) => other.uid === selected);
    if (item) fan.show(item);
    else fan.hide();
    request();
  }

  // The fan sits just above the middle of the chosen piece, inside the stage.
  const fanPoint = new THREE.Vector3();
  function placeFan() {
    const item = fan.isOpen() && layout.find((other) => other.uid === selected);
    if (!item) return;
    const docked = barFits(stage.clientWidth, stage.clientHeight);
    fan.dock(docked);
    if (docked) return;
    const piece = shapeOf(item);
    fanPoint.set(item.x, piece.lift + piece.h, item.z);
    room.localToWorld(fanPoint).project(camera);
    const { clientWidth: w, clientHeight: h } = stage;
    // Keep the whole fan inside the stage: the arc reaches about 130 px to the sides and up, an open row of
    // options comes above that. Near an edge the fan moves in, away from the piece.
    const top = fan.hasRow() ? Math.min(h - 24, fan.rowHeight() + 152) : 140;
    fan.place(Math.min(w - 134, Math.max(134, ((fanPoint.x + 1) / 2) * w)), Math.min(h - 24, Math.max(top, ((1 - fanPoint.y) / 2) * h)), w);
  }

  // Pointer on the canvas to a point in the room, on a level plane at the given height.
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const aim = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    scene.updateMatrixWorld(); // a piece drawn since the last frame can be tapped at once
  };
  const pieceAt = (event) => {
    aim(event);
    // Only solid parts count (not the blue outline lines), and not see-through pieces against the near wall:
    // they cover much of the view, and grabbing there should turn the room.
    const solid = furniture.children.filter((group) => !group.userData.ghost);
    const hit = raycaster.intersectObjects(solid, true).find((h) => h.object.isMesh);
    let node = hit?.object;
    while (node && !node.userData.uid) node = node.parent;
    return node?.userData.uid ?? null;
  };
  const roomPoint = (event, height) => {
    aim(event);
    room.updateMatrixWorld();
    const local = raycaster.ray.clone().applyMatrix4(room.matrixWorld.clone().invert());
    const hit = local.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3());
    return hit ? { x: hit.x, z: hit.z } : null;
  };
  // Pointer to a spot on one wall: its position along the wall and its height.
  const wallPoint = (event, id) => {
    aim(event);
    room.updateMatrixWorld();
    const local = raycaster.ray.clone().applyMatrix4(room.matrixWorld.clone().invert());
    const wall = wallsOf(dims).find((w) => w.id === id);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(wall.normal[0], 0, wall.normal[1]), new THREE.Vector3(wall.x, 0, wall.z));
    const hit = local.intersectPlane(plane, new THREE.Vector3());
    return hit && { along: fromWall(wall, hit).along, y: hit.y };
  };

  let state = { yaw: 0, size: DEFAULT_SIZE, projectId: '', paintHex: null, pattern: 'recht', room: null, furnitureSeq: 0 };
  let dims = roomDimensions(DEFAULT_SIZE);
  let shownYaw = null;
  let seenTopSeq;
  let seenFurnitureSeq = 0;
  let frameRequest = 0;
  let disposed = false; // set by dispose(): the room is cleaned up and does nothing any more
  const frameTimes = [];

  // Where the room stands on the stage, for the phone layout that cuts off the white space around it.
  // Measured as if it stands with a corner to the front, so it stays the same while you turn the room.
  const corner = new THREE.Vector3();
  let toldSpan = '';
  function tellSpan() {
    const ys = [];
    for (const [y, z] of spanSpots(dims, centre)) {
      corner.set(0, y, z).applyQuaternion(tiltTurn).project(camera);
      ys.push(corner.y);
    }
    const height = stage.clientHeight;
    const detail = { ...spanOnStage(ys, height), height };
    const text = `${detail.top} ${detail.bottom} ${height}`;
    if (text === toldSpan) return;
    toldSpan = text;
    stage.dispatchEvent(new win.CustomEvent('room-span', { bubbles: true, detail }));
  }

  function draw(now) {
    frameRequest = 0;
    const target = state.yaw * DEG;
    // Ease towards the asked turn; the panel already keeps the turn on the short way round.
    shownYaw = shownYaw === null ? target : shownYaw + (target - shownYaw) * 0.2;
    if (Math.abs(target - shownYaw) < 0.001) shownYaw = target;
    shown.yaw += (asked.yaw - shown.yaw) * 0.25;
    shown.tilt += (asked.tilt - shown.tilt) * 0.25;
    zoom.shown += (zoom.asked - zoom.shown) * 0.25;
    // By the clock, so a 120 Hz screen springs back just as calmly.
    const time = now ?? win.performance.now();
    const passed = Math.max(0, Math.min(time - lastDraw, 50));
    lastDraw = time;
    if (!held) stretch = Math.abs(stretch) < 0.1 ? 0 : stretch * 0.988 ** passed;
    const settled = Math.abs(asked.yaw - shown.yaw) < 0.05 && Math.abs(asked.tilt - shown.tilt) < 0.05 && Math.abs(zoom.asked - zoom.shown) < 0.002;
    if (settled) {
      Object.assign(shown, asked);
      zoom.shown = zoom.asked;
    }
    placeCamera();
    const goal = askedCentre();
    const there = !centre || lessMotion() || goal.every((v, i) => Math.abs(v - centre[i]) < 0.002);
    centre = there ? goal : centre.map((v, i) => v + (goal[i] - v) * 0.2);
    room.position.set(...centre.map((v) => -v));
    // First the yaw around the room's vertical, then the tilt around the screen's x axis: never a roll.
    yawTurn.setFromAxisAngle(Y_AXIS, totalYaw() * DEG);
    tiltTurn.setFromAxisAngle(X_AXIS, (shown.tilt + rubberBand(stretch)) * DEG);
    pivot.quaternion.copy(tiltTurn).multiply(yawTurn);
    hideNearFaces();
    renderer.render(scene, camera);
    placeFan();
    if (there) tellSpan(); // not while it glides to another centre: the page would move along
    // Frames per second while turning, as a measure for phones (read it in data-fps).
    frameTimes.push(now ?? win.performance.now());
    while (frameTimes.length && frameTimes[frameTimes.length - 1] - frameTimes[0] > 1000) frameTimes.shift();
    if (frameTimes.length > 10) stage.dataset.fps = String(Math.round((frameTimes.length - 1) / ((frameTimes.at(-1) - frameTimes[0]) / 1000)));
    if (shownYaw !== target || !settled || !there || (stretch && !held)) request();
  }
  const request = () => {
    if (!frameRequest) frameRequest = win.requestAnimationFrame(draw);
  };

  const fitCanvas = createResizer({
    setSize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      frame(dims);
    },
    draw() {
      if (!parts) return; // nothing to draw before the first render
      if (frameRequest) win.cancelAnimationFrame(frameRequest);
      draw();
    },
  });
  const resize = () => fitCanvas(stage.clientWidth, stage.clientHeight);
  const resizeObserver = win.ResizeObserver ? new win.ResizeObserver(resize) : null;
  resizeObserver?.observe(stage);
  // Listeners on the stage stop when the room is cleaned up (dispose); canvas listeners go with the canvas.
  const listening = new win.AbortController();

  // One finger or the mouse: sideways turns the room around its vertical axis, up or down tilts. The panel's
  // own drag is stopped here, so one drag does not turn twice. Two fingers: up zooms in, down zooms out, and
  // a pinch zooms too.
  const pointers = new Map();
  let drag = null;
  let pinch = null;
  let carry = null; // a piece of furniture you are dragging along the walls
  let press = null; // the press of one finger or the mouse: a tap, moving the chosen piece or turning the room
  // After you let go the room rolls on and slows down; a new grab takes over at once (Apple-style).
  let samples = [];
  const coaster = createCoaster({
    requestFrame: (fn) => win.requestAnimationFrame(fn),
    cancelFrame: (handle) => win.cancelAnimationFrame(handle),
    now: () => win.performance.now(),
    reduced: lessMotion,
    onMove: (dx, dy) => {
      const a = dragAngles(dx, dy);
      turnBy({ yaw: a.yaw, tilt: a.tilt }, { now: true, keepRolling: true });
    },
    onEnd: () => { if (pointers.size === 0) stage.removeAttribute('data-dragging'); },
  });
  const twoFingers = () => {
    const [a, b] = [...pointers.values()];
    return { y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    coaster.stop();
    samples = [];
    canvas.setPointerCapture?.(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      drag = null;
      held = false;
      carry = null;
      press = null;
      fan.setMoving(false);
      pinch = twoFingers();
    } else if (pointers.size === 1) {
      const uid = pieceAt(event);
      press = startPress({ x: event.clientX, y: event.clientY }, uid, selected);
      if (press.action === 'move') {
        // Where you grab the piece stays under your finger: keep the offset to its position.
        const item = layout.find((other) => other.uid === uid);
        const piece = shapeOf(item);
        if (piece.mount === 'freewall') {
          const at = wallPoint(event, item.wall);
          carry = at && { uid, mount: 'freewall', along: item.along - at.along, lift: item.lift - at.y };
        } else if (piece.mount === 'floor') {
          const at = roomPoint(event, piece.lift);
          carry = at && { uid, mount: 'floor', height: piece.lift, x: item.x - at.x, z: item.z - at.z };
        } else {
          carry = { uid, mount: 'wall', height: piece.lift + piece.h / 2 };
        }
      } else {
        drag = { x: event.clientX, y: event.clientY };
        held = true;
      }
      stage.setAttribute('data-dragging', '');
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const dragged = press?.dragged({ x: event.clientX, y: event.clientY });
    if (pinch && pointers.size >= 2) {
      const now = twoFingers();
      zoomBy(swipeZoomFactor(now.y - pinch.y) * (now.gap / pinch.gap), { now: true });
      pinch = now;
    } else if (carry) {
      if (!dragged) return;
      fan.setMoving(true);
      let next = layout;
      if (carry.mount === 'freewall') {
        const item = layout.find((other) => other.uid === carry.uid);
        const at = item && wallPoint(event, item.wall);
        if (at) next = moveOnWall(layout, carry.uid, { along: at.along + carry.along, lift: at.y + carry.lift }, dims);
      } else if (carry.mount === 'floor') {
        const spotAt = (height) => {
          const at = roomPoint(event, height);
          return at && { x: at.x + carry.x, z: at.z + carry.z };
        };
        // Pointing at the top of another piece puts it there; everywhere else it follows the floor.
        const top = carry.height < 0.05 || topsFor(layout, carry.uid, dims).some(({ top: height }) => Math.abs(height - carry.height) < 0.05)
          ? topsFor(layout, carry.uid, dims).find(({ top: height, holds }) => { const spot = spotAt(height); return spot && holds(spot); })
          : null;
        const spot = spotAt(top ? top.top : carry.height);
        if (spot) next = moveTo(layout, carry.uid, spot, dims);
      } else {
        const at = roomPoint(event, carry.height);
        if (at) next = moveTo(layout, carry.uid, at, dims);
      }
      if (next !== layout) setLayout(next, carry.uid);
    } else if (drag) {
      turnBy(dragAngles(event.clientX - drag.x, event.clientY - drag.y), { now: true, keepRolling: true });
      drag = { x: event.clientX, y: event.clientY };
      samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
      if (samples.length > 8) samples.shift();
    }
  });
  const release = (event) => {
    // A tap chooses the piece under it; on an empty spot it lets go of the chosen piece.
    const tapped = event.type === 'pointerup' && press && !press.dragged({ x: event.clientX, y: event.clientY });
    if (tapped && press.choice() !== selected) setLayout(layout, press.choice());
    const wasTurning = !!drag && event.type === 'pointerup' && !tapped;
    carry = null;
    press = null;
    fan.setMoving(false);
    pointers.delete(event.pointerId);
    if (pointers.size < 2) pinch = null;
    // Lifting one of two fingers does not start a turn: that would make the room jump.
    drag = null;
    held = false;
    lastDraw = win.performance.now();
    request(); // springs back, and turns around the piece where you left it
    const rolling = wasTurning && pointers.size === 0 && coaster.start(releaseVelocity(samples, event.timeStamp));
    samples = [];
    if (pointers.size === 0 && !rolling) stage.removeAttribute('data-dragging');
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  // Trackpad: two fingers up or down zoom (and a pinch); the page does not scroll while you are over the room.
  canvas.addEventListener(
    'wheel',
    (event) => {
      // On a page that scrolls the wheel scrolls the page; only a pinch on a trackpad (ctrl) zooms.
      if (stage.hasAttribute('data-page-scroll') && !event.ctrlKey) return;
      event.preventDefault();
      zoomBy(wheelZoomFactor(event), { now: true });
    },
    { passive: false }
  );

  // The panel of a photo room does not turn by itself, so here left and right turn too.
  const sideKeys = ({ key, altKey, ctrlKey, metaKey }) => (altKey || ctrlKey || metaKey ? null : { ArrowLeft: { yaw: -15, tilt: 0 }, ArrowRight: { yaw: 15, tilt: 0 } }[key] ?? null);
  // Keys: up and down tilt, + and - zoom; left and right stay with the panel (turning around the vertical axis).
  for (const area of new Set([stage, tools])) area.addEventListener(
    'keydown',
    (event) => {
      const angles = keyAngles(event) ?? (photo && !stage.classList.contains('is-turnable') && sideKeys(event));
      const factor = keyZoomFactor(event);
      if (!angles && !factor) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (angles) turnBy(angles);
      if (factor) zoomBy(factor);
    },
    { capture: true, signal: listening.signal }
  );

  // Buttons for the same turns and zoom, and one for the first viewing angle.
  const RING = 'M12 4a8 8 0 1 1 0 16a8 8 0 1 1 0-16zM12 6a6 6 0 1 1 0 12a6 6 0 1 1 0-12zM17.5 19L19 17.5L24 22.5L22.5 24z';
  const axes = document.createElement('div');
  axes.className = 'room-axes';
  axes.append(
    iconButton(document, 'Kantel naar boven', 'M8 17l6-6 6 6z', () => turnBy({ yaw: 0, tilt: -15 })),
    iconButton(document, 'Kantel naar onder', 'M8 11l6 6 6-6z', () => turnBy({ yaw: 0, tilt: 15 })),
    iconButton(document, 'Zoom in', `${RING}M11 8.5h2V11h2.5v2H13v2.5h-2V13H8.5v-2H11z`, () => zoomBy(ZOOM_STEP)),
    iconButton(document, 'Zoom uit', `${RING}M8.5 11h7v2h-7z`, () => zoomBy(1 / ZOOM_STEP)),
    iconButton(document, 'Standaard kijkhoek', 'M14 6l8 7h-3v8H9v-8H6z', () => {
      // Back to the first viewing angle and zoom, along the short way round (the panel's own turn stays).
      coaster.stop();
      asked.yaw = first.yaw + Math.round((asked.yaw - first.yaw) / 360) * 360;
      asked.tilt = first.tilt;
      zoom.asked = first.zoom;
      request();
    })
  );
  // A clear way from the room to the furniture part in the side panel (feedback 20 dec).
  const furnish = createFurnishButton(document, () => {
    panel.expand();
    const smooth = !win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    panel.element.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  });
  tools.append(axes);
  if (panelHost) tools.append(furnish);
  if (panelHost) {
    panelHost.replaceChildren(panel.element);
    panelHost.hidden = false;
  }
  stage.setAttribute('aria-label', 'Draai de kamer: sleep, of gebruik de pijltoetsen (omhoog en omlaag kantelt). Zoom met + en -.');

  // Another photo, or none: its own materials, lamp and first look. The furniture you placed stays kept, unseen.
  function showPhoto(next) {
    photoRoom?.dispose();
    for (const name of ['photo-planks', 'photo-tiles']) {
      made[name]?.map.dispose();
      made[name]?.bump.dispose();
      delete made[name];
    }
    photo = next;
    photoRoom = photo && createPhotoRoom(document, { photo, materials, mats: furnitureMaterials, box, environment: scene.environment });
    lamp.color.set(photo?.look.light ?? LAMP_COLOR);
    materials.ceiling.color.set(photo?.look.ceiling ?? 0xffffff);
    coaster.stop();
    first = photo?.view ?? PLAIN_VIEW;
    Object.assign(asked, { yaw: first.yaw, tilt: state.top ? 90 : first.tilt });
    zoom.asked = first.zoom;
    Object.assign(shown, asked);
    zoom.shown = zoom.asked;
    builtFor = '';
    firstBuild = true; // draw the furniture again, or take it away
    if (panelHost) for (const node of [panelHost, furnish]) node.hidden = Boolean(photo);
  }

  // The panel calls render with the full state after every change.
  function render(next) {
    if (disposed) return; // a cleaned-up room draws and saves nothing any more
    // The panel's yaw is unwrapped to -180..180; keep the shown angle continuous across that seam.
    if (shownYaw !== null) {
      const target = next.yaw * DEG;
      const turns = Math.round((shownYaw - target) / (2 * Math.PI));
      next = { ...next, yaw: next.yaw + turns * 360 };
    }
    state = { ...state, ...next, size: next.size || state.size };
    const otherPhoto = (state.photo ?? null) !== photo;
    if (otherPhoto) showPhoto(state.photo ?? null);
    // "Boven": every request from the panel (topSeq) looks straight down, or back to the first angle.
    if (state.topSeq !== seenTopSeq) {
      seenTopSeq = state.topSeq;
      coaster.stop();
      asked.tilt = state.top ? 90 : first.tilt;
      request();
    }
    dims = photo ? scaledRoom(photo.room, { width: photo.room.width * 100, second: photo.room.length * 100, isFloor: true }) : roomDimensions(state.size, state.room);
    const key = `${dims.width}x${dims.height}x${dims.depth} ${dims.scan ?? ''}`;
    // A new scan saved its furniture: read it again.
    const fresh = state.furnitureSeq !== seenFurnitureSeq;
    seenFurnitureSeq = state.furnitureSeq;
    if (fresh || otherPhoto) wished = readFurniture();
    if (key !== builtFor || fresh) {
      build(dims);
      builtFor = key;
      frame(dims);
      // Another size: pieces make way or hide, and come back to their own spot when the room grows again.
      // The first time this also draws the kept furniture.
      const fitted = fitLayout(wished, dims);
      if (firstBuild || JSON.stringify(fitted) !== JSON.stringify(layout)) {
        const hidden = wished.filter((item) => belongsIn(item, dims.scan)).length - fitted.length;
        showLayout(fitted, selected, hidden ? 'Niet alle meubels passen nu in je kamer. Maak je de kamer groter, dan komen ze terug.' : '');
      }
      firstBuild = false;
    }
    const look = surfacesFor(state);
    const { walls } = look;
    const tiles = walls.kind === 'tiles' ? lookOf(`tiles-${walls.grout}`) : null;
    // Matt paint swallows the light and shows the plaster; the more gloss, the more it reflects the window and the lamp.
    const paint = PAINTS[walls.finish] ?? PAINTS.mat;
    const drawnPaint = paint.look ? lookOf(paint.look) : null;
    Object.assign(materials.wall, {
      map: tiles?.map ?? drawnPaint?.map ?? null,
      bumpMap: tiles?.bump ?? drawnPaint?.bump ?? plaster,
      bumpScale: tiles?.bumpScale ?? paint.bumpScale,
      roughness: tiles?.roughness ?? paint.roughness,
      envMap: paint.reflection ? scene.environment : null,
      envMapIntensity: paint.reflection ?? 1,
    });
    if (drawnPaint) setRepeat(drawnPaint, dims.width / LOOK_METERS, dims.height / LOOK_METERS);
    materials.wall.color.set((!state.painted && photo?.look.wall) || (walls.kind === 'paint' ? walls.color : tiles ? 0xffffff : wallColor));
    if (paint.towards) materials.wall.color.lerp(new THREE.Color(token(document, paint.towards[2] ?? '', paint.towards[0])), paint.towards[1]);
    const four = 4 * (photo?.look.tile ?? 0.3); // a tile texture holds four tiles across
    if (tiles) setRepeat(tiles, dims.width / four, dims.height / four);
    const own = photo?.look.floor;
    const floorLook = lookOf(own ? (own.tiles ? 'photo-tiles' : 'photo-planks') : look.floor.kind === 'planks' ? look.floor.pattern : 'plain');
    const patch = own ? (own.tiles ? 4 * own.tiles : PLANK_CELLS * own.plank) : PLANK_CELLS * PLANK_WIDTH; // meters per texture
    if (own?.long) {
      // Planks as long as in the photo; they run from left to right, or away from you.
      const [along, across] = own.away ? [dims.depth, dims.width] : [dims.width, dims.depth];
      for (const texture of [floorLook.map, floorLook.bump]) texture.rotation = own.away ? Math.PI / 2 : 0;
      setRepeat(floorLook, along / ((PLANK_CELLS / 4) * own.long), across / patch);
    } else setRepeat(floorLook, dims.width / patch, dims.depth / patch);
    Object.assign(materials.floor, { map: floorLook.map, bumpMap: floorLook.bump, bumpScale: floorLook.bumpScale, roughness: floorLook.roughness });
    materials.wall.needsUpdate = true;
    materials.floor.needsUpdate = true;
    shelfOn = look.shelf && !photo;
    request();
  }

  resize();
  // Cleans the room up completely: drawing loop, listeners, its buttons and fan, and everything on the
  // graphics card, then gives the WebGL connection back (feedback 20 dec: after a profile switch).
  function dispose() {
    if (disposed) return;
    disposed = true;
    coaster.stop();
    if (frameRequest) win.cancelAnimationFrame(frameRequest);
    frameRequest = -1; // never draw again
    resizeObserver?.disconnect();
    listening.abort();
    for (const node of [canvas, axes, fan.element, furnish]) node.remove();
    const textures = new Set([scene.environment, plaster, ...Object.values(made).flatMap((look) => [look.map, look.bump])]);
    scene.traverse((node) => {
      node.geometry?.dispose();
      for (const material of [node.material].flat().filter(Boolean)) {
        if (material.map) textures.add(material.map);
        if (material.bumpMap) textures.add(material.bumpMap);
        material.dispose();
      }
    });
    for (const material of [...Object.values(materials), ...Object.values(furnitureMaterials), ...colourMaterials.values()]) material.dispose();
    for (const texture of textures) texture?.dispose();
    photoRoom?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return { render, canvas, dispose };
}
