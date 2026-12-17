// Home (US-02.6): the 3D room next to the question, with paint swatches that colour its wall.
import { createRoomPanel } from './panel.js';
import { PAINT_COLORS } from './paint-colors.js';

const START_COLOR = 'salie';
const ROOM = { width: '4,40', height: '2,60' };

export function initHomePage({ document }) {
  const host = document.querySelector('.hero-room');
  if (!host || host.querySelector('.room-panel')) return;
  const panel = createRoomPanel(document, { final: true, color: START_COLOR });
  panel.update(ROOM.width, ROOM.height, 'muur-schilderen');

  const swatches = Object.assign(document.createElement('div'), { className: 'hero-paints', role: 'group' });
  swatches.setAttribute('aria-label', 'Probeer een kleur');
  const show = (color) => {
    // The host carries the colour too, so its background can follow the wall.
    for (const node of [host, panel.element]) node.setAttribute('data-paint', color);
    for (const b of swatches.children) b.setAttribute('aria-pressed', String(b.dataset.color === color));
  };
  for (const [id, name] of PAINT_COLORS) {
    const b = Object.assign(document.createElement('button'), { type: 'button' });
    b.dataset.color = id;
    b.dataset.paint = id;
    b.setAttribute('aria-label', name);
    b.addEventListener('click', () => show(id));
    swatches.append(b);
  }
  show(START_COLOR);
  host.append(panel.element, swatches);
}

if (typeof document !== 'undefined' && document.querySelector('body.home-app')) initHomePage({ document });
