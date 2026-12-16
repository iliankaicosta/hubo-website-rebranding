// "Scan mijn kamer (demo)" (US-03.12): a simulated scan that ends with example sizes. Nothing is measured.
import { START_YAW } from './room3d.js';

const STEP_MS = 1700;
const MESSAGE_MS = 4500;
const STEPS = [
  ['Loop rustig rond met je gsm…', -55],
  ['Muren gevonden', 40],
  ['Raam en deur gevonden', 40],
  ['Maten berekend', START_YAW],
];
const LABEL = 'Scan mijn kamer (demo)';

export function createScan(document, { figure, room, onDone }) {
  const win = document.defaultView;
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const button = make('button', { type: 'button', className: 'btn-secondary room-scan', textContent: LABEL });
  const line = make('div', { className: 'room-scanline' });
  line.setAttribute('aria-hidden', 'true');
  const status = make('p', { className: 'room-status', role: 'status' });
  let timer = null;

  function end() {
    win.clearTimeout(timer);
    figure.removeAttribute('data-scanning');
    button.disabled = false;
    room.turnTo(START_YAW);
  }

  function finish() {
    end();
    const sizes = onDone();
    button.textContent = 'Scan opnieuw';
    status.textContent = `Klaar: ${sizes} m. Dit zijn voorbeeldmaten, meet zelf na.`;
    timer = win.setTimeout(() => (status.textContent = ''), MESSAGE_MS);
  }

  function run(index) {
    if (index === STEPS.length) return finish();
    const [message, yaw] = STEPS[index];
    status.textContent = message;
    room.turnTo(yaw);
    timer = win.setTimeout(() => run(index + 1), STEP_MS);
  }

  button.addEventListener('click', () => {
    win.clearTimeout(timer);
    if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return finish();
    figure.setAttribute('data-scanning', '');
    button.disabled = true;
    run(0);
  });

  function cancel() {
    if (!figure.hasAttribute('data-scanning')) return;
    end();
    status.textContent = '';
  }

  return { button, line, status, cancel };
}
