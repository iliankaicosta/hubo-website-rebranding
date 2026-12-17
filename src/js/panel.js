// Live drawing of the wall or floor next to the size fields (US-03.3, US-03.11).
import { parseMeters, formatMeters, secondSizeName } from './planner-logic.js';
import { PAINT_COLORS, DEFAULT_PAINT_COLOR } from './paint-colors.js';
import { createRoom3d } from './room3d.js';
import { createScan } from './room-scan.js';

const SVG_NS = 'http://www.w3.org/2000/svg';


// Decorative layer: a wall of five paint lanes and a roller. All movement is CSS.
// The end result (final) is only the painted wall, without lanes or roller.
function createPaintLayer(document, final) {
  const div = (className, ...children) => {
    const node = Object.assign(document.createElement('div'), { className });
    node.append(...children);
    return node;
  };
  const lanes = () => Array.from({ length: 5 }, () => div('paint-lane'));
  const layer = final
    ? div('room-paint', div('paint-wall'))
    : div(
        'room-paint',
        div('paint-wall', ...lanes()),
        div('paint-roller', div('roller-drum'), div('roller-stem'), div('roller-handle'))
      );
  layer.setAttribute('aria-hidden', 'true');
  return layer;
}

// Decorative layer of rows of equal pieces (planks or tiles). All movement is CSS, per row.
function createRowLayer(document, name, rows, perRow) {
  const div = (className, count = 0, child = () => null) => {
    const node = Object.assign(document.createElement('div'), { className });
    node.append(...Array.from({ length: count }, child));
    return node;
  };
  const layer = div(`room-${name}s`, rows, () => div(`${name}-row`, perRow, () => div(name)));
  layer.setAttribute('aria-hidden', 'true');
  return layer;
}

// Small icon-only toggle in the corner of the drawing (WCAG 2.2.2: moving content can be paused).
function createPauseButton(document, figure) {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'paint-pause' });
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 28 28');
  svg.setAttribute('aria-hidden', 'true');
  const icon = document.createElementNS(SVG_NS, 'path');
  svg.append(icon);
  button.append(svg);
  const show = (paused) => {
    figure.toggleAttribute('data-paused', paused);
    button.setAttribute('aria-label', paused ? 'Animatie afspelen' : 'Animatie pauzeren');
    icon.setAttribute('d', paused ? 'M11 9l8 5-8 5z' : 'M10 9h3v10h-3zM15 9h3v10h-3z');
  };
  button.addEventListener('click', () => show(!figure.hasAttribute('data-paused')));
  show(false);
  return button;
}

function createColorPicker(document, select, current) {
  const group = Object.assign(document.createElement('div'), { className: 'paint-colors' });
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Kleur van de muur');
  for (const [id, name] of PAINT_COLORS) {
    const b = Object.assign(document.createElement('button'), { type: 'button' });
    b.setAttribute('aria-label', name);
    b.setAttribute('data-paint', id);
    b.setAttribute('aria-pressed', String(id === current));
    b.addEventListener('click', () => {
      select(id);
      [...group.children].forEach((other) => other.setAttribute('aria-pressed', String(other === b)));
    });
    group.append(b);
  }
  return group;
}

// The example room that the demo scan "finds", in meters.
const SCANNED = { width: '4,20', hoogte: '2,60', lengte: '3,50' };

// With final: a still image of the finished job, without animation or controls.
export function createRoomPanel(document, { final = false, color = DEFAULT_PAINT_COLOR, onColor = () => {}, onScanned = () => {}, descriptionId = 'room-description' } = {}) {
  const element = document.createElement('figure');
  element.className = 'room-panel';
  element.toggleAttribute('data-final', final);
  element.setAttribute('data-paint', color);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'room-drawing');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-labelledby', descriptionId);
  const rect = document.createElementNS(SVG_NS, 'rect');
  rect.setAttribute('data-room-surface', '');

  const part = (tag, className) => Object.assign(document.createElement(tag), { className });
  const caption = part('figcaption', 'room-caption');
  // The description already names sizes and area, so the visible caption is hidden from screen readers.
  caption.setAttribute('aria-hidden', 'true');
  const size = part('span', 'room-size');
  const area = part('strong', 'room-area');
  caption.append(size, area);
  const description = Object.assign(part('p', 'room-description visually-hidden'), { id: descriptionId });

  const stage = part('div', 'room-stage');
  const room = createRoom3d(document, stage);
  stage.append(svg, room.world);
  element.append(stage, caption, description);

  let second = null;
  let scan = null;
  if (!final) {
    room.makeTurnable();
    scan = createScan(document, {
      figure: element,
      room,
      onDone() {
        onScanned(SCANNED.width, SCANNED[second]);
        return `${SCANNED.width} × ${SCANNED[second]}`;
      },
    });
    stage.append(scan.line, scan.status);
    element.append(scan.button);
  }

  // The animation of each job and the face of the room it is drawn on.
  const animations = {
    'muur-schilderen': { layer: createPaintLayer(document, final), face: room.backWall },
    'laminaat-leggen': { layer: createRowLayer(document, 'plank', 10, 3), face: room.floor },
    'badkamer-betegelen': { layer: createRowLayer(document, 'tile', 7, 8), face: room.backWall },
  };
  const selectColor = (id) => {
    element.setAttribute('data-paint', id);
    onColor(id);
  };
  const controls = final
    ? null
    : {
        colors: createColorPicker(document, selectColor, color),
        pauseButton: createPauseButton(document, element),
      };
  // Only attach or detach on a change of job: re-inserting the layer would restart its animation.
  function showAnimation(projectId) {
    const active = animations[projectId];
    for (const animation of Object.values(animations)) if (animation !== active) animation.layer.remove();
    if (projectId !== 'muur-schilderen') controls?.colors.remove();
    if (!active) controls?.pauseButton.remove();
    else if (active.layer.parentNode !== active.face) {
      active.face.append(active.layer);
      if (controls) {
        stage.append(controls.pauseButton);
        if (projectId === 'muur-schilderen') caption.after(controls.colors);
      }
    }
  }

  // Invalid input leaves the last valid drawing of this surface in place.
  function update(widthText, secondText, projectId) {
    showAnimation(projectId);
    second = secondSizeName(projectId);
    const isWall = second === 'hoogte';
    const surface = isWall ? 'muur' : 'vloer';
    const width = parseMeters(widthText);
    const height = parseMeters(secondText);
    if (width === null || height === null) {
      if (svg.getAttribute('data-surface') === surface && rect.isConnected) return;
      svg.setAttribute('data-surface', surface);
      rect.remove();
      size.textContent = '';
      area.textContent = '';
      description.textContent = `Vul geldige maten in om je ${surface} te zien.`;
      return;
    }
    svg.setAttribute('data-surface', surface);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    rect.setAttribute('width', String(width));
    rect.setAttribute('height', String(height));
    svg.append(rect);
    room.show(width, height, !isWall);
    const areaText = `${((width * height) / 10000).toFixed(1).replace('.', ',')} m²`;
    size.textContent = `${formatMeters(width)} × ${formatMeters(height)} m`;
    area.textContent = areaText;
    description.textContent = `Je ${surface} is ${formatMeters(width)} m breed en ${formatMeters(height)} m ${isWall ? 'hoog' : 'lang'}. Dat is ${areaText}.`;
  }

  return { element, update, turnTo: room.turnTo, cancelScan: () => scan?.cancel() };
}
