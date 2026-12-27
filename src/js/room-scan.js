// "Scan mijn kamer" (US-03.12). In a browser: a simulated scan that ends with example sizes, nothing is measured.
// In our iPhone app (ios/): the app opens a real scan and answers with the sizes of the room in meters, or null.
import { START_YAW } from './room3d.js';

const STEP_MS = 1700;
const MESSAGE_MS = 4500;
const MEASURED_MS = 12000; // longer: it may also tell about the shape of the floor
const STEPS = [
  ['Loop rustig rond met je gsm…', -55],
  ['Muren gevonden', 40],
  ['Raam en deur gevonden', 40],
  ['Maten berekend', START_YAW],
];
const LABEL = 'Scan mijn kamer';

// Shares what the iPhone really measured for this room (feedback Ilian, 24 Dec). Null in a browser and for a room that
// was not scanned with the app; else a function that answers whether the app still had the scan.
export function shareScan(win, room) {
  const app = win.webkit?.messageHandlers?.huboScan;
  return app && room?.raw ? () => app.postMessage({ share: room.raw }) : null;
}

export function createScan(document, { figure, room, onDone, onBusy = () => {} }) {
  const win = document.defaultView;
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const button = make('button', { type: 'button', className: 'btn-secondary room-scan', textContent: LABEL });
  const line = make('div', { className: 'room-scanline' });
  line.setAttribute('aria-hidden', 'true');
  const status = make('p', { className: 'room-status', role: 'status' });
  let timer = null;
  // onBusy: another button that starts the same scan (the example room) waits along.
  const setBusy = (busy) => {
    button.disabled = busy;
    onBusy(busy);
  };

  function end() {
    win.clearTimeout(timer);
    figure.removeAttribute('data-scanning');
    setBusy(false);
    room.turnTo(START_YAW);
  }

  function show(measured) {
    end();
    const { sizes, note = '' } = onDone(measured);
    button.textContent = 'Scan opnieuw';
    status.textContent = `Klaar: ${sizes} m. ${note}Meet zelf nog even na.`;
  }

  function finish() {
    show(null);
    timer = win.setTimeout(() => (status.textContent = ''), MESSAGE_MS);
  }

  function run(index) {
    if (index === STEPS.length) return finish();
    const [message, yaw] = STEPS[index];
    status.textContent = message;
    room.turnTo(yaw);
    timer = win.setTimeout(() => run(index + 1), STEP_MS);
  }

  async function measure(app) {
    setBusy(true);
    status.textContent = '';
    try {
      const measured = await app.postMessage({});
      if (measured) {
        show(measured);
        timer = win.setTimeout(() => (status.textContent = ''), MEASURED_MS);
      }
    } catch {
      status.textContent = 'Scannen lukt nu niet. Vul je maten zelf in.';
    }
    setBusy(false);
  }

  button.addEventListener('click', () => {
    win.clearTimeout(timer);
    const app = win.webkit?.messageHandlers?.huboScan;
    if (app) return measure(app);
    if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return finish();
    figure.setAttribute('data-scanning', '');
    setBusy(true);
    run(0);
  });

  function cancel() {
    if (!figure.hasAttribute('data-scanning')) return;
    end();
    status.textContent = '';
  }

  return { button, line, status, cancel };
}
