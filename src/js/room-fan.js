// The option fan of the realistic room (feedback 20 dec): when you pick a piece in the room, round buttons fan
// out above it: choose the wall, the size, the colour and the height, turn it or remove it. A choice opens a row of
// options. Plain buttons, so it works with the keyboard too; Escape closes it.
import { HEX, colourOf, shapeOf } from './room-furniture.js';
import { createTape } from './size-tape.js';

const WALL_NAMES = [['back', 'Achtermuur'], ['left', 'Linkermuur'], ['right', 'Rechtermuur'], ['front', 'Voormuur']];
// In a small room (a phone, upright or on its side) a fan would cover the piece and the room: there the options
// are a bar along the bottom edge (feedback 22 dec).
export const barFits = (width, height) => height < 360 || (width < 480 && height < 480);
const RADIUS = 102; // px from the piece to the fan buttons
const SPREAD = 180; // degrees over which the buttons fan out, centred above the piece: wide enough for six next to each other

function el(document, tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// walls (optional): the walls to choose from as [id, name]; a scanned room has its own.
// onMeasure(uid, { w, d or h }): your own size in meters; answers false when it does not fit.
// onToggle (optional): a row of options opened or closed, so the room can place the fan again.
export function createPieceFan(document, { onWall, onSize, onColor, onTurn, onRaise, onMeasure, onRemove, onClose, onToggle = () => {}, walls = () => null }) {
  const element = el(document, 'div', { className: 'piece-fan', hidden: true });
  element.setAttribute('role', 'toolbar');
  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    event.preventDefault(); // in a window (Inspiratie) Escape closes the options first
    onClose();
  });
  // A press on the fan must not start turning the room or picking another piece.
  element.addEventListener('pointerdown', (event) => event.stopPropagation());

  let current = null; // the item shown
  let open = null; // which row of options is open: 'wall', 'size', 'color' or 'lift'
  let shown = []; // brings the open row up to date, without building it again: you may be pulling a wheel in it

  // pressed() reads the item as it is now.
  const option = (label, pressed, onClick, extra = {}) => {
    const button = el(document, 'button', { type: 'button', textContent: label, ...extra });
    button.dataset.key = `option-${open}-${extra.key ?? label}`;
    if (pressed) shown.push(() => button.setAttribute('aria-pressed', String(pressed())));
    button.addEventListener('click', onClick);
    return button;
  };

  // One size of your own: its name, a small wheel to pull and the number in centimeters.
  function sizeField(uid, name, key, max, note) {
    const cm = () => Math.round(shapeOf(current)[key] * 100);
    const id = `fan-size-${key}`;
    const input = el(document, 'input', { id, type: 'text', inputMode: 'numeric', autocomplete: 'off' });
    input.dataset.key = id;
    const set = (to) => {
      const fits = onMeasure(uid, { [key]: to / 100 }) !== false;
      note.textContent = fits ? '' : 'Die maat past hier niet.';
      return fits;
    };
    const tape = createTape(document, { min: 1, max, small: true, onPick: set });
    const sync = () => {
      input.value = String(cm());
      if (tape.value() !== cm()) tape.show(cm());
    };
    shown.push(sync);
    input.addEventListener('change', () => {
      const typed = Math.round(Number(input.value.trim().replace(',', '.')));
      if (!(typed > 0)) note.textContent = 'Vul een getal in, bijvoorbeeld 85.';
      else if (typed !== cm()) set(typed);
      sync();
    });
    input.addEventListener('keydown', (event) => {
      const by = { ArrowUp: 1, ArrowDown: -1 }[event.key];
      event.stopPropagation(); // the room turns and zooms with the same keys
      if (event.key === 'Escape') onClose();
      if (!by) return;
      event.preventDefault();
      if (cm() + by > 0) set(cm() + by);
      sync();
    });
    return el(document, 'div', { className: 'fan-size-row' },
      el(document, 'label', { htmlFor: id }, name, el(document, 'span', { className: 'visually-hidden', textContent: ' in centimeter' })),
      tape.element,
      el(document, 'div', { className: 'editor-size' }, input, el(document, 'span', { className: 'editor-unit', textContent: 'cm' })));
  }

  function optionsFor(kind, { uid }, piece) {
    if (kind === 'wall') return (walls() ?? WALL_NAMES).map(([wall, label]) => option(label, () => current.wall === wall, () => onWall(uid, wall)));
    if (kind === 'lift') return [option('Hoger', null, () => onRaise(uid, 1)), option('Lager', null, () => onRaise(uid, -1))];
    if (kind === 'size') {
      const note = el(document, 'p', { className: 'fan-note' });
      note.setAttribute('role', 'status');
      const presets = piece.sizes.length > 1 ? piece.sizes.map((size, i) => option(size.label, () => !current.w && (current.size ?? piece.defaultSize) === i, () => {
        note.textContent = '';
        onSize(uid, i);
      })) : [];
      return [
        ...(presets.length ? [el(document, 'div', { className: 'fan-presets' }, ...presets)] : []),
        sizeField(uid, 'Breedte', 'w', 400, note),
        sizeField(uid, 'Diepte', 'd', 300, note),
        ...(piece.flat ? [] : [sizeField(uid, 'Hoogte', 'h', 300, note)]),
        note,
      ];
    }
    const swatch = (id, label, hex) => {
      const button = option('', () => current.color === id, () => onColor(uid, id), { className: 'fan-swatch', key: id });
      button.setAttribute('aria-label', label);
      button.title = label;
      button.style.setProperty('--swatch', hex);
      return button;
    };
    // Any colour, with the colour chooser of the device itself.
    const own = el(document, 'input', { type: 'color', title: 'Eigen kleur' });
    own.setAttribute('aria-label', 'Eigen kleur');
    own.dataset.key = 'option-color-own';
    own.addEventListener('input', () => onColor(uid, own.value));
    const ring = el(document, 'span', { className: 'fan-own' }, own);
    shown.push(() => {
      if (own.value !== colourOf(current)) own.value = colourOf(current);
      ring.toggleAttribute('data-chosen', HEX.test(current.color) && current.color !== current.seen);
    });
    return [...(current.seen ? [swatch(current.seen, 'Zoals in je kamer', current.seen)] : []), ...piece.colors.map(({ id, label, hex }) => swatch(id, label, hex)), ring];
  }

  function render() {
    // The button with the focus is rebuilt below: remember it, so the focus can come back to its new copy.
    const focused = element.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const item = current;
    const piece = shapeOf(item);
    element.setAttribute('aria-label', `Opties voor ${piece.name.toLowerCase()}`);
    const mains = [];
    const toggle = (kind, label) => {
      const button = el(document, 'button', { type: 'button', className: 'fan-main', textContent: label });
      button.setAttribute('aria-expanded', String(open === kind));
      button.addEventListener('click', () => {
        open = open === kind ? null : kind;
        element.removeAttribute('data-opening');
        render();
        onToggle();
        element.querySelector(`.fan-main[data-kind="${kind}"]`)?.focus();
      });
      button.dataset.kind = kind;
      button.dataset.key = `main-${kind}`;
      mains.push(button);
    };
    const act = (label, onClick) => {
      const button = el(document, 'button', { type: 'button', className: 'fan-main', textContent: label });
      button.dataset.key = `main-${label}`;
      button.addEventListener('click', onClick);
      mains.push(button);
    };
    if (piece.mount !== 'floor') toggle('wall', 'Muur');
    toggle('size', 'Grootte');
    if (piece.colors?.length) toggle('color', 'Kleur');
    if (!piece.flat) toggle('lift', 'Tillen');
    if (piece.mount === 'floor') act('Draai', () => onTurn(item.uid));
    act('Weg', () => onRemove(item.uid));
    mains.at(-1).setAttribute('aria-label', 'Weg: haal dit meubel uit je kamer'); // "Verwijder" does not fit the round button
    act('Sluit', () => onClose());
    mains.at(-1).classList.add('fan-close');
    // Fan the round buttons out over an arc above the piece.
    mains.forEach((button, i) => {
      const angle = ((-90 - SPREAD / 2 + (SPREAD * i) / Math.max(1, mains.length - 1)) * Math.PI) / 180;
      button.style.setProperty('--fan-x', `${Math.round(Math.cos(angle) * RADIUS)}px`);
      button.style.setProperty('--fan-y', `${Math.round(Math.sin(angle) * RADIUS)}px`);
    });
    shown = [];
    const row = open ? [el(document, 'div', { className: `fan-options fan-${open}` }, ...optionsFor(open, item, piece))] : [];
    element.replaceChildren(...mains, ...row);
    for (const sync of shown) sync();
    // Found without a selector: labels such as 65" contain a quote.
    if (focused) [...element.querySelectorAll('[data-key]')].find((node) => node.dataset.key === focused)?.focus();
  }

  // Shows the fan for this item; the same piece again keeps the open row (after a choice) and only updates it: building
  // it again at every step of a drag flickered, and would take away the wheel under your finger.
  function show(item) {
    const opening = current?.uid !== item.uid;
    const before = current;
    if (opening) open = null;
    current = item;
    element.hidden = false;
    if (opening) {
      element.setAttribute('data-opening', ''); // only a newly chosen piece fans its options out
      render();
      return;
    }
    if (['wall', 'size', 'color', 'w', 'd', 'h'].some((key) => before[key] !== item[key])) element.removeAttribute('data-opening');
    for (const sync of shown) sync();
  }
  function hide() {
    current = null;
    open = null;
    element.hidden = true;
  }
  // x, y: the point above the piece; width: the stage width, so the row of options stays inside it.
  function place(x, y, width = Infinity) {
    element.style.left = `${Math.round(x)}px`;
    element.style.top = `${Math.round(y)}px`;
    const row = element.querySelector('.fan-options');
    if (!row) return;
    const half = row.offsetWidth / 2;
    // Shift the row only as far as needed to keep 8 px from both edges.
    const fromLeft = half + 8 - x; // positive: the row would stick out on the left
    const fromRight = width - 8 - x - half; // negative: the row would stick out on the right
    const shift = Math.max(fromLeft, Math.min(0, fromRight));
    row.style.setProperty('--row-shift', `${Math.round(shift)}px`);
  }

  // As a bar at the bottom of the room (the stylesheet places it) or as a fan above the piece.
  function dock(docked) {
    if (element.hasAttribute('data-docked') === docked) return;
    element.toggleAttribute('data-docked', docked);
    if (docked) element.style.left = element.style.top = '';
  }
  // While you drag the piece the options are out of the way.
  const setMoving = (moving) => element.toggleAttribute('data-moving', moving);

  return { element, show, hide, place, dock, setMoving, isOpen: () => !element.hidden, hasRow: () => open !== null, rowHeight: () => element.querySelector('.fan-options')?.offsetHeight ?? 0, uid: () => current?.uid ?? null };
}
