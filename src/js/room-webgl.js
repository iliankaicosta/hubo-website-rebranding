// Spike (plan-3d-kamer.md, step 1): the room drawn with three.js (WebGL), behind ?kamer=3d.
// It only draws; what to draw comes from room-scene.js and the room panel (attachView).
// Not tested in jsdom (no WebGL): checked in the browser on desktop and at 375 px.
import * as THREE from 'three';
import { roomDimensions, surfacesFor, plankRects, hiddenWalls } from './room-scene.js';

const DEFAULT_SIZE = { width: 420, second: 260, isFloor: false };
const TILT = (24 * Math.PI) / 180; // the same view from above as the CSS room
const FOV = 35;
const PLANK_CELLS = 16; // cells per floor texture; a plank is 1 x 4 cells
const PLANK_WIDTH = 0.2; // meters per cell

function token(document, name, fallback) {
  const value = document.defaultView.getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function canvasTexture(document, size, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  draw(canvas.getContext('2d'), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

// Planks with a little grain and a dark joint, drawn once per pattern and repeated over the floor.
function plankTexture(document, pattern) {
  const tones = [token(document, '--color-product-plank-light', '#c58a55'), token(document, '--color-product-plank', '#b5733f'), token(document, '--color-product-plank-dark', '#a05f31')];
  const grain = token(document, '--color-product-plank-grain', '#6b3615');
  const texture = canvasTexture(document, 1024, (ctx, size) => {
    const cell = size / PLANK_CELLS;
    for (const r of plankRects(pattern, PLANK_CELLS)) {
      // Draw each plank, and again one texture size to the left or up when it sticks out past the edge.
      for (const dx of [0, -PLANK_CELLS]) {
        for (const dy of [0, -PLANK_CELLS]) {
          const [x, y, w, h] = [(r.x + dx) * cell, (r.y + dy) * cell, r.w * cell, r.h * cell];
          ctx.fillStyle = tones[r.tone];
          ctx.fillRect(x, y, w, h);
          ctx.globalAlpha = 0.12;
          ctx.strokeStyle = grain;
          ctx.lineWidth = 1.5;
          const along = w > h;
          for (let i = 1; i < 6; i += 1) {
            ctx.beginPath();
            if (along) {
              const gy = y + (h * i) / 6 + Math.sin(i * 3 + r.x) * 2;
              ctx.moveTo(x, gy);
              ctx.bezierCurveTo(x + w / 3, gy + 3, x + (2 * w) / 3, gy - 3, x + w, gy);
            } else {
              const gx = x + (w * i) / 6 + Math.sin(i * 3 + r.y) * 2;
              ctx.moveTo(gx, y);
              ctx.bezierCurveTo(gx + 3, y + h / 3, gx - 3, y + (2 * h) / 3, gx, y + h);
            }
            ctx.stroke();
          }
          ctx.globalAlpha = 0.55;
          ctx.strokeStyle = grain;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
          ctx.globalAlpha = 1;
        }
      }
    }
  });
  if (pattern === 'visgraat') {
    texture.center.set(0.5, 0.5);
    texture.rotation = Math.PI / 4;
  }
  return texture;
}

// Square tiles with grey joints.
function tileTexture(document) {
  return canvasTexture(document, 512, (ctx, size) => {
    ctx.fillStyle = token(document, '--color-room-floor-seam', '#cfb18b');
    ctx.fillRect(0, 0, size, size);
    const n = 4;
    const t = size / n;
    for (let i = 0; i < n; i += 1) {
      for (let j = 0; j < n; j += 1) {
        const shade = 244 - ((i * 3 + j * 5) % 4) * 3;
        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade - 3})`;
        ctx.fillRect(i * t + 3, j * t + 3, t - 6, t - 6);
      }
    }
  });
}

// A quiet grey floor with a little noise, for jobs that do not change the floor.
function plainFloorTexture(document) {
  return canvasTexture(document, 256, (ctx, size) => {
    ctx.fillStyle = token(document, '--color-room-floor', '#dcc3a1');
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1800; i += 1) {
      const v = 190 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgba(${v}, ${v - 4}, ${v - 10}, 0.35)`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
    }
  });
}

function box(w, h, d, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createWebglRoom(stage) {
  const document = stage.ownerDocument;
  const win = document.defaultView;
  const canvas = Object.assign(document.createElement('canvas'), { className: 'room-webgl' });
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  const room = new THREE.Group();
  scene.add(room);

  // Light: a soft sky and bounce light, plus daylight that falls in through the window on the left wall.
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a58c, 1.6));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  room.add(sun, sun.target);

  const wallColor = new THREE.Color(token(document, '--color-product-wall', '#f2efe9'));
  const materials = {
    wall: new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.92 }),
    back: new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.92 }),
    floor: new THREE.MeshStandardMaterial({ roughness: 0.65 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
    wood: new THREE.MeshStandardMaterial({ color: token(document, '--color-product-plank', '#b5733f'), roughness: 0.55 }),
    white: new THREE.MeshStandardMaterial({ color: token(document, '--color-room-door', '#f7f3ec'), roughness: 0.5 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.4, metalness: 0.7 }),
    glass: new THREE.MeshStandardMaterial({ color: token(document, '--color-room-glass-light', '#eaf4fb'), emissive: token(document, '--color-room-glass', '#cfe4f5'), emissiveIntensity: 0.9, roughness: 0.1 }),
    pot: new THREE.MeshStandardMaterial({ color: token(document, '--color-room-pot', '#f7f3ec'), roughness: 0.8 }),
    leaf: new THREE.MeshStandardMaterial({ color: token(document, '--color-room-plant', '#6f8f6a'), roughness: 0.8 }),
  };
  const textures = {
    recht: plankTexture(document, 'recht'),
    visgraat: plankTexture(document, 'visgraat'),
    tiles: tileTexture(document),
    plain: plainFloorTexture(document),
  };

  let parts = null; // the meshes of the current room size, rebuilt when the size changes
  let builtFor = '';
  function build(dims) {
    // Free the old shapes on the graphics card; otherwise every new size (a slider drag) leaks memory.
    if (parts) {
      room.remove(parts);
      parts.traverse((mesh) => mesh.geometry?.dispose());
    }
    parts = new THREE.Group();
    const { width: W, height: H, depth: D } = dims;
    const plane = (w, h, material) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
      mesh.receiveShadow = true;
      return mesh;
    };
    // Inner sides face into the room, so the wall nearest to you is culled and you look inside.
    const floor = plane(W, D, materials.floor);
    floor.rotation.x = -Math.PI / 2;
    const ceiling = plane(W, D, materials.ceiling);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = H;
    const back = plane(W, H, materials.back);
    back.position.set(0, H / 2, -D / 2);
    const front = plane(W, H, materials.wall);
    front.rotation.y = Math.PI;
    front.position.set(0, H / 2, D / 2);
    const left = plane(D, H, materials.wall);
    left.rotation.y = Math.PI / 2;
    left.position.set(-W / 2, H / 2, 0);
    const right = plane(D, H, materials.wall);
    right.rotation.y = -Math.PI / 2;
    right.position.set(W / 2, H / 2, 0);
    parts.add(floor, ceiling, back, front, left, right);
    // Everything on a wall (skirting, window, door, shelf) hides together with that wall.
    const onWall = (wall, ...meshes) => meshes.forEach((mesh) => Object.assign(mesh.userData, { wall }));
    onWall('back', back);
    onWall('front', front);
    onWall('left', left);
    onWall('right', right);

    // Skirting boards along the walls.
    const skirt = 0.08;
    for (const [wall, w, x, z, turn] of [['back', W, 0, -D / 2 + 0.006, 0], ['left', D, -W / 2 + 0.006, 0, Math.PI / 2], ['right', D, W / 2 - 0.006, 0, Math.PI / 2], ['front', W, 0, D / 2 - 0.006, 0]]) {
      const board = box(w, skirt, 0.012, materials.white);
      board.position.set(x, skirt / 2, z);
      board.rotation.y = turn;
      onWall(wall, board);
      parts.add(board);
    }

    // Window in the left wall, door in the right wall, as in the CSS room.
    const winW = Math.min(1.3, D * 0.5);
    const winH = Math.min(1.2, H * 0.5);
    const sill = Math.min(0.9, H * 0.35);
    const pane = plane(winW, winH, materials.glass);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(-W / 2 + 0.004, sill + winH / 2, 0);
    onWall('left', pane);
    parts.add(pane);
    for (const [w, h, y, z] of [[winW + 0.1, 0.05, sill, 0], [winW + 0.1, 0.05, sill + winH, 0], [0.05, winH, sill + winH / 2, -winW / 2], [0.05, winH, sill + winH / 2, winW / 2], [0.03, winH, sill + winH / 2, 0]]) {
      const bar = box(0.05, h, w, materials.white);
      bar.position.set(-W / 2 + 0.025, y, z);
      onWall('left', bar);
      parts.add(bar);
    }
    const doorW = Math.min(0.9, D * 0.4);
    const doorH = Math.min(2.05, H * 0.95);
    const door = box(0.03, doorH, doorW, materials.white);
    door.position.set(W / 2 - 0.016, doorH / 2, -D / 4);
    const handle = box(0.06, 0.02, 0.12, materials.metal);
    handle.position.set(W / 2 - 0.05, 1.0, -D / 4 + doorW / 2 - 0.12);
    onWall('right', door, handle);
    parts.add(door, handle);

    // A bench and a plant along the side walls, so the room has depth and shadows.
    if (W >= 1.5 && H >= 1.5) {
      const bench = box(0.38, 0.42, D * 0.26, materials.wood);
      bench.position.set(-W / 2 + 0.24, 0.21, D * 0.18);
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.34, 24), materials.pot);
      pot.position.set(W / 2 - 0.3, 0.17, D / 2 - 0.35);
      const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), materials.leaf);
      plant.position.set(W / 2 - 0.3, 0.6, D / 2 - 0.35);
      for (const mesh of [pot, plant]) mesh.castShadow = mesh.receiveShadow = true;
      parts.add(bench, pot, plant);
    }

    // The shelf (rek ophangen): a board on two consoles, on the back wall.
    const shelf = new THREE.Group();
    const board = box(Math.min(1.2, W * 0.5), 0.03, 0.25, materials.wood);
    board.position.set(0, Math.min(1.5, H * 0.6), -D / 2 + 0.125);
    shelf.add(board);
    for (const x of [-0.4, 0.4].map((v) => v * Math.min(1, W / 2.4))) {
      const bracket = box(0.03, 0.18, 0.2, materials.metal);
      bracket.position.set(x, board.position.y - 0.105, -D / 2 + 0.1);
      shelf.add(bracket);
    }
    shelf.name = 'shelf';
    onWall('back', shelf);
    parts.add(shelf);

    // Daylight from outside the window, aimed at the floor in the middle.
    sun.position.set(-W / 2 - 3, H + 2.5, 1.2);
    sun.target.position.set(0, 0, 0);
    const reach = Math.max(W, D, H) * 0.9;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.5, far: 20 });
    sun.shadow.camera.updateProjectionMatrix();

    room.add(parts);
    room.position.y = -H / 2;
  }

  // Keep the whole room in view: distance from its size, the field of view and the shape of the stage.
  function frame(dims) {
    const aspect = camera.aspect || 1;
    const radius = 0.5 * Math.hypot(dims.width, dims.depth, dims.height);
    const vertical = (FOV * Math.PI) / 360;
    const horizontal = Math.atan(Math.tan(vertical) * aspect);
    const distance = (radius / Math.sin(Math.min(vertical, horizontal))) * 0.95;
    camera.position.set(0, Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(0, -dims.height * 0.06, 0);
  }

  // The camera stays on the front side, so the walls to hide follow from the turn alone (tested in room-scene.js).
  // room.rotation.y is the shown yaw in radians; three.js and the CSS room turn the same way.
  function hideNearWalls() {
    const hidden = hiddenWalls((room.rotation.y * 180) / Math.PI);
    parts.traverse((mesh) => {
      if (mesh.userData.wall) mesh.visible = !hidden.includes(mesh.userData.wall) && (mesh.name !== 'shelf' || shelfOn);
    });
  }
  let shelfOn = false;

  let state = { yaw: 0, size: DEFAULT_SIZE, projectId: '', paintHex: null, pattern: 'recht' };
  let dims = roomDimensions(DEFAULT_SIZE);
  let shownYaw = null;
  let frameRequest = 0;
  const timings = [];

  function draw() {
    frameRequest = 0;
    const target = (state.yaw * Math.PI) / 180;
    // Ease towards the asked turn; the panel already keeps the turn on the short way round.
    shownYaw = shownYaw === null ? target : shownYaw + (target - shownYaw) * 0.2;
    if (Math.abs(target - shownYaw) < 0.001) shownYaw = target;
    room.rotation.y = shownYaw;
    hideNearWalls();
    const start = win.performance.now();
    renderer.render(scene, camera);
    timings.push(win.performance.now() - start);
    if (timings.length > 60) timings.shift();
    stage.dataset.renderMs = (timings.reduce((a, b) => a + b, 0) / timings.length).toFixed(2);
    if (shownYaw !== target) request();
  }
  const request = () => {
    if (!frameRequest) frameRequest = win.requestAnimationFrame(draw);
  };

  function resize() {
    const { clientWidth: w, clientHeight: h } = stage;
    if (w <= 0 || h <= 0) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    frame(dims);
    request();
  }
  if (win.ResizeObserver) new win.ResizeObserver(resize).observe(stage);

  // The panel calls render with the full state after every change.
  function render(next) {
    // The panel's yaw is unwrapped to -180..180; keep the shown angle continuous across that seam.
    if (shownYaw !== null) {
      const target = (next.yaw * Math.PI) / 180;
      const turns = Math.round((shownYaw - target) / (2 * Math.PI));
      next = { ...next, yaw: next.yaw + turns * 360 };
    }
    state = { ...state, ...next, size: next.size || state.size };
    dims = roomDimensions(state.size);
    const key = `${dims.width}x${dims.height}x${dims.depth}`;
    if (key !== builtFor) {
      build(dims);
      builtFor = key;
      frame(dims);
    }
    const look = surfacesFor(state);
    materials.back.map = look.back.kind === 'tiles' ? textures.tiles : null;
    materials.back.color.set(look.back.kind === 'paint' ? look.back.color : look.back.kind === 'tiles' ? 0xffffff : wallColor);
    materials.back.roughness = look.back.kind === 'tiles' ? 0.25 : 0.92;
    if (look.back.kind === 'tiles') textures.tiles.repeat.set(dims.width / 1.2, dims.height / 1.2);
    const floorTexture = look.floor.kind === 'planks' ? textures[look.floor.pattern] : textures.plain;
    floorTexture.repeat.set(dims.width / (PLANK_CELLS * PLANK_WIDTH), dims.depth / (PLANK_CELLS * PLANK_WIDTH));
    materials.floor.map = floorTexture;
    materials.back.needsUpdate = true;
    materials.floor.needsUpdate = true;
    shelfOn = look.shelf;
    request();
  }

  resize();
  return { render, canvas };
}
