// The cart tray on a phone opens like a sheet: it follows the finger, and a short quick swipe is enough.
// Only the list changes height; the tray keeps its place in the page and grows upwards over it.
import { projectedDistance, releaseVelocity } from './momentum.js';

const SETTLE_MS = 340; // a little longer than the CSS transition
const SLOP = 6; // px before we know which way the finger goes

export function attachTraySheet({ tray, sheet, grip, list, open, onChange }) {
  const doc = tray.ownerDocument;
  const win = doc.defaultView;
  let timer = 0;
  let swallowClick = false; // the click a mouse sends after a swipe is not a press
  const calm = () => win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Keep the room the closed tray takes, so the page under it does not move.
  function raise() {
    if (!sheet.classList.contains('is-open')) tray.style.setProperty('--tray-height', `${tray.offsetHeight}px`);
    tray.classList.add('is-raised');
    sheet.classList.add('is-open');
  }
  function lower() {
    sheet.classList.remove('is-open');
    tray.classList.remove('is-raised');
  }
  function measure() {
    const kept = [list.style.height, sheet.className];
    list.style.height = '';
    sheet.classList.remove('is-moving', 'is-open');
    const closed = list.offsetHeight;
    sheet.classList.add('is-open');
    const full = list.offsetHeight;
    [list.style.height, sheet.className] = kept;
    return { closed, full };
  }
  // Nothing to scroll: then a swipe on the cards moves the tray (the class tells the browser not to scroll).
  const fits = () => list.scrollHeight <= list.clientHeight;
  const markFit = () => list.classList.toggle('is-fit', open && fits());
  function label() {
    grip.setAttribute('aria-expanded', String(open));
    grip.setAttribute('aria-label', open ? 'Maak je winkelmandje kleiner' : 'Toon heel je winkelmandje');
  }
  function settle(next, from = list.offsetHeight) {
    win.clearTimeout(timer);
    const { closed, full } = measure();
    raise();
    open = next;
    label();
    onChange(open);
    // From the height it has now to where it belongs; the transition is in the CSS.
    sheet.classList.add('is-moving');
    sheet.classList.remove('is-held');
    list.style.height = `${from}px`;
    void list.offsetHeight;
    list.style.height = `${open ? full : closed}px`;
    timer = win.setTimeout(() => {
      sheet.classList.remove('is-moving');
      list.style.height = '';
      swallowClick = false;
      if (!open) lower();
      markFit();
    }, calm() ? 0 : SETTLE_MS);
  }

  let drag = null;
  // The finger or mouse may leave the tray, so the page listens as long as it is down.
  let watching = null;
  const stop = () => {
    drag = null;
    watching?.abort();
  };
  sheet.addEventListener('pointerdown', (event) => {
    swallowClick = false;
    if (drag || event.button || win.getComputedStyle(grip).display === 'none') return;
    if (open && list.contains(event.target) && !sheet.classList.contains('is-moving') && !fits()) return; // a long open list scrolls by itself
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, samples: [{ t: event.timeStamp, x: event.clientX, y: event.clientY }], moving: false };
    watching = new win.AbortController();
    const { signal } = watching;
    doc.addEventListener('pointermove', move, { signal });
    doc.addEventListener('pointerup', (e) => release(e, false), { signal });
    doc.addEventListener('pointercancel', (e) => release(e, true), { signal });
  });
  function move(event) {
    if (drag?.id !== event.pointerId) return;
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
    if (!drag.moving) {
      if (Math.hypot(dx, dy) < SLOP) return;
      if (Math.abs(dx) > Math.abs(dy)) return stop(); // sideways: the cards scroll
      // Caught halfway an animation, it goes on from where it is.
      const from = list.offsetHeight;
      win.clearTimeout(timer);
      Object.assign(drag, measure(), { moving: true, from });
      raise();
      sheet.classList.add('is-moving', 'is-held');
    }
    drag.samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
    const wanted = drag.from - dy;
    // Past the top it gives way a little.
    const height = wanted > drag.full ? drag.full + (wanted - drag.full) * 0.15 : Math.max(drag.closed, wanted);
    list.style.height = `${height}px`;
  }
  function release(event, cancelled) {
    if (drag?.id !== event.pointerId) return;
    const { moving, samples, closed, full } = drag;
    stop();
    if (!moving) return;
    swallowClick = true;
    const height = parseFloat(list.style.height);
    const { vy } = releaseVelocity(samples, event.timeStamp);
    settle(cancelled ? open : height - projectedDistance(vy) > (closed + full) / 2, height);
  }
  sheet.addEventListener('click', (event) => {
    if (!swallowClick) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  sheet.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !open) return;
    settle(false);
    grip.focus({ preventScroll: true });
  });
  grip.addEventListener('click', () => settle(!open));
  label();
  if (open) sheet.classList.add('is-open');
  return {
    markFit, // to call once the tray is in the page
    detach() { // the tray is replaced: the rest of a swipe is not for the new one
      stop();
      win.clearTimeout(timer);
    },
  };
}
