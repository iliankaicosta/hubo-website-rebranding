// The way through the example store: where a product stands, how to walk there, and a map drawn in perspective like a
// navigation app. Places are fixed. Colors live in styles.css (classes); nothing here sets a color.
const NS = 'http://www.w3.org/2000/svg';
const AISLES = 10;
const ROWS = 'ABCDEF';
const GRID = { left: 36, step: 36, top: 52, rowStep: 74, shelfStep: 12 };
const FLOOR = { width: 400, height: 596 };
const SHELF = { top: 34, bottom: 504, width: 12, height: 20 };
const CORRIDORS = [18, 530]; // at the back and at the entrance: only there you walk sideways
const PER_METRE = 12;

export function entrance() {
  return { x: FLOOR.width / 2, y: 562 };
}

const aisleNumber = (aisle) => (Number.isInteger(Number(aisle)) && aisle >= 1 && aisle <= AISLES ? Number(aisle) : null);

export const isAisle = (aisle) => aisleNumber(aisle) !== null;

// Higher aisles are further right; shelf letter and number set the height inside the aisle.
export function locate(aisle, shelf) {
  const n = aisleNumber(aisle);
  if (!n) return entrance();
  const [, letter = 'A', digits = '1'] = /^([A-Za-z])(\d+)?/.exec(String(shelf ?? '')) ?? [];
  const row = Math.max(0, ROWS.indexOf(letter.toUpperCase()));
  return { x: GRID.left + (n - 1) * GRID.step, y: GRID.top + row * GRID.rowStep + (Number(digits || 1) - 1) * GRID.shelfStep };
}

const placeOf = (stop) => (stop ? locate(stop.aisle, stop.shelf) : entrance());
const lengthOf = (points) => points.slice(1).reduce((sum, p, i) => sum + Math.abs(p.x - points[i].x) + Math.abs(p.y - points[i].y), 0);

// The corners you walk past, from one stop (null: the entrance) to another.
export function walk(from, to) {
  const [a, b] = [placeOf(from), placeOf(to)];
  if (a.x === b.x) return [a, b];
  return CORRIDORS.map((y) => [a, { x: a.x, y }, { x: b.x, y }, b])
    .reduce((best, route) => (lengthOf(route) < lengthOf(best) ? route : best));
}

// How far that is, on the plan.
export const steps = (from, to) => lengthOf(walk(from, to));

// Like house numbers: odd on the left and even on the right, seen from the entrance. -1 or 1.
export const shelfSide = (shelf) => (Number(/\d+/.exec(String(shelf ?? ''))?.[0] ?? 1) % 2 ? -1 : 1);

// On which hand the shelf is when you arrive; null when you do not walk or the aisle is unknown.
export function sideOnArrival(from, to) {
  const way = walk(from, to);
  const [before, end] = way.slice(-2);
  if (!isAisle(to.aisle) || before.y === end.y) return null;
  return (shelfSide(to.shelf) < 0) === (before.y > end.y) ? 'linkerkant' : 'rechterkant';
}

// From one aisle to another: round the back or along the front. Left and right on arrival depend on it.
export function wayRound(from, to) {
  const way = walk(from, to);
  if (!isAisle(from?.aisle) || !isAisle(to.aisle) || way.length < 4) return null;
  return way[1].y === CORRIDORS[0] ? 'Loop achteraan om.' : 'Loop vooraan om.';
}

// What to do now, in one sentence, seen with the entrance behind you.
export function directions(from, to) {
  const metres = Math.round(lengthOf(walk(from, to)) / PER_METRE);
  const [now, next] = [aisleNumber(from?.aisle), aisleNumber(to.aisle)];
  const say = (turn, text) => ({ turn, text, metres });
  if (!next) return { ...say('here', 'Vraag een medewerker waar dit product ligt.'), metres: 0 };
  const [a, b] = [placeOf(from), placeOf(to)];
  if (now === next) {
    if (a.y === b.y) return say('here', 'Je bent er al: het ligt in hetzelfde rek.');
    return a.y > b.y
      ? say('straight', `Blijf in gang ${next}, loop verder de winkel in.`)
      : say('back', `Blijf in gang ${next}, loop richting de ingang.`);
  }
  const turn = b.x > a.x ? 'right' : 'left';
  if (now) {
    const steps = next - now;
    if (steps === 1) return say(turn, `Ga naar de volgende gang: gang ${next}.`);
    if (steps === -1) return say(turn, `Ga naar de vorige gang: gang ${next}.`);
    return say(turn, `Ga naar gang ${next}, ${Math.abs(steps)} gangen ${steps > 0 ? 'verder' : 'terug'}.`);
  }
  if (Math.abs(b.x - a.x) < GRID.step) return say('straight', `Loop rechtdoor naar gang ${next}.`);
  return say(turn, `Ga na de ingang naar ${turn === 'right' ? 'rechts' : 'links'}, tot gang ${next}.`);
}

// Seen from above and behind the entrance: a place on the floor (and a height) becomes a place in the drawing.
const VIEW = { width: 400, height: 344 };
const CAMERA = { x: 200, y: 940, z: 560, down: 0.7, zoom: 590, middle: 146 };
export function project(x, y, z = 0) {
  const [cos, sin] = [Math.cos(CAMERA.down), Math.sin(CAMERA.down)];
  const [ahead, up] = [CAMERA.y - y, z - CAMERA.z];
  const scale = CAMERA.zoom / (ahead * cos - up * sin);
  return [CAMERA.x + (x - CAMERA.x) * scale, CAMERA.middle - (ahead * sin + up * cos) * scale].map((v) => Math.round(v * 10) / 10);
}

function svg(document, tag, attrs = {}, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

// stops: [{ aisle, shelf }] in walking order; done: how many are behind you; current: index or -1;
// from: the stop where you are now, or null at the entrance.
export function renderStoreMap(document, { stops, done, current, from }) {
  const draw = (tag, attrs, ...children) => svg(document, tag, attrs, ...children);
  const flat = (points) => points.map((p) => project(...p).join(',')).join(' ');
  const plane = (className, x1, y1, x2, y2, z = 0) => draw('polygon', { class: className, points: flat([[x1, y1, z], [x2, y1, z], [x2, y2, z], [x1, y2, z]]) });
  const label = (className, [x, y], content) => draw('text', { class: className, x, y, 'text-anchor': 'middle' }, content);
  const target = stops[current];
  const door = entrance();
  const you = placeOf(from);
  const title = target
    ? `Plattegrond: ga naar gang ${target.aisle}, rek ${target.shelf}`
    : 'Plattegrond: je route is klaar, alle producten zijn gehad';
  const map = draw('svg', { class: 'store-map', viewBox: `0 0 ${VIEW.width} ${VIEW.height}`, role: 'img', 'aria-label': title },
    draw('title', {}, title),
    plane('map-floor', 4, 2, FLOOR.width - 4, FLOOR.height - 4));

  const goal = target ? aisleNumber(target.aisle) : null;
  for (let n = 1; n <= AISLES; n += 1) {
    const x = GRID.left + (n - 1) * GRID.step;
    map.append(plane(`map-aisle${n === goal ? ' is-current' : ''}`, x - 12, SHELF.top, x + 12, SHELF.bottom + 24));
  }
  // The shelves, from the outside in: that way each one hides what is behind it.
  const shelves = Array.from({ length: AISLES + 1 }, (_, i) => GRID.left + (i - 0.5) * GRID.step)
    .sort((a, b) => Math.abs(b - CAMERA.x) - Math.abs(a - CAMERA.x));
  for (const x of shelves) {
    const [left, right, h] = [x - SHELF.width / 2, x + SHELF.width / 2, SHELF.height];
    const side = x < CAMERA.x ? right : left;
    map.append(draw('g', { class: 'map-shelf' },
      draw('polygon', { class: 'map-shelf-side', points: flat([[side, SHELF.top], [side, SHELF.bottom], [side, SHELF.bottom, h], [side, SHELF.top, h]]) }),
      draw('polygon', { class: 'map-shelf-front', points: flat([[left, SHELF.bottom], [right, SHELF.bottom], [right, SHELF.bottom, h], [left, SHELF.bottom, h]]) }),
      plane('map-shelf-top', left, SHELF.top, right, SHELF.bottom, h)));
  }

  if (goal) {
    const points = flat(walk(from, target).map((p) => [p.x, p.y]));
    map.append(draw('polyline', { class: 'map-path', points }), draw('polyline', { class: 'map-path-flow', points }));
  }

  for (let n = 1; n <= AISLES; n += 1) {
    const at = project(GRID.left + (n - 1) * GRID.step, SHELF.bottom + 14);
    if (n === goal) map.append(draw('circle', { class: 'map-goal', cx: at[0], cy: at[1] - 5, r: 14 }));
    map.append(label(`map-aisle-label${n === goal ? ' is-current' : ''}`, at, n));
  }

  const [doorX, doorY] = project(door.x, 584);
  map.append(draw('g', { class: 'map-entrance', 'data-x': door.x, 'data-y': door.y }, label('map-entrance-label', from ? [doorX, doorY] : [doorX - 40, doorY - 9], 'Ingang')));

  stops.forEach((stop, i) => {
    const p = placeOf(stop);
    const [x, y] = project(p.x, p.y);
    const group = draw('g', { class: `map-stop${i === current ? ' is-current' : ''}${i < done || stop.taken ? ' is-done' : ''}`, 'data-index': i + 1, 'data-x': p.x, 'data-y': p.y });
    if (i === current) group.setAttribute('aria-current', 'step');
    else if (aisleNumber(stop.aisle) !== goal) group.append(draw('circle', { cx: x, cy: y, r: 4.5 }));
    map.append(group);
  });

  const [youX, youY] = project(you.x, you.y);
  map.append(draw('g', { class: 'map-you', 'aria-label': 'Jij', 'data-x': you.x, 'data-y': you.y },
    draw('circle', { class: 'map-pulse', cx: youX, cy: youY, r: 15 }),
    draw('circle', { class: 'map-you-dot', cx: youX, cy: youY, r: 8 }),
    label('map-you-label', [youX + (from && target && placeOf(target).x >= you.x ? -26 : 26), youY + 5], 'Jij')));

  if (target && goal) {
    const [x, y] = project(placeOf(target).x, placeOf(target).y);
    map.append(draw('g', { class: 'map-pin' },
      draw('ellipse', { class: 'map-pin-shadow', cx: x, cy: y, rx: 8, ry: 3.5 }),
      draw('path', { class: 'map-pin-shape', d: `M${x} ${y}c-3-9-17-15-17-29a17 17 0 0 1 34 0c0 14-14 20-17 29z` }),
      label('map-pin-label', [x, y - 24], target.shelf)));
  }
  return map;
}
