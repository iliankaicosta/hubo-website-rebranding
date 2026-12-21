// The check before ordering: which essential tools are still missing, with a choice for each, or order anyway.
import { loadCart, saveCart } from './cart-store.js';
import { toolCartId } from './tools-list.js';
import { missingEssentials, ownedTools, setOwned } from './owned-tools.js';
import { toolPhoto } from './product-photo.js';

const euro = (amount) => `€\u00a0${amount.toFixed(2).replace('.', ',')}`;
const pieces = (n) => (n === 1 ? '1 essentieel stuk gereedschap' : `${n} essentiële stukken gereedschap`);
export const missingText = (n) => `Je mist nog ${pieces(n)}`;

// `onDone` runs after the last button; `onAnyway` runs when the visitor leaves tools out; `onClose` after every way out.
export function openOrderCheck({ document, storage, plan, doneText, anywayText, onDone, onAnyway = () => {}, onClose = () => {} }) {
  const missing = missingEssentials(storage, plan);
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const button = (className, text, onClick, label) => {
    const b = el('button', { type: 'button', className }, text);
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', onClick);
    return b;
  };
  const changed = () => document.dispatchEvent(new document.defaultView.CustomEvent('hubo-cart-changed'));

  const choiceOf = (tool) => {
    const { ids } = loadCart(storage);
    if (ids.includes(toolCartId(tool.id, true))) return 'rent';
    if (ids.includes(toolCartId(tool.id))) return 'buy';
    return ownedTools(storage, plan.project).has(tool.id) ? 'own' : null;
  };
  function choose(tool, choice) {
    const cart = loadCart(storage);
    const ids = cart.ids.filter((id) => id !== toolCartId(tool.id) && id !== toolCartId(tool.id, true));
    if (choice === 'buy' || choice === 'rent') ids.push(toolCartId(tool.id, choice === 'rent'));
    saveCart(storage, { ids, total: cart.total });
    setOwned(storage, plan.project, tool.id, choice === 'own');
  }

  const shows = [];
  function row(tool) {
    const options = [
      ...(tool.rent ? [['rent', 'Huur']] : []),
      ['buy', tool.rent ? 'Koop' : 'In mandje'],
      ['own', 'Heb ik al'],
    ].map(([choice, text]) => [choice, button(`tool-action check-${choice}`, text, () => {
      choose(tool, choiceOf(tool) === choice ? null : choice);
      changed();
      show();
    }, `${text}: ${tool.name}`)]);
    shows.push(() => {
      const chosen = choiceOf(tool);
      for (const [choice, b] of options) b.setAttribute('aria-pressed', String(choice === chosen));
    });
    return el('li', { className: 'check-tool' },
      toolPhoto(document, tool.id),
      el('span', { className: 'check-name' }, el('strong', {}, tool.name),
        el('span', {}, tool.rent ? `Huur ${euro(tool.rent.price)} per ${tool.rent.per} · koop ${euro(tool.price)}` : euro(tool.price))),
      el('span', { className: 'check-options' }, ...options.map(([, b]) => b)));
  }

  const title = el('h2', { id: 'order-check-title', tabIndex: -1, autofocus: true });
  const intro = el('p', { className: 'check-intro' });
  const all = button('check-all btn-primary', 'Leg alles in mandje', () => {
    for (const tool of missing) if (!choiceOf(tool)) choose(tool, tool.rent ? 'rent' : 'buy');
    changed();
    show();
    done.focus();
  });
  const done = button('check-order btn-primary', doneText, () => {
    close();
    onDone();
  });
  const anyway = button('check-anyway btn-secondary', anywayText, () => {
    close();
    onAnyway();
  });
  const dialog = el('dialog', { className: 'order-check' },
    button('check-close', '×', () => close(), 'Sluiten'),
    title, intro,
    el('ul', { className: 'check-list' }, ...missing.map(row)),
    el('div', { className: 'check-buttons' }, all, done, anyway));
  dialog.setAttribute('aria-labelledby', title.id);

  function show() {
    const left = missing.filter((tool) => !choiceOf(tool)).length;
    title.textContent = left ? missingText(left) : 'Je hebt alles wat je nodig hebt';
    intro.textContent = left ? 'Zonder dit lukt de klus niet goed. Leg het in je mandje, of duid aan wat je al hebt of kunt lenen.' : 'Je kunt je keuzes hieronder nog aanpassen.';
    all.hidden = anyway.hidden = left === 0;
    done.hidden = left > 0;
    for (const update of shows) update();
  }
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    if (dialog.open) dialog.close?.();
    dialog.remove();
    onClose();
  }
  dialog.addEventListener('close', close); // Escape
  // The second tap of a double tap never counts, here or on the button that opened this: it could order by accident.
  // Touch screens do not always number their taps, so a real tap right after opening is ignored too.
  const openedAt = Date.now();
  dialog.addEventListener('click', (event) => {
    if (event.detail > 1 || (event.isTrusted && Date.now() - openedAt < 400)) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
  }, true);
  // A click beside it closes it; the empty edge inside has the same target, so the position decides.
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) close();
  });
  show();
  document.body.append(dialog);
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute('open', '');
  title.focus(); // a screen reader starts with what is missing, not with the close button
}
