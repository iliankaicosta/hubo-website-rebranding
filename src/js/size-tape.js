// A tape measure to set a size with (feedback 22 dec): you pull it past a red line, like the wheel of the iPhone
// timer. It is a normal scroll box with a stop on every mark, so a phone gives it its own smooth roll.
// Keyboard and screen readers use the slider next to it, so the tape itself is hidden for them.
import { releaseVelocity, projectedDistance } from './momentum.js';

export const STEP_PX = 14; // width of one mark; the stylesheet uses the same number
const METER_PX = 20 * STEP_PX;

// How far the tape rolls on after you let go of it with the mouse: vx is the speed of the mouse in px per second.
export const rollOut = (vx) => Math.min(METER_PX, Math.max(-METER_PX, 0 - projectedDistance(vx)));

export function createTape(document, { min, max, step, onPick }) {
  const win = document.defaultView;
  const last = (max - min) / step;
  const el = (tag, className, ...children) => {
    const node = Object.assign(document.createElement(tag), { className });
    node.append(...children);
    return node;
  };
  const marks = Array.from({ length: last + 1 }, (_, i) => {
    const cm = min + i * step;
    const mark = el('i', 'tape-mark');
    if (cm % 10 === 0) {
      const meter = cm % 100 === 0;
      mark.dataset.mark = meter ? 'meter' : 'ten';
      mark.append(Object.assign(document.createElement('b'), { textContent: meter ? `${cm / 100} m` : String(cm % 100) }));
    }
    return mark;
  });
  const strip = el('div', 'tape-scroll', ...marks);
  strip.tabIndex = -1;
  const element = el('div', 'size-tape', strip);
  element.setAttribute('aria-hidden', 'true');

  let shown = 0; // the mark under the red line
  const markAt = (left) => Math.min(last, Math.max(0, Math.round(left / STEP_PX)));
  const place = () => {
    if (strip.clientWidth > 0) strip.scrollLeft = shown * STEP_PX;
  };
  function show(cm) {
    shown = markAt(((cm - min) / step) * STEP_PX);
    // Already there: leave it alone, or a roll that is still going would stop.
    if (markAt(strip.scrollLeft) !== shown) place();
  }
  strip.addEventListener('scroll', () => {
    if (strip.clientWidth === 0) return; // not on the page (yet)
    const mark = markAt(strip.scrollLeft);
    if (mark === shown) return;
    shown = mark;
    onPick(min + mark * step);
  }, { passive: true });
  // The first time on the page, and after the screen turned.
  if (win.ResizeObserver) new win.ResizeObserver(place).observe(strip);

  // A finger scrolls the tape by itself; a mouse has to drag it.
  strip.addEventListener('pointerdown', (down) => {
    if (down.pointerType !== 'mouse' || down.button !== 0) return;
    const start = strip.scrollLeft;
    let samples = [{ t: down.timeStamp, x: down.clientX, y: 0 }];
    strip.setPointerCapture(down.pointerId);
    strip.toggleAttribute('data-dragging', true);
    const stop = new win.AbortController();
    strip.addEventListener('pointermove', (move) => {
      samples = [...samples.slice(-9), { t: move.timeStamp, x: move.clientX, y: 0 }];
      strip.scrollLeft = start - (move.clientX - down.clientX);
    }, { signal: stop.signal });
    const end = (up) => {
      stop.abort();
      strip.removeAttribute('data-dragging');
      const { vx } = releaseVelocity(samples, up.timeStamp);
      const left = markAt(strip.scrollLeft + rollOut(vx)) * STEP_PX;
      const calm = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      strip.scrollTo?.({ left, behavior: calm ? 'auto' : 'smooth' });
    };
    strip.addEventListener('pointerup', end, { signal: stop.signal });
    strip.addEventListener('pointercancel', end, { signal: stop.signal });
  });

  return { element, show, place };
}
