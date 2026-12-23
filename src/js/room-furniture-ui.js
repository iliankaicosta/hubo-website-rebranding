// The furniture part of the realistic room (plan-3d-kamer.md, step 3). It sits in the right-hand planner
// panel, so it never covers the room (feedback 20 dec). Add standard pieces by group, see what is in the room,
// and move the chosen piece with buttons that fit how it is placed. The buttons also make everything possible
// without dragging (keyboard, screen readers). No prices: HUBO does not sell furniture.
import { CATALOG, pieceOf, shapeOf } from './room-furniture.js';

const GROUPS = ['Kasten', 'Wonen', 'Slapen', 'Keuken', 'Badkamer', 'Decoratie'];
const SVG_NS = 'http://www.w3.org/2000/svg';
// A sofa, drawn as a line icon on a 24 px grid.
const SOFA = 'M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v4H3zM5 17v2M19 17v2';

// The way in from the room itself (feedback 20 dec): a clear button that opens the furniture part.
export function createFurnishButton(document, onClick) {
  const button = el(document, 'button', { type: 'button', className: 'room-furnish' });
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', SOFA);
  svg.append(path);
  button.append(svg, el(document, 'span', { textContent: 'Richt je kamer in' }));
  button.addEventListener('click', onClick);
  return button;
}
let panels = 0;

function el(document, tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

export function createFurniturePanel(document, { onAdd, onSelect, onNudge, onRaise, onShift, onTurn, onNextWall, onRemove }) {
  panels += 1;
  const bodyId = `furniture-panel-${panels}`;
  // The toggle names this part; a second label on the section would be read out twice.
  const element = el(document, 'section', { className: 'room-furniture' });
  const toggle = el(document, 'button', { type: 'button', className: 'furniture-toggle' }, el(document, 'span', { textContent: 'Meubels in je kamer' }), el(document, 'span', { className: 'furniture-hint', textContent: 'Zie hoe je ruimte er echt uitziet' }));
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', bodyId);
  const body = el(document, 'div', { id: bodyId, className: 'furniture-body', hidden: true });
  toggle.addEventListener('click', () => {
    body.hidden = !body.hidden;
    toggle.setAttribute('aria-expanded', String(!body.hidden));
  });

  const catalog = el(document, 'div', { className: 'furniture-catalog' });
  for (const group of GROUPS) {
    const list = el(document, 'ul');
    for (const piece of CATALOG.filter((p) => p.group === group)) {
      const add = el(document, 'button', { type: 'button', className: 'furniture-add', textContent: piece.name });
      add.setAttribute('aria-label', `Voeg ${piece.name.toLowerCase()} toe`);
      add.dataset.key = `add-${piece.id}`;
      add.addEventListener('click', () => onAdd(piece.id));
      list.append(el(document, 'li', {}, add));
    }
    catalog.append(el(document, 'h3', { className: 'furniture-group-title', textContent: group }), list);
  }

  const placed = el(document, 'div', { className: 'furniture-placed' });
  const status = el(document, 'p', { className: 'furniture-status' });
  status.setAttribute('role', 'status');
  body.append(
    el(document, 'p', { className: 'furniture-intro', textContent: 'Zet meubels in je kamer om je klus beter voor te stellen. Tik een meubel aan en sleep het, of gebruik de knoppen.' }),
    catalog,
    el(document, 'h3', { className: 'furniture-title', textContent: 'In je kamer' }),
    placed,
    status
  );
  element.append(toggle, body);

  const action = (label, key, onClick) => {
    const button = el(document, 'button', { type: 'button', className: 'furniture-action', textContent: label });
    button.dataset.key = key;
    button.addEventListener('click', onClick);
    return button;
  };
  // The buttons for the chosen piece, by how it is placed.
  function actionsFor(item) {
    const { mount } = shapeOf(item); // a scanned piece stands free, whatever it is
    const uid = item.uid;
    const list = [action('Schuif naar links', 'left', () => onNudge(uid, -1)), action('Schuif naar rechts', 'right', () => onNudge(uid, 1))];
    if (mount === 'freewall') list.push(action('Hoger', 'up', () => onRaise(uid, 1)), action('Lager', 'down', () => onRaise(uid, -1)));
    if (mount === 'floor') list.push(action('Naar achter', 'back', () => onShift(uid, -1)), action('Naar voor', 'front', () => onShift(uid, 1)), action('Draai', 'turn', () => onTurn(uid)));
    else list.push(action('Andere muur', 'wall', () => onNextWall(uid)));
    list.push(action('Verwijder', 'remove', () => onRemove(uid)));
    return list;
  }

  // Rebuilds the list; the button that had focus gets it back, so keyboard users keep their place.
  function update(layout, selectedUid, message = '') {
    const focused = document.activeElement?.dataset?.key;
    placed.replaceChildren();
    if (!layout.length) {
      placed.append(el(document, 'p', { className: 'furniture-empty', textContent: 'Nog geen meubels. Kies hierboven wat je wilt plaatsen.' }));
    } else {
      const list = el(document, 'ul');
      for (const item of layout) {
        const piece = pieceOf(item.id);
        const choose = el(document, 'button', { type: 'button', className: 'furniture-item', textContent: piece.name });
        choose.setAttribute('aria-label', `Kies ${piece.name.toLowerCase()}`);
        choose.setAttribute('aria-pressed', String(item.uid === selectedUid));
        choose.dataset.key = `item-${item.uid}`;
        choose.addEventListener('click', () => onSelect(item.uid));
        const row = el(document, 'li', {}, choose);
        if (item.uid === selectedUid) row.append(el(document, 'div', { className: 'furniture-actions' }, ...actionsFor(item)));
        list.append(row);
      }
      placed.append(list);
    }
    status.textContent = message;
    // When the focused button is gone (a removed piece), focus goes back to the toggle button.
    if (focused) (element.querySelector(`[data-key="${focused}"]`) ?? toggle).focus();
  }
  update([], null);

  // Opens the furniture part (from the button in the room) and puts the focus on the first piece to add.
  function expand() {
    body.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    catalog.querySelector('button')?.focus({ preventScroll: true });
  }

  return { element, update, expand, open: () => !body.hidden };
}
