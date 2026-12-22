// The illustrated 3D room (US-03.12): CSS 3D faces, fitted in the stage, turned with --room-yaw.
import { createCoaster, releaseVelocity } from './momentum.js';
import { WALL_JOB, FLOOR_JOB, hiddenWalls } from './room-scene.js';

export const START_YAW = -24;
const TURN_STEP = 15;
const DRAG_DEG_PER_PX = 0.35;
const SVG_NS = 'http://www.w3.org/2000/svg';

// All in meters. Rooms up to the reference size share one scale, so dragging a slider does not zoom;
// only a larger room zooms out, as a whole.
const DOOR = { width: 0.9, height: 2.05 };
const WINDOW = { width: 1.3, height: 1.2, sill: 0.9 };

// Furniture along the side walls, in meters from the back left corner, so the back wall stays clear.
function furniture(width, depth) {
  return [
    { kind: 'wood', x: 0.05, z: depth * 0.68, w: 0.38, h: 0.42, d: depth * 0.26, lift: 0 },
    { kind: 'pot', x: width - 0.43, z: depth - 0.47, w: 0.3, h: 0.34, d: 0.3, lift: 0 },
    { kind: 'plant', x: width - 0.48, z: depth - 0.52, w: 0.4, h: 0.6, d: 0.4, lift: 0.34 },
  ];
}

function el(document, className, ...children) {
  const node = Object.assign(document.createElement('div'), { className });
  node.append(...children);
  return node;
}

export function createRoom3d(document, stage, tools = stage) {
  const world = el(document, 'room-world');
  world.setAttribute('aria-hidden', 'true');
  const faces = {};
  for (const name of ['floor', 'back', 'left', 'right', 'front', 'ceiling']) {
    faces[name] = el(document, 'room-face');
    faces[name].setAttribute('data-face', name);
    world.append(faces[name]);
  }
  const roomWindow = el(document, 'room-window');
  const door = el(document, 'room-door');
  faces.left.append(roomWindow);
  faces.right.append(door);
  const boxes = furniture(1, 1).map(({ kind }) => {
    const box = el(document, 'room-box', ...['front', 'back', 'left', 'right', 'top'].map((side) => el(document, `room-box-${side}`)));
    box.setAttribute('data-kind', kind);
    world.append(box);
    return box;
  });

  // Walls whose inner side points at the viewer get data-facing="front" and are hidden by the stylesheet.
  // Listeners (such as the WebGL view) hear every turn and every new size.
  const listeners = [];
  const notify = () => listeners.forEach((listener) => listener({ yaw, size }));
  let yaw = 0;
  let spin = 0; // unwrapped angle, so the transition never swings the long way round at +-180
  function turnTo(degrees) {
    const wrapped = ((degrees % 360) + 360) % 360;
    const next = wrapped > 180 ? wrapped - 360 : wrapped;
    spin += ((next - yaw + 540) % 360) - 180;
    yaw = next;
    world.style.setProperty('--room-yaw', `${yaw}deg`);
    world.style.setProperty('--room-spin', `${spin}deg`);
    const hidden = hiddenWalls(yaw);
    for (const name of ['front', 'back', 'left', 'right']) faces[name].setAttribute('data-facing', hidden.includes(name) ? 'front' : 'back');
    notify();
  }
  // Sizes in cm: width and height of the back wall, or width and length of the floor.
  let size = null;
  turnTo(START_YAW);

  function place(node, width, height, x, y, z, rotate = '') {
    node.style.width = `${width}px`;
    node.style.height = `${height}px`;
    node.style.transform = `translate3d(${x}px, ${y}px, ${z}px) ${rotate}`;
  }

  function fit() {
    const stageWidth = stage.clientWidth;
    const stageHeight = stage.clientHeight;
    if (!size || stageWidth <= 0 || stageHeight <= 0) return;
    const width = size.width / 100;
    const reference = size.isFloor ? FLOOR_JOB : WALL_JOB;
    const depth = size.isFloor ? size.second / 100 : reference.depth;
    const height = size.isFloor ? reference.height : size.second / 100;
    const framed = { width: Math.max(width, reference.width), depth: Math.max(depth, reference.depth), height: Math.max(height, reference.height) };
    const scale = Math.min((stageWidth * 0.88) / (framed.width + framed.depth * 0.45), (stageHeight * 0.84) / (framed.height + framed.depth * 0.5));
    const [W, H, D] = [width * scale, height * scale, depth * scale];
    world.style.setProperty('--wall-width', `${W.toFixed(3)}px`);
    world.style.setProperty('--wall-height', `${(size.isFloor ? D : H).toFixed(3)}px`);
    place(faces.floor, W, D, -W / 2, H / 2, -D / 2, 'rotateX(90deg)');
    place(faces.back, W, H, -W / 2, -H / 2, -D / 2);
    place(faces.left, D, H, -W / 2, -H / 2, D / 2, 'rotateY(90deg)');
    place(faces.right, D, H, W / 2, -H / 2, -D / 2, 'rotateY(-90deg)');
    place(faces.front, W, H, W / 2, -H / 2, D / 2, 'rotateY(180deg)');
    place(faces.ceiling, W, D, -W / 2, -H / 2, D / 2, 'rotateX(-90deg)');
    const doorHeight = Math.min(DOOR.height, height * 0.95);
    door.style.width = `${Math.min(DOOR.width, depth * 0.4) * scale}px`;
    door.style.height = `${doorHeight * scale}px`;
    const windowHeight = Math.min(WINDOW.height, height * 0.5);
    roomWindow.style.width = `${Math.min(WINDOW.width, depth * 0.5) * scale}px`;
    roomWindow.style.height = `${windowHeight * scale}px`;
    roomWindow.style.top = `${(height - Math.min(WINDOW.sill, height * 0.35) - windowHeight) * scale}px`;
    const fits = width >= 1.5 && height >= 1.5;
    furniture(width, depth).forEach((item, i) => {
      const [x, z, w, h, d] = [item.x * scale - W / 2, item.z * scale - D / 2, item.w * scale, item.h * scale, item.d * scale];
      const top = H / 2 - item.lift * scale - h;
      const [front, back, left, right, lid] = boxes[i].children;
      boxes[i].hidden = !fits;
      place(front, w, h, x, top, z + d);
      place(back, w, h, x + w, top, z, 'rotateY(180deg)');
      place(left, d, h, x, top, z, 'rotateY(-90deg)');
      place(right, d, h, x + w, top, z + d, 'rotateY(90deg)');
      place(lid, w, d, x, top, z, 'rotateX(90deg)');
    });
  }
  const { ResizeObserver } = document.defaultView;
  if (ResizeObserver) new ResizeObserver(fit).observe(stage);

  function show(width, second, isFloor) {
    for (const [name, face] of Object.entries(faces)) face.toggleAttribute('data-measured', name === (isFloor ? 'floor' : 'back'));
    size = { width, second, isFloor };
    fit();
    notify();
  }

  let stopRolling = () => {}; // set by makeTurnable: buttons and keys take over from a rolling room
  function turnButton(label, direction, path) {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'room-turn' });
    button.setAttribute('aria-label', label);
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 28 28');
    svg.setAttribute('aria-hidden', 'true');
    const icon = document.createElementNS(SVG_NS, 'path');
    icon.setAttribute('d', path);
    svg.append(icon);
    button.append(svg);
    button.addEventListener('click', () => { stopRolling(); turnTo(yaw + direction * TURN_STEP); });
    return button;
  }

  // Turning by dragging over the stage, and with two buttons for the keyboard.
  function makeTurnable() {
    let drag = null;
    let samples = [];
    const win = document.defaultView;
    // After you let go the room keeps turning and slows down; a new grab takes over at once.
    const coaster = createCoaster({
      requestFrame: (fn) => win.requestAnimationFrame(fn),
      cancelFrame: (handle) => win.cancelAnimationFrame(handle),
      now: () => win.performance.now(),
      reduced: () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
      onMove: (dx) => turnTo(yaw + dx * DRAG_DEG_PER_PX),
      onEnd: () => { if (!drag) stage.removeAttribute('data-dragging'); },
    });
    stopRolling = () => coaster.stop();
    stage.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.target.closest?.('button')) return;
      coaster.stop();
      samples = [];
      drag = { x: event.clientX, yaw };
      stage.setPointerCapture?.(event.pointerId);
      stage.setAttribute('data-dragging', '');
    });
    stage.addEventListener('pointermove', (event) => {
      if (!drag) return;
      turnTo(drag.yaw + (event.clientX - drag.x) * DRAG_DEG_PER_PX);
      samples.push({ t: event.timeStamp, x: event.clientX, y: 0 });
      if (samples.length > 8) samples.shift();
    });
    const release = (event) => {
      const wasTurning = !!drag && event.type === 'pointerup';
      drag = null;
      const rolling = wasTurning && coaster.start({ ...releaseVelocity(samples, event.timeStamp), vy: 0 });
      samples = [];
      if (!rolling) stage.removeAttribute('data-dragging');
    };
    for (const area of new Set([stage, tools])) area.addEventListener('keydown', (event) => {
      const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!direction) return;
      event.preventDefault();
      stopRolling();
      turnTo(yaw + direction * TURN_STEP);
    });
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    stage.classList.add('is-turnable');
    stage.setAttribute('role', 'group');
    stage.setAttribute('tabindex', '0');
    stage.setAttribute('aria-label', 'Draai de kamer met de pijltoetsen of sleep');
    const controls = el(
      document,
      'room-turns',
      turnButton('Draai naar links', -1, 'M17 8l-6 6 6 6z'),
      turnButton('Draai naar rechts', 1, 'M11 8l6 6-6 6z')
    );
    tools.append(controls);
  }

  const onChange = (listener) => listeners.push(listener);
  return { world, backWall: faces.back, floor: faces.floor, show, turnTo, makeTurnable, onChange };
}
