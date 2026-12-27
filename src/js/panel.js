// Live drawing of the wall or floor next to the size fields (US-03.3, US-03.11).
import { parseMeters, formatMeters, secondSizeName, areaLabel, surfaceArea, floorArea } from './planner-logic.js';
import { finishOf } from './room-scene.js';
import { PAINT_COLORS, PAINT_PALETTE, DEFAULT_PAINT_COLOR, paintHex } from './paint-colors.js';
import { createRoom3d } from './room3d.js';
import { createScan } from './room-scan.js';
import { roomFromScan } from './room-scanned.js';
import { scannedSizes } from './room-shape.js';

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

// Static wall shelf: one wooden plank on two dark brackets.
function createShelf(document) {
  const div = (className) => Object.assign(document.createElement('div'), { className });
  const shelf = div('room-shelf');
  shelf.append(div('shelf-bracket'), div('shelf-bracket'), div('shelf-plank'));
  shelf.setAttribute('aria-hidden', 'true');
  return shelf;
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

const isQuick = (id) => PAINT_COLORS.some(([quick]) => quick === id);

// Modal list with all colours. It exists in the page only while it is open.
function openPaintDialog(document, { current, onChoose, onClose }) {
  const el = (tag, className, text) => Object.assign(document.createElement(tag), { className, ...(text && { textContent: text }) });
  const backdrop = el('div', 'paint-backdrop');
  const dialog = el('div', 'paint-dialog');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-labelledby', 'paint-dialog-title');
  const heading = Object.assign(el('h2', 'paint-title', 'Kies je kleur'), { id: 'paint-dialog-title' });
  const closeButton = Object.assign(el('button', 'paint-close', 'Sluiten'), { type: 'button' });
  const list = el('ul', 'paint-list');
  let selected = null;
  for (const { id, name, code, hex } of PAINT_PALETTE) {
    const b = Object.assign(el('button', ''), { type: 'button' });
    const chip = el('span', 'paint-chip');
    chip.style.backgroundColor = hex;
    chip.setAttribute('aria-hidden', 'true');
    b.append(chip, el('span', 'paint-name', name), el('span', 'paint-code', code));
    b.setAttribute('aria-pressed', String(id === current));
    if (id === current) selected = b;
    b.addEventListener('click', () => onChoose(id));
    const li = document.createElement('li');
    li.append(b);
    list.append(li);
  }
  dialog.append(el('div', 'paint-head'), list);
  dialog.firstChild.append(heading, closeButton);
  document.body.append(backdrop, dialog);
  document.body.classList.add('has-dialog');

  const close = () => {
    backdrop.remove();
    dialog.remove();
    document.body.classList.remove('has-dialog');
    onClose();
  };
  closeButton.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') close();
    if (event.key !== 'Tab') return;
    const items = [...dialog.querySelectorAll('button')];
    const edge = event.shiftKey ? items[0] : items.at(-1);
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? items.at(-1) : items[0]).focus();
    }
  });
  const first = selected ?? closeButton;
  first.focus();
  first.scrollIntoView?.({ block: 'center' });
  return close;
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
    b.addEventListener('click', () => select(id));
    group.append(b);
  }
  const more = Object.assign(document.createElement('button'), { type: 'button', className: 'paint-more', textContent: 'Alle kleuren' });
  more.setAttribute('aria-haspopup', 'dialog');
  more.setAttribute('aria-expanded', 'false');
  let closeDialog = null;
  more.addEventListener('click', () => {
    more.setAttribute('aria-expanded', 'true');
    closeDialog = openPaintDialog(document, {
      current,
      onChoose: (id) => {
        select(id);
        closeDialog();
      },
      onClose: () => {
        closeDialog = null;
        more.setAttribute('aria-expanded', 'false');
        more.focus();
      },
    });
  });
  group.append(more);
  group.sync = (id) => {
    current = id;
    for (const b of group.querySelectorAll('button[data-paint]')) b.setAttribute('aria-pressed', String(b.getAttribute('data-paint') === id));
  };
  group.dismiss = () => closeDialog?.();
  return group;
}

// The example room that the demo scan "finds", in meters.
const SCANNED = { width: '4,20', hoogte: '2,60', lengte: '3,50' };
const squareMeters = (m2) => `${m2.toFixed(1).replace('.', ',')} m²`;
// What a real scan (iPhone app) found besides the sizes.
function scanNote(room, pieces, second) {
  const rectangle = Math.abs(floorArea(room, room.width * 100, room.length * 100) - room.width * room.length) < 0.05;
  const floor = second === 'lengte' && !rectangle ? `Je vloer meet ${squareMeters(floorArea(room, room.width * 100, room.length * 100))}. ` : '';
  const found = pieces.length ? `${pieces.length} ${pieces.length === 1 ? 'meubel' : 'meubels'} gevonden. ` : '';
  return floor + found;
}

// With final: a still image of the finished job, without animation or controls.
export function createRoomPanel(document, { final = false, color = DEFAULT_PAINT_COLOR, onColor = () => {}, onScanned = () => {}, onScanning = () => {}, descriptionId = 'room-description', toolLayer = false } = {}) {
  const element = document.createElement('figure');
  element.className = 'room-panel';
  element.toggleAttribute('data-final', final);
  // A quick choice takes its colour from the tokens in styles.css; any other colour is set inline.
  // An optional extra view (the WebGL room) gets the full state after every change.
  const view = { target: null, state: { yaw: 0, size: null, projectId: '', paintHex: null, pattern: 'recht', finish: '', room: null, furnitureSeq: 0, photo: null, painted: false, top: false, topSeq: 0 } };
  const render = (change) => {
    Object.assign(view.state, change);
    view.target?.render({ ...view.state });
  };
  const applyColor = (id) => {
    render({ paintHex: paintHex(id) });
    element.setAttribute('data-paint', id);
    if (isQuick(id)) element.style.removeProperty('--color-product-paint');
    else element.style.setProperty('--color-product-paint', paintHex(id));
  };
  applyColor(color);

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
  // The planner has the buttons in a layer over the room, so on a phone they can scroll away while the room stays.
  const tools = toolLayer ? part('div', 'room-tools') : stage;
  const room = createRoom3d(document, stage, tools);
  room.onChange(({ yaw, size: measured }) => render({ yaw, size: measured }));
  stage.append(svg, room.world);
  element.append(stage, ...(toolLayer ? [tools] : []), caption, description);

  let second = null;
  let sizesText = ''; // the description of the room of the size fields
  let scan = null;
  if (!final) {
    room.makeTurnable();
    scan = createScan(document, {
      figure: element,
      room,
      onBusy: onScanning,
      onDone(measured) {
        const { room: scanned, pieces, doubt = false, guessed = [] } = measured ? roomFromScan(measured, `s${Date.now()}`) : { room: null, pieces: [] };
        const [width, other] = measured ? scannedSizes(scanned ?? measured, second).map(formatMeters) : [SCANNED.width, SCANNED[second]];
        onScanned(width, other, scanned, pieces, { doubt, guessed });
        return { sizes: `${width} × ${other}`, note: scanned ? scanNote(scanned, pieces, second) : '' };
      },
    });
    stage.append(scan.line);
    tools.append(scan.status);
    element.append(scan.button);
  }

  // The animation of each job and the face of the room it is drawn on.
  const animations = {
    'muur-schilderen': { layer: createPaintLayer(document, final), face: room.backWall },
    'laminaat-leggen': { layer: createRowLayer(document, 'plank', 10, 3), face: room.floor },
    'badkamer-betegelen': { layer: createRowLayer(document, 'tile', 7, 8), face: room.backWall },
    'rek-ophangen': { layer: createShelf(document), face: room.backWall, still: true },
  };
  // Laying pattern of the floor: "recht" (default) or "visgraat".
  const setPattern = (pattern) => {
    const layer = animations['laminaat-leggen'].layer;
    const wanted = pattern === 'visgraat' ? 'visgraat' : 'recht';
    render({ pattern: wanted });
    if (layer.getAttribute('data-pattern') === wanted && Boolean(layer.querySelector('.plank-herring')) === (wanted === 'visgraat')) return;
    layer.setAttribute('data-pattern', pattern === 'visgraat' ? 'visgraat' : 'recht');
    layer.querySelector('.plank-herring')?.remove();
    if (pattern === 'visgraat') layer.append(createHerringbone(document));
  };
  setPattern('recht');
  // The answer of step 4 (matt or satin paint, the colour of the joints), visible on the walls.
  const setFinish = (finish = '') => {
    render({ finish });
    const name = finishOf(finish);
    if (name) element.setAttribute('data-finish', name);
    else element.removeAttribute('data-finish');
  };
  const selectColor = (id) => {
    render({ painted: true });
    applyColor(id);
    controls?.colors.sync(id);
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
    if (projectId !== 'muur-schilderen' && controls) {
      controls.colors.dismiss();
      controls.colors.remove();
    }
    if (!active || active.still) controls?.pauseButton.remove();
    if (active && active.layer.parentNode !== active.face) {
      active.face.append(active.layer);
      if (controls && !active.still) {
        tools.append(controls.pauseButton);
        if (projectId === 'muur-schilderen') caption.after(controls.colors);
      }
    }
  }

  // Invalid input leaves the last valid drawing of this surface in place.
  function update(widthText, secondText, projectId) {
    showAnimation(projectId);
    render({ projectId });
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
      sizesText = `Vul geldige maten in om je ${surface} te zien.`;
      syncExample();
      return;
    }
    svg.setAttribute('data-surface', surface);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    rect.setAttribute('width', String(width));
    rect.setAttribute('height', String(height));
    svg.append(rect);
    room.show(width, height, !isWall);
    const squares = surfaceArea(projectId, width, height, view.state.room);
    const areaText = squareMeters(squares);
    size.textContent = `${formatMeters(width)} × ${formatMeters(height)} m`;
    area.textContent = areaLabel(projectId, squares);
    sizesText = `Je ${surface} is ${formatMeters(width)} m breed en ${formatMeters(height)} m ${isWall ? 'hoog' : 'lang'}. Dat is ${areaText}.${projectId === 'rek-ophangen' ? ' Op de muur hangt een houten rek op twee consoles.' : ''}`;
    syncExample();
  }

  // The shape from a scan (saved with the plan), or null for a normal room. fresh: new furniture was saved too.
  function setRoom(room = null, { fresh = false } = {}) {
    if (!fresh && (room ?? null) === view.state.room) return;
    render({ room: room ?? null, furnitureSeq: view.state.furnitureSeq + (fresh ? 1 : 0) });
  }

  // The room of a photo as an example (photo-rooms.js), or null for your own room. painted: the wall takes the chosen
  // colour; else it keeps the colour of the photo and no colour is marked as chosen.
  function setPhoto(photo = null, { painted = view.state.painted } = {}) {
    if (photo === view.state.photo && painted === view.state.painted) return;
    element.toggleAttribute('data-photo', Boolean(photo));
    render({ photo, painted });
    syncExample();
  }
  // Only when the 3D room really shows the photo: the CSS room has the chosen colour and the sizes of the fields.
  function syncExample() {
    const { photo, painted } = view.state;
    const shows = Boolean(photo && view.target);
    controls?.colors.sync(shows && !painted ? '' : element.getAttribute('data-paint'));
    description.textContent = shows && !final ? 'Je ziet een voorbeeldkamer. Scan je eigen kamer of vul je maten in om jouw ruimte te zien.' : sizesText;
  }

  // The CSS room stays as the fallback; with a view attached the stylesheet hides it.
  function attachView(target) {
    view.target = target;
    stage.setAttribute('data-view', 'webgl');
    render({});
    syncExample();
  }

  // Look at the room from above (the realistic room tilts all the way; the CSS room uses [data-top]).
  const setTop = (top) => render({ top: Boolean(top), topSeq: view.state.topSeq + 1 });

  return { element, update, setRoom, setPhoto, setPattern, setFinish, setTop, turnTo: room.turnTo, cancelScan: () => scan?.cancel(), attachView, stage, tools };
}

// Real herringbone: planks of 1 x PLANK_LENGTH cells, alternately horizontal and vertical in a staircase,
// on a grid that CSS rotates by 45 degrees. Cells are placed with custom properties (--x, --y).
const HERRING_CELLS = 60;
const PLANK_LENGTH = 4;
function createHerringbone(doc) {
  const wrap = doc.createElement('div');
  wrap.className = 'plank-herring';
  wrap.setAttribute('aria-hidden', 'true');
  const add = (x, y, horizontal, tone) => {
    if (x < 0 || y < 0 || x + (horizontal ? PLANK_LENGTH : 1) > HERRING_CELLS || y + (horizontal ? 1 : PLANK_LENGTH) > HERRING_CELLS) return;
    const plank = doc.createElement('i');
    plank.className = horizontal ? 'plank-h' : 'plank-v';
    plank.dataset.tone = String(tone);
    plank.style.setProperty('--x', String(x));
    plank.style.setProperty('--y', String(y));
    wrap.append(plank);
  };
  const period = 2 * PLANK_LENGTH;
  for (let k = -HERRING_CELLS; k < HERRING_CELLS; k += 1) {
    for (let shift = -HERRING_CELLS; shift < HERRING_CELLS; shift += period) {
      const tone = Math.abs(k * 7 + shift) % 3;
      add(k + shift, k, true, tone);
      add(k + shift + PLANK_LENGTH, k - PLANK_LENGTH + 1, false, (tone + 1) % 3);
    }
  }
  return wrap;
}
