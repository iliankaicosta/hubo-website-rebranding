// Live drawing of the wall or floor next to the size fields (US-03.3, US-03.11).
import { parseMeters, formatMeters, secondSizeName } from './planner-logic.js';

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

// With final: a still image of the finished job, without animation or controls.
export function createRoomPanel(document, { final = false } = {}) {
  const element = document.createElement('figure');
  element.className = 'room-panel';
  element.toggleAttribute('data-final', final);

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
  stage.append(svg);
  element.append(stage, caption, description);

  const paint = createPaintLayer(document, final);
  const controls = final ? null : { styleSwitch: createStyleSwitch(document, element), pauseButton: createPauseButton(document, element) };
  // Only attach or detach on a change of job: re-inserting the layer would restart its animation.
  function showPaint(projectId) {
    if (projectId !== 'muur-schilderen') {
      paint.remove();
      controls?.styleSwitch.remove();
      controls?.pauseButton.remove();
    } else if (paint.parentNode !== stage) {
      stage.append(paint);
      if (controls) {
        stage.append(controls.pauseButton);
        caption.after(controls.styleSwitch);
      }
    }
  }

  // Fit the painted wall (contain) in the stage, minus its margins (the animation needs room for the roller drum and handle).
  let wallRatio = null;
  function fitPaint() {
    const width = stage.clientWidth;
    const height = stage.clientHeight - (final ? 24 : 70);
    if (!wallRatio || width <= 0 || height <= 0) return;
    const fitted = Math.min(width, height * wallRatio);
    paint.style.setProperty('--paint-width', `${fitted}px`);
    paint.style.setProperty('--paint-height', `${fitted / wallRatio}px`);
  }
  const { ResizeObserver } = document.defaultView;
  if (ResizeObserver) new ResizeObserver(fitPaint).observe(stage);

  // Invalid input leaves the last valid drawing of this surface in place.
  function update(widthText, secondText, projectId) {
    showPaint(projectId);
    const second = secondSizeName(projectId);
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
    if (isWall) {
      wallRatio = width / height;
      fitPaint();
    }
    const areaText = `${((width * height) / 10000).toFixed(1).replace('.', ',')} m²`;
    size.textContent = `${formatMeters(width)} × ${formatMeters(height)} m`;
    area.textContent = areaText;
    description.textContent = `Je ${surface} is ${formatMeters(width)} m breed en ${formatMeters(height)} m ${isWall ? 'hoog' : 'lang'}. Dat is ${areaText}.`;
  }

  return { element, update };
}
