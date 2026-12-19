// Floor plan of the example store (US-05.7): fixed places for aisle and shelf, drawn as one SVG.
// Colors live in styles.css (classes); nothing here sets a color.
const NS = 'http://www.w3.org/2000/svg';
const AISLES = 10;
const ROWS = 'ABCDEF';
const GRID = { left: 36, step: 36, top: 52, rowStep: 74, shelfStep: 12 };
const VIEW = { width: 400, height: 596 };
const AISLE = { top: 34, bottom: 504, width: 24 };

export function entrance() {
  return { x: VIEW.width / 2, y: 562 };
}

// Higher aisles are further right; shelf letter and number set the height inside the aisle.
export function locate(aisle, shelf) {
  const n = Number(aisle);
  if (!Number.isInteger(n) || n < 1 || n > AISLES) return entrance();
  const [, letter = 'A', digits = '1'] = /^([A-Za-z])(\d+)?/.exec(String(shelf ?? '')) ?? [];
  const row = Math.max(0, ROWS.indexOf(letter.toUpperCase()));
  return { x: GRID.left + (n - 1) * GRID.step, y: GRID.top + row * GRID.rowStep + (Number(digits || 1) - 1) * GRID.shelfStep };
}

function svg(document, tag, attrs = {}, ...children) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}
const text = (document, className, x, y, content, anchor = 'middle') =>
  svg(document, 'text', { class: className, x, y, 'text-anchor': anchor }, content);

// stops: [{ aisle, shelf }] in walking order; done: how many are behind you; current: index or -1.
export function renderStoreMap(document, { stops, done, current }) {
  const places = stops.map((stop) => locate(stop.aisle, stop.shelf));
  const door = entrance();
  const you = done > 0 ? places[done - 1] : door;
  const label = current >= 0
    ? `Plattegrond: ga naar gang ${stops[current].aisle}, rek ${stops[current].shelf}`
    : 'Plattegrond: je route is klaar, alle producten zijn gehad';
  const map = svg(document, 'svg', { class: 'store-map', viewBox: `0 0 ${VIEW.width} ${VIEW.height}`, role: 'img', 'aria-label': label },
    svg(document, 'title', {}, label),
    svg(document, 'rect', { class: 'map-floor', x: 4, y: 4, width: VIEW.width - 8, height: VIEW.height - 8, rx: 12 }));

  for (let n = 1; n <= AISLES; n += 1) {
    const x = GRID.left + (n - 1) * GRID.step;
    map.append(
      svg(document, 'rect', { class: 'map-aisle', x: x - AISLE.width / 2, y: AISLE.top, width: AISLE.width, height: AISLE.bottom - AISLE.top, rx: 4 }),
      text(document, 'map-aisle-label', x, 24, n));
  }
  [...ROWS].forEach((letter, row) => map.append(
    text(document, 'map-row-label', VIEW.width - 8, GRID.top + row * GRID.rowStep + 4, letter, 'end')));

  const points = [door, ...places].map((p) => `${p.x},${p.y}`).join(' ');
  map.append(svg(document, 'polyline', { class: 'map-path', points }));
  if (done > 0) map.append(svg(document, 'polyline', { class: 'map-path map-path-done', points: [door, ...places.slice(0, done)].map((p) => `${p.x},${p.y}`).join(' ') }));

  map.append(svg(document, 'g', { class: 'map-entrance', 'data-x': door.x, 'data-y': door.y },
    svg(document, 'rect', { x: door.x - 36, y: door.y - 10, width: 72, height: 22, rx: 11 }),
    text(document, 'map-entrance-label', door.x, door.y + 5, 'Ingang')));

  stops.forEach((stop, i) => {
    const p = places[i];
    const group = svg(document, 'g', { class: `map-stop${i === current ? ' is-current' : ''}${i < done ? ' is-done' : ''}`, 'data-index': i + 1, 'data-x': p.x, 'data-y': p.y });
    if (i === current) group.setAttribute('aria-current', 'step');
    if (i === current) group.append(svg(document, 'circle', { class: 'map-pulse', cx: p.x, cy: p.y, r: 16 }));
    group.append(svg(document, 'circle', { cx: p.x, cy: p.y, r: i === current ? 14 : 11 }), text(document, 'map-stop-number', p.x, p.y + 4.5, i + 1));
    map.append(group);
  });
  stops.forEach((stop, i) => {
    const p = places[i];
    const right = p.x < VIEW.width / 2;
    map.append(text(document, 'map-shelf-label', p.x + (right ? 18 : -18), p.y + 4, stop.shelf, right ? 'start' : 'end'));
  });

  map.append(svg(document, 'g', { class: 'map-you', 'aria-label': 'Jij', 'data-x': you.x, 'data-y': you.y },
    svg(document, 'circle', { class: 'map-you-halo', cx: you.x, cy: you.y - 26, r: 16 }),
    svg(document, 'circle', { class: 'map-you-dot', cx: you.x, cy: you.y - 26, r: 8 }),
    text(document, 'map-you-label', you.x, you.y - 50, 'Jij')));
  return map;
}
