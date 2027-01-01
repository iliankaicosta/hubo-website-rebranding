// The full-screen app screen of the klusplanner page (US-03.13): stage with the room, price, view and save
// controls, and the rail with the steps. The planner itself stays in planner.js.
import { buildMaterials, parseMeters, getStepQuestions, wallText } from './planner-logic.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const MESSAGE_MS = 4500;

// One line style for every icon, drawn on a 24px grid.
const ICONS = {
  roller: 'M6 3h10a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM18 6h2v6h-8v3M10 15h4v6h-4z',
  ruler: 'M3 17 17 3l4 4L7 21zM7 13l2 2M10 10l2 2M13 7l2 2',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  drop: 'M12 3s6 7 6 11.5a6 6 0 0 1-12 0C6 10 12 3 12 3z',
  square: 'M5 5h14v14H5z',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  save: 'M5 4h11l3 3v13H5zM8 4v6h7V4M8 20v-6h8v6',
};
const STEP_ICONS = ['roller', 'ruler', 'layers', 'drop'];
const VIEWS = [
  ['2d', 'Bovenaanzicht', 'square'],
  ['3d', '3D', 'cube'],
];

function icon(document, name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'app-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

export function createAppScreen(document, { room, state, data, check, allowedStep, go, save }) {
  const win = document.defaultView;
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };

  const amount = el('strong');
  const priceNote = el('small', {}, 'richtprijs');
  const price = el('p', { className: 'planner-price' }, amount, priceNote);

  const view = el('div', { className: 'planner-view', role: 'group' });
  view.setAttribute('aria-label', 'Weergave');
  const showView = (id) => {
    room.element.toggleAttribute('data-top', id === '2d');
    for (const b of view.children) b.setAttribute('aria-pressed', String(b.dataset.view === id));
  };
  for (const [id, label, name] of VIEWS) {
    const b = el('button', { type: 'button' }, icon(document, name));
    b.dataset.view = id;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', () => {
      showView(id);
      // A phone shows only the other view as a button: keep the focus on what is there.
      view.querySelector(win.matchMedia?.('(max-width: 899px)').matches ? '[aria-pressed="false"]' : '[aria-pressed="true"]').focus();
    });
    view.append(b);
  }
  showView('3d');

  const message = el('p', { className: 'planner-saved', role: 'status' });
  let timer = null;
  const saveButton = el('button', { type: 'button', className: 'planner-save' }, icon(document, 'save'), el('span', {}, 'Opslaan'));
  saveButton.addEventListener('click', () => {
    win.clearTimeout(timer);
    message.textContent = save();
    timer = win.setTimeout(() => (message.textContent = ''), MESSAGE_MS);
  });

  const stage = el('div', { className: 'planner-stage' }, room.element, price, view, saveButton, message);

  const rail = el('nav', { className: 'planner-rail' });
  rail.setAttribute('aria-label', 'Stappen');
  const steps = STEP_ICONS.map((name, i) => {
    const label = el('span');
    const b = el('button', { type: 'button' }, icon(document, name), label);
    b.dataset.step = String(i + 1);
    b.addEventListener('click', () => go(i + 1));
    rail.append(b);
    return { b, label };
  });

  function update() {
    const current = state();
    const questions = current.project ? getStepQuestions(current.project) : null;
    const labels = ['Klus', 'Maten', questions?.step3.label ?? 'Vraag 1', questions?.step4.label ?? 'Vraag 2'];
    steps.forEach(({ b, label }, i) => {
      label.textContent = labels[i];
      b.disabled = allowedStep(i + 1) !== i + 1;
      if (i + 1 === current.step) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
    const known = current.project && current.sizesStarted && !check(2);
    price.hidden = !known;
    priceNote.textContent = { '': 'richtprijs', '1 muur': 'richtprijs, 1 muur' }[wallText(current.project, current)] ?? 'muur en vloer';
    amount.textContent = known
      ? `€ ${buildMaterials(current.project, parseMeters(current.width), parseMeters(current.height), data, current.level, current.room, current).total.toFixed(2).replace('.', ',')}`
      : '';
    const scan = room.element.querySelector('.room-scan');
    if (scan) scan.hidden = current.step !== 2 || room.element.hasAttribute('data-photo'); // the example has its own scan button
  }

  return { stage, rail, update };
}
