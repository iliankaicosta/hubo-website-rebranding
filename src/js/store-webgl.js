// The moving 3D store (feedback Ilian, 25 Dec), drawn with three.js. It only draws and moves; where the camera stands comes
// from store-camera.js and the places from store-map.js. Not tested in jsdom (no WebGL): checked in the browser.
import * as THREE from 'three';
import { entrance, isAisle, locate, shelfSide, walk } from './store-map.js';
import { between, cameraOf, dragMeans, ease, FIELD_OF_VIEW, followView, headingAlong, lengthAlong, metres, pointAlong, project, shelfView, storeView, wayView } from './store-camera.js';

const AISLES = 10;
const FRONT = 42; // where the shelves begin and end, in meters
const BACK = 34 / 12;
const SHELF = { width: 1, height: 1.9, levels: [0.12, 0.7, 1.28] };
const GLIDE = 900; // ms
const PITCH = [0.3, 1.45];
const DISTANCE = [4, 75];

const placeOf = (stop) => metres([stop ? locate(stop.aisle, stop.shelf) : entrance()])[0];
const clamp = (value, [low, high]) => Math.min(high, Math.max(low, value));

export function createStoreScene({ host, photoOf, onMove, onLost }) {
  const document = host.ownerDocument;
  const win = document.defaultView;
  const styles = win.getComputedStyle(document.documentElement);
  const color = (name) => new THREE.Color(styles.getPropertyValue(name).trim() || '#ffffff');
  const calm = win.matchMedia('(prefers-reduced-motion: reduce)');

  const canvas = document.createElement('canvas');
  const layer = Object.assign(document.createElement('div'), { className: 'store-labels' });
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(win.devicePixelRatio || 1, 2));
  host.append(canvas, layer);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, color('--color-blue-20'), 2.4));
  const lamp = new THREE.DirectionalLight(0xffffff, 1.5);
  lamp.position.set(-14, 30, 22);
  scene.add(lamp);

  const box = new THREE.BoxGeometry(1, 1, 1);
  const matte = (name) => new THREE.MeshLambertMaterial({ color: color(name) });
  const flat = (name) => new THREE.MeshBasicMaterial({ color: color(name) });
  const materials = { floor: flat('--color-white'), shelf: matte('--color-white'), aisle: flat('--color-blue-20'), way: flat('--color-blue'), arrow: flat('--color-white'), goal: matte('--color-red') };
  Object.assign(materials.goal, { depthTest: false }); // never hidden behind a shelf
  function block(material, x, y, z, width, height, depth, parent = scene) {
    const mesh = new THREE.Mesh(box, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    parent.add(mesh);
    return mesh;
  }

  block(materials.floor, 16.67, -0.1, 24.8, 34.5, 0.2, 50.5);
  const lit = block(materials.aisle, 0, 0.01, (BACK + FRONT) / 2, 2, 0.02, FRONT - BACK); // the aisle you go to

  // The shelves, filled with boxes in calm colours, so only the way and the product stand out.
  const long = FRONT - BACK;
  const goods = [];
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i <= AISLES; i += 1) {
    const x = 1.5 + i * 3;
    block(materials.shelf, x, SHELF.height / 2, (BACK + FRONT) / 2, 0.08, SHELF.height, long);
    for (const y of SHELF.levels) block(materials.shelf, x, y - 0.03, (BACK + FRONT) / 2, SHELF.width, 0.05, long);
    for (const side of [-1, 1]) {
      for (const y of SHELF.levels) {
        for (let z = BACK + 0.3; z < FRONT - 0.3; z += 0.55) goods.push({ x: x + side * 0.26, y, z, height: 0.28 + random() * 0.22, tone: Math.floor(random() * 5) });
      }
    }
  }
  const tones = ['--color-blue-10', '--color-blue-20', '--color-blue-20', '--color-product-wall', '--color-product-grout'].map(color);
  const stock = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial(), goods.length);
  const matrix = new THREE.Matrix4();
  goods.forEach(({ x, y, z, height, tone }, i) => {
    stock.setMatrixAt(i, matrix.makeScale(0.42, height, 0.46).setPosition(x, y + height / 2, z));
    stock.setColorAt(i, tones[tone]);
  });
  stock.computeBoundingSphere();
  scene.add(stock);

  const route = new THREE.Group();
  scene.add(route);
  const chevron = new THREE.Shape([[0, 0.34], [0.3, -0.02], [0.3, -0.26], [0, 0.1], [-0.3, -0.26], [-0.3, -0.02]].map(([x, y]) => new THREE.Vector2(x, y)));
  const arrowShape = new THREE.ShapeGeometry(chevron).rotateX(-Math.PI / 2);
  const round = new THREE.CylinderGeometry(0.35, 0.35, 0.04, 24);

  // Words and photos lie over the picture as ordinary HTML: always sharp and always the same size.
  let labels = [];
  function label(className, at, ...content) {
    const node = Object.assign(document.createElement('div'), { className: `store-label ${className}` });
    node.append(...content);
    layer.append(node);
    const item = { node, at };
    labels.push(item);
    return item;
  }

  const fingers = new Map(); // on the picture now
  let path = [placeOf(null), placeOf(null)];
  let goal = null; // { x, z, side } of the product, or null when there is only the store to see
  let view = null;
  let you = null;
  let look = 'way';
  let turn = 0; // of the animation that runs now; a newer one stops it
  let size = { width: 0, height: 0 };
  const aspect = () => (size.width || 1) / (size.height || 1);

  function drawRoute() {
    route.clear();
    const corners = path.filter((p, i) => i === 0 || Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) > 0.01);
    corners.forEach((p, i) => {
      const dot = new THREE.Mesh(round, materials.way);
      dot.position.set(p.x, 0.05, p.z);
      route.add(dot);
      const q = corners[i + 1];
      if (q) block(materials.way, (p.x + q.x) / 2, 0.05, (p.z + q.z) / 2, Math.abs(q.x - p.x) || 0.7, 0.04, Math.abs(q.z - p.z) || 0.7, route);
    });
    const length = lengthAlong(path);
    for (let at = 1.2; at < length - 0.8; at += 1.6) {
      const arrow = new THREE.Mesh(arrowShape, materials.arrow);
      const p = pointAlong(path, at / length);
      arrow.position.set(p.x, 0.09, p.z);
      arrow.rotation.y = headingAlong(path, at / length);
      route.add(arrow);
    }
    if (goal) block(materials.goal, goal.x + goal.side * 1.2, 1, goal.z, 0.6, 0.56, 0.6, route).renderOrder = 1;
  }

  function draw() {
    if (!view || !size.width) return;
    const eye = cameraOf(view);
    camera.position.set(eye.x, eye.y, eye.z);
    camera.lookAt(view.x, view.y, view.z);
    renderer.render(scene, camera);
    for (const { node, at } of labels) {
      const spot = project(view, at, aspect());
      node.hidden = spot.ahead < 1 || Math.abs(spot.x) > 1.1 || Math.abs(spot.y) > 1.1;
      node.style.transform = `translate(${(((spot.x + 1) / 2) * size.width).toFixed(1)}px, ${(((1 - spot.y) / 2) * size.height).toFixed(1)}px)`;
    }
    you?.node.style.setProperty('--turn', `${view.yaw - headingAlong(path, 0)}rad`);
  }

  // Plays a row of [milliseconds, (0 to 1) => view], and stops when you touch the picture or something newer begins.
  function play(parts) {
    turn += 1;
    const mine = turn;
    if (calm.matches) {
      view = parts.at(-1)[1](1);
      return draw();
    }
    let begin = null;
    let part = 0;
    const step = (now) => {
      if (mine !== turn) return;
      begin ??= now;
      while (part < parts.length && now - begin >= parts[part][0]) {
        view = parts[part][1](1);
        begin += parts[part][0];
        part += 1;
      }
      if (part < parts.length) view = parts[part][1]((now - begin) / parts[part][0]);
      draw();
      if (part < parts.length) win.requestAnimationFrame(step);
    };
    win.requestAnimationFrame(step);
  }
  const glide = (from, to, time = GLIDE) => [time, (t) => between(from, to, ease(t))];

  const views = {
    way: () => (goal ? wayView(path, aspect()) : storeView(aspect())),
    shelf: () => shelfView(goal, goal.side),
    store: () => storeView(aspect()),
  };

  // "De weg" walks ahead of you to the shelf, shows the product there, and ends with the whole way in the picture.
  function lookAt(next) {
    look = next;
    view ??= storeView(aspect()); // also before the first picture: a finger may be faster
    const now = view;
    if (look !== 'way' || !goal) return play([glide(now, views[look]())]);
    const length = lengthAlong(path);
    const shelf = views.shelf();
    if (length < 1) return play([glide(now, shelf)]);
    const behind = followView(path, 0);
    const near = followView(path, 1);
    play([
      glide(now, behind),
      [clamp(length * 85, [700, 3600]), (t) => followView(path, ease(t))],
      glide(near, shelf),
      [1100, () => shelf],
      glide(shelf, views.way(), 1200),
    ]);
  }

  function show({ stops, current, from }) {
    fingers.clear(); // the picture may have left the page under a finger
    const target = stops[current];
    const to = target && isAisle(target.aisle) ? target : null;
    path = metres(walk(from, to ?? from));
    goal = to && { ...path.at(-1), side: shelfSide(to.shelf) };
    lit.visible = Boolean(goal);
    if (goal) lit.position.x = goal.x;
    drawRoute();
    layer.replaceChildren();
    labels = [];
    for (const z of from ? [BACK + 0.4, FRONT - 0.4] : [FRONT - 0.4]) { // later you also come in from the back
      for (let n = 1; n <= AISLES; n += 1) label(`store-sign${String(n) === String(to?.aisle) ? ' is-current' : ''}`, { x: n * 3, y: 0, z }, String(n));
    }
    if (from) label('store-door', { ...placeOf(null), y: 0 }, 'Ingang');
    stops.forEach((stop, i) => {
      if (i <= current || stop.taken || !isAisle(stop.aisle) || (stop.aisle === to?.aisle && stop.shelf === to?.shelf)) return;
      const p = placeOf(stop);
      label('store-dot', { x: p.x + shelfSide(stop.shelf), y: 1.1, z: p.z });
    });
    you = label('store-you', { ...path[0], y: 0 }, Object.assign(document.createElement('i')), 'Jij');
    if (goal) label('store-pin', { x: goal.x + goal.side * 1.2, y: 1.4, z: goal.z }, photoOf(to), Object.assign(document.createElement('b'), { textContent: to.shelf }));
    lookAt('way');
  }

  // One finger turns, two fingers move and zoom. A finger going up or down still scrolls the page.
  const middleOf = () => {
    const list = [...fingers.values()];
    const [a, b = a] = list;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) };
  };
  let means = null; // what the first finger does: 'turn', 'scroll' or not clear yet
  let start = { x: 0, y: 0 };
  function free(change) {
    if (!view) return;
    turn += 1; // stops the animation
    if (look) onMove();
    look = null;
    view = { ...view, ...change };
    draw();
  }
  host.addEventListener('pointerdown', (event) => {
    if (event.button) return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    means = event.pointerType === 'mouse' || fingers.size > 1 ? 'turn' : null;
    start = { x: event.clientX, y: event.clientY };
    host.setPointerCapture(event.pointerId);
  });
  host.addEventListener('pointermove', (event) => {
    if (!fingers.has(event.pointerId)) return;
    if (means !== 'turn') {
      means ??= dragMeans(event.clientX - start.x, event.clientY - start.y);
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      return;
    }
    const old = middleOf();
    const count = fingers.size;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const now = middleOf();
    const [dx, dy] = [now.x - old.x, now.y - old.y];
    if (!dx && !dy && now.gap === old.gap) return;
    if (count === 1) return free({ yaw: view.yaw - dx * 0.007, pitch: clamp(view.pitch + dy * 0.005, PITCH) });
    const metre = (2 * view.distance * Math.tan((FIELD_OF_VIEW * Math.PI) / 360)) / size.height; // of one pixel
    const [right, ahead] = [-dx * metre, dy * metre];
    free({
      x: clamp(view.x + right * Math.cos(view.yaw) - ahead * Math.sin(view.yaw), [0, 33]),
      z: clamp(view.z - right * Math.sin(view.yaw) - ahead * Math.cos(view.yaw), [0, 49]),
      distance: clamp(old.gap > 0 && now.gap > 0 ? (view.distance * old.gap) / now.gap : view.distance, DISTANCE),
    });
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) host.addEventListener(type, (event) => fingers.delete(event.pointerId));
  host.addEventListener('touchmove', (event) => { if (event.touches.length > 1) event.preventDefault(); }, { passive: false });
  host.addEventListener('wheel', (event) => {
    if (!event.ctrlKey && !event.metaKey) return; // the page scrolls; a pinch on a trackpad zooms
    event.preventDefault();
    if (view) free({ distance: clamp(view.distance * Math.exp(event.deltaY * 0.01), DISTANCE) });
  }, { passive: false });

  function resize() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    if (width !== size.width || height !== size.height) {
      size = { width, height };
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    draw();
  }
  new win.ResizeObserver(resize).observe(host);
  canvas.addEventListener('webglcontextlost', () => onLost(true));
  canvas.addEventListener('webglcontextrestored', () => {
    onLost(false);
    draw();
  });
  resize();

  return { show, look: lookAt };
}
