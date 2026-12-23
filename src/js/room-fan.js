// The option fan of the realistic room (feedback 20 dec): when you pick a piece in the room, round buttons fan
// out above it: choose the wall, the size and the colour, turn it or remove it. A choice opens a row of
// options. Plain buttons, so it works with the keyboard too; Escape closes it.
import { shapeOf } from './room-furniture.js';

const WALL_NAMES = [['back', 'Achtermuur'], ['left', 'Linkermuur'], ['right', 'Rechtermuur'], ['front', 'Voormuur']];
// In a small room (a phone, upright or on its side) a fan would cover the piece and the room: there the options
// are a bar along the bottom edge (feedback 22 dec).
export const barFits = (width, height) => height < 360 || (width < 480 && height < 480);
const RADIUS = 84; // px from the piece to the fan buttons
const SPREAD = 160; // degrees over which the buttons fan out, centred above the piece

function el(document, tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// walls (optional): the walls to choose from as [id, name]; a scanned room has its own.
// onToggle (optional): a row of options opened or closed, so the room can place the fan again.
export function createPieceFan(document, { onWall, onSize, onColor, onTurn, onRemove, onClose, onToggle = () => {}, walls = () => null }) {
  const element = el(document, 'div', { className: 'piece-fan', hidden: true });
  element.setAttribute('role', 'toolbar');
  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    onClose();
  });
  // A press on the fan must not start turning the room or picking another piece.
  element.addEventListener('pointerdown', (event) => event.stopPropagation());

  let current = null; // the item shown
  let open = null; // which row of options is open: 'wall', 'size' or 'color'

  const option = (label, pressed, onClick, extra = {}) => {
    const button = el(document, 'button', { type: 'button', textContent: label, ...extra });
    button.dataset.key = `option-${open}-${extra.key ?? label}`;
    button.setAttribute('aria-pressed', String(pressed));
    button.addEventListener('click', onClick);
    return button;
  };

  function optionsFor(kind, item, piece) {
    if (kind === 'wall') return (walls() ?? WALL_NAMES).map(([wall, label]) => option(label, item.wall === wall, () => onWall(item.uid, wall)));
    if (kind === 'size') return piece.sizes.map((size, i) => option(size.label, (item.w ? null : item.size ?? piece.defaultSize) === i, () => onSize(item.uid, i)));
    return piece.colors.map((colour) => {
      const swatch = option('', item.color === colour.id, () => onColor(item.uid, colour.id), { className: 'fan-swatch', key: colour.id });
      swatch.setAttribute('aria-label', colour.label);
      swatch.title = colour.label;
      swatch.style.setProperty('--swatch', colour.hex);
      return swatch;
    });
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
    if (piece.sizes.length > 1) toggle('size', 'Grootte');
    if (piece.colors?.length) toggle('color', 'Kleur');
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
    const row = open ? [el(document, 'div', { className: `fan-options fan-${open}` }, ...optionsFor(open, item, piece))] : [];
    element.replaceChildren(...mains, ...row);
    // Found without a selector: labels such as 65" contain a quote.
    if (focused) [...element.querySelectorAll('[data-key]')].find((node) => node.dataset.key === focused)?.focus();
  }

  // Shows the fan for this item; the same piece again keeps the open row (after a choice).
  // When it only moved, the buttons stay as they are: rebuilding them at every step of a drag flickered.
  const looks = ({ uid, wall, size, color, w }) => [uid, wall, size, color, w].join('|');
  function show(item) {
    const opening = current?.uid !== item.uid;
    const same = !opening && looks(current) === looks(item);
    if (opening) open = null;
    current = item;
    element.hidden = false;
    if (same) return;
    element.toggleAttribute('data-opening', opening); // only a newly chosen piece fans its options out
    render();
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

  return { element, show, hide, place, dock, setMoving, isOpen: () => !element.hidden, hasRow: () => open !== null, uid: () => current?.uid ?? null };
}
