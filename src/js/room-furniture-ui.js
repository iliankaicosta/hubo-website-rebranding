// The furniture panel of the realistic room (plan-3d-kamer.md, step 3): add pieces from a small catalogue,
// see what is in the room with the total, and move the chosen piece with buttons. The buttons also make
// everything possible without dragging (keyboard, screen readers).
import { CATALOG, pieceOf, totalPrice } from './room-furniture.js';

const euro = (amount) => `€ ${amount.toLocaleString('nl-BE')}`;
let panels = 0;

function el(document, tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

export function createFurniturePanel(document, { onAdd, onSelect, onNudge, onNextWall, onRemove }) {
  panels += 1;
  const bodyId = `furniture-panel-${panels}`;
  const element = el(document, 'div', { className: 'room-furniture' });
  const toggle = el(document, 'button', { type: 'button', className: 'furniture-toggle', textContent: 'Meubels' });
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', bodyId);
  const body = el(document, 'div', { id: bodyId, className: 'furniture-body', hidden: true });
  toggle.addEventListener('click', () => {
    body.hidden = !body.hidden;
    toggle.setAttribute('aria-expanded', String(!body.hidden));
  });

  const catalog = el(document, 'ul', { className: 'furniture-catalog' });
  for (const piece of CATALOG) {
    const add = el(document, 'button', { type: 'button', className: 'furniture-add' }, el(document, 'span', { textContent: piece.name }), el(document, 'span', { className: 'furniture-price', textContent: euro(piece.price) }));
    add.setAttribute('aria-label', `Voeg ${piece.name} toe, ${piece.price} euro`);
    add.dataset.key = `add-${piece.id}`;
    add.addEventListener('click', () => onAdd(piece.id));
    catalog.append(el(document, 'li', {}, add));
  }

  const placedTitle = el(document, 'p', { className: 'furniture-title', textContent: 'In je kamer' });
  const placed = el(document, 'div', { className: 'furniture-placed' });
  const total = el(document, 'p', { className: 'furniture-total' });
  const status = el(document, 'p', { className: 'furniture-status' });
  status.setAttribute('role', 'status');
  body.append(el(document, 'p', { className: 'furniture-title', textContent: 'Voeg toe' }), catalog, placedTitle, placed, total, status);
  element.append(toggle, body);

  const action = (label, key, onClick) => {
    const button = el(document, 'button', { type: 'button', className: 'furniture-action', textContent: label });
    button.dataset.key = key;
    button.addEventListener('click', onClick);
    return button;
  };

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
        choose.setAttribute('aria-label', `Kies ${piece.name}`);
        choose.setAttribute('aria-pressed', String(item.uid === selectedUid));
        choose.dataset.key = `item-${item.uid}`;
        choose.addEventListener('click', () => onSelect(item.uid));
        const row = el(document, 'li', {}, choose);
        if (item.uid === selectedUid) {
          row.append(
            el(
              document,
              'div',
              { className: 'furniture-actions' },
              action('Schuif naar links', 'left', () => onNudge(item.uid, -1)),
              action('Schuif naar rechts', 'right', () => onNudge(item.uid, 1)),
              action('Andere muur', 'wall', () => onNextWall(item.uid)),
              action('Verwijder', 'remove', () => onRemove(item.uid))
            )
          );
        }
        list.append(row);
      }
      placed.append(list);
    }
    total.textContent = `Totaal: ${euro(totalPrice(layout))} (voorbeeldprijzen)`;
    status.textContent = message;
    // When the focused button is gone (a removed piece), focus goes back to the "Meubels" button.
    if (focused) (element.querySelector(`[data-key="${focused}"]`) ?? toggle).focus();
  }
  update([], null);

  return { element, update, open: () => !body.hidden };
}
