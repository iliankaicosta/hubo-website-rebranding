// The check before ordering: which essential tools are still missing, with a choice for each, or order anyway.
import { loadCart, saveCart } from './cart-store.js';
import { toolCartId } from './tools-list.js';
import { missingEssentials, ownedTools, setOwned } from './owned-tools.js';
import { toolPhoto } from './product-photo.js';
import { openDialog } from './dialog.js';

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
      ['buy', tool.rent ? 'Koop' : 'Op mijn lijst'],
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
  const all = button('check-all btn-primary', 'Zet alles op mijn lijst', () => {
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
    title, intro,
    el('ul', { className: 'check-list' }, ...missing.map(row)),
    el('div', { className: 'check-buttons' }, all, done, anyway));
  dialog.setAttribute('aria-labelledby', title.id);

  function show() {
    const left = missing.filter((tool) => !choiceOf(tool)).length;
    title.textContent = left ? missingText(left) : 'Je hebt alles wat je nodig hebt';
    intro.textContent = left ? 'Zonder dit lukt de klus niet goed. Zet het op je lijst, of duid aan wat je al hebt of kunt lenen.' : 'Je kunt je keuzes hieronder nog aanpassen.';
    all.hidden = anyway.hidden = left === 0;
    done.hidden = left > 0;
    for (const update of shows) update();
  }
  show();
  // A screen reader starts with what is missing, not with the close button.
  const close = openDialog({ document, dialog, focus: title, onClose });
}
