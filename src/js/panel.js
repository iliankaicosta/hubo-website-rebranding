// Live drawing of the wall or floor next to the size fields (US-03.3, US-03.11).
import { parseMeters, formatMeters, secondSizeName } from './planner-logic.js';
import { PAINT_COLORS, DEFAULT_PAINT_COLOR } from './paint-colors.js';
import { createRoom3d } from './room3d.js';
import { createScan } from './room-scan.js';

const SVG_NS = 'http://www.w3.org/2000/svg';


// Irregular edges and broad brush strokes for the textured paint (from the approved visual plan).
function paintFilter(document) {
  const make = (tag, attrs, ...children) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    node.append(...children);
    return node;
  };
  return make(
    'svg',
    { class: 'paint-filter', width: '0', height: '0' },
    make(
      'filter',
      { id: 'room-paint-filter', x: '-4%', y: '-2%', width: '108%', height: '104%', 'color-interpolation-filters': 'sRGB' },
      make('feTurbulence', { type: 'fractalNoise', baseFrequency: '.03', numOctaves: '2', seed: '7', result: 'edge' }),
      make('feDisplacementMap', { in: 'SourceGraphic', in2: 'edge', scale: '7', result: 'paint' }),
      make('feTurbulence', { type: 'fractalNoise', baseFrequency: '.05 .003', numOctaves: '2', seed: '2', result: 'strokes' }),
      make('feColorMatrix', { in: 'strokes', type: 'matrix', values: '0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .8 0 0 0 -.36', result: 'light' }),
      make('feColorMatrix', { in: 'strokes', type: 'matrix', values: '0 0 0 0 0 0 0 0 0 0.05 0 0 0 0 .2 0 .8 0 0 -.36', result: 'dark' }),
      make('feComposite', { in: 'light', in2: 'paint', operator: 'in', result: 'lightPaint' }),
      make('feComposite', { in: 'dark', in2: 'paint', operator: 'in', result: 'darkPaint' }),
      make('feMerge', {}, ...['paint', 'darkPaint', 'lightPaint'].map((name) => make('feMergeNode', { in: name })))
    )
  );
}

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
        paintFilter(document),
        div('paint-wall', ...lanes()),
        div('paint-roller', div('roller-drum'), div('roller-stem'), div('roller-handle'))
      );
  layer.setAttribute('aria-hidden', 'true');
  return layer;
}

function createStyleSwitch(document, figure) {
  const group = Object.assign(document.createElement('div'), { className: 'paint-switch' });
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Weergave van de animatie');
  const choices = [['vlak', 'Vlak'], ['textuur', 'Met textuur']];
  const select = (style) => {
    figure.setAttribute('data-style', style);
    [...group.children].forEach((b, i) => b.setAttribute('aria-pressed', String(choices[i][0] === style)));
  };
  for (const [style, label] of choices) {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label });
    b.addEventListener('click', () => select(style));
    group.append(b);
  }
  select('textuur');
  return group;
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
export function createRoomPanel(document, { final = false, color = DEFAULT_PAINT_COLOR, onColor = () => {}, onScanned = () => {} } = {}) {
  const element = document.createElement('figure');
  element.className = 'room-panel';
  element.toggleAttribute('data-final', final);
  element.setAttribute('data-paint', color);

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'room-drawing');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-labelledby', 'room-description');
  const rect = document.createElementNS(SVG_NS, 'rect');
  rect.setAttribute('data-room-surface', '');

  const part = (tag, className) => Object.assign(document.createElement(tag), { className });
  const caption = part('figcaption', 'room-caption');
  // The description already names sizes and area, so the visible caption is hidden from screen readers.
  caption.setAttribute('aria-hidden', 'true');
  const size = part('span', 'room-size');
  const area = part('strong', 'room-area');
  caption.append(size, area);
  const description = Object.assign(part('p', 'room-description visually-hidden'), { id: 'room-description' });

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

  const paint = createPaintLayer(document, final);
  const selectColor = (id) => {
    element.setAttribute('data-paint', id);
    onColor(id);
  };
  const controls = final
    ? null
    : {
        styleSwitch: createStyleSwitch(document, element),
        colors: createColorPicker(document, selectColor, color),
        pauseButton: createPauseButton(document, element),
      };
  // Only attach or detach on a change of job: re-inserting the layer would restart its animation.
  function showPaint(projectId) {
    if (projectId !== 'muur-schilderen') {
      paint.remove();
      controls?.styleSwitch.remove();
      controls?.colors.remove();
      controls?.pauseButton.remove();
    } else if (paint.parentNode !== room.backWall) {
      room.backWall.append(paint);
      if (controls) {
        stage.append(controls.pauseButton);
        caption.after(controls.styleSwitch, controls.colors);
      }
    }
  }

  // Invalid input leaves the last valid drawing of this surface in place.
  function update(widthText, secondText, projectId) {
    showPaint(projectId);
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

  return { element, update, cancelScan: () => scan?.cancel() };
}
