// A tape measure to set a size with, in the style of the iPhone timer (feedback 22 dec): few marks, a pointer in
// the middle and a roll that runs on. Hold it still and it opens up: from then on you pull per centimeter.
// Keyboard and screen readers use the slider next to it, so the tape itself is hidden for them.
import { releaseVelocity } from './momentum.js';

export const COARSE_PX = 1; // px per centimeter: a mark every 10 cm, 10 px apart
export const FINE_PX = 10; // opened up: a mark every centimeter, 10 px apart
// The small version beside a size field (feedback Ilian, 25 Dec): the same roll, without numbers.
export const HOLD_MS = 380;
const STAY_OPEN_MS = 900; // after letting go, to pull once more per centimeter
const STILL_PX = 4; // a finger is never completely still
const ROLL_S = 0.2; // how long a roll keeps going: the distance is this many seconds of your speed
const MAX_ROLL_PX = 240;
const PAST_END_PX = 24; // how far the tape gives way past its ends

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const text = (cm) => String(cm / 100).replace('.', ',');

// The marks to draw: x from the left, and how visible the mark and its number are (0 to 1).
export function marksInView({ pos, scale, width, min, max, coarse = 10 }) {
  const fine = coarse === 1 ? 1 : clamp((scale - 2) / 4, 0, 1);
  const fineLabel = clamp((scale - 5) / 4, 0, 1);
  const step = fine > 0 ? 1 : coarse;
  const reach = width / 2 / scale + step;
  const marks = [];
  const first = Math.ceil(Math.max(min, pos - reach) / step) * step;
  for (let cm = first; cm <= Math.min(max, pos + reach); cm += step) {
    marks.push({
      cm,
      x: width / 2 + (cm - pos) * scale,
      strength: cm % coarse === 0 ? 1 : fine,
      label: cm % 5 === 0 ? text(cm) : '',
      labelStrength: cm % 50 === 0 ? 1 : cm % 5 === 0 ? fineLabel : 0,
    });
  }
  return marks;
}

// onPick may answer false: then that size cannot be, and the tape stops there. coarse: the steps before you hold it.
export function createTape(document, { min, max, onPick, small = false, coarse = small ? 5 : 10 }) {
  const COARSE = small ? FINE_PX / coarse : COARSE_PX; // px per centimeter; small: every step is a mark, 10 px apart
  const win = document.defaultView;
  const el = (tag, className, ...children) => {
    const node = Object.assign(document.createElement(tag), { className });
    node.append(...children);
    return node;
  };
  const canvas = el('canvas', 'tape-marks');
  const element = el('div', `size-tape${small ? ' is-small' : ''}`, canvas, el('span', 'tape-now'), ...(small ? [] : [el('span', 'tape-pointer'), el('span', 'tape-hint', 'Houd vast: preciezer')]));
  element.setAttribute('aria-hidden', 'true');
  const calm = () => Boolean(win.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  let picked = min; // the size as it stands in the field
  let pos = min; // the centimeter under the pointer
  let open = 0; // 0 = per 10 cm, 1 = per centimeter
  let fine = false;
  let roll = null; // { to, tau }: rolls on to a mark, slower and slower
  let grab = null;
  let holdTimer = 0;
  let closeTimer = 0;
  let frame = 0;
  let last = 0;
  let size = { width: 0, height: 0 };

  const scale = () => COARSE * (FINE_PX / COARSE) ** open;
  const step = () => (fine ? 1 : coarse);
  const nearest = (cm) => clamp(Math.round(cm / step()) * step(), min, max);

  // The size asked for cannot be: go as far as it can, and ask once more so the reason is the last thing said.
  function stopAt(good, bad) {
    let [can, cannot] = [good, bad];
    while (Math.abs(cannot - can) > step()) {
      const half = nearest((can + cannot) / 2);
      if (half === can || half === cannot) break;
      picked = half;
      if (onPick(half) === false) cannot = half;
      else can = half;
    }
    picked = cannot;
    onPick(cannot);
    picked = can;
    pos = can;
    roll = null;
  }
  function pick() {
    const cm = nearest(pos);
    if (cm === picked) return;
    const before = picked;
    picked = cm;
    if (onPick(cm) === false) stopAt(before, cm);
  }

  function draw() {
    const pen = size.width > 0 ? canvas.getContext?.('2d') : null;
    if (!pen) return;
    const ratio = win.devicePixelRatio || 1;
    const { color, fontFamily } = win.getComputedStyle(element);
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    pen.clearRect(0, 0, size.width, size.height);
    pen.fillStyle = color;
    pen.textAlign = 'center';
    pen.textBaseline = 'top';
    pen.font = `700 13px ${fontFamily}`;
    const top = small ? 0 : 18;
    for (const mark of marksInView({ pos, scale: scale(), width: size.width, min, max, coarse })) {
      const bright = mark.cm <= picked ? 1 : 0.4;
      pen.globalAlpha = bright * mark.strength;
      pen.beginPath();
      if (pen.roundRect) pen.roundRect(mark.x - 1.5, top, 3, size.height - top, 1.5);
      else pen.rect(mark.x - 1.5, top, 3, size.height - top);
      pen.fill();
      if (!small && mark.labelStrength > 0) {
        pen.globalAlpha = mark.labelStrength * (mark.cm <= picked ? 1 : 0.65);
        pen.fillText(mark.label, mark.x, 1);
      }
    }
  }

  function tick(time) {
    frame = 0;
    if (!element.isConnected) { // another step: the size stays as it was
      roll = null;
      watch?.abort();
      return;
    }
    const dt = clamp(time - last, 1, 50);
    last = time;
    const goal = fine ? 1 : 0;
    open += (goal - open) * (1 - Math.exp(-dt / 80));
    if (Math.abs(goal - open) < 0.004 || calm()) open = goal;
    if (roll) {
      pos += (roll.to - pos) * (1 - Math.exp(-dt / roll.tau));
      if (Math.abs(roll.to - pos) * scale() < 0.4 || calm()) pos = roll.to;
      if (roll.picks) pick();
      if (pos === roll.to) {
        roll = null;
        watch?.abort();
        if (fine && !grab) closeSoon(); // only now, or the last bit of the roll would go per 10 cm
      }
    }
    draw();
    if (roll || open !== goal) move();
  }
  function move() {
    if (frame) return;
    frame = win.requestAnimationFrame(tick);
  }
  function wake() {
    if (!frame) last = win.performance.now();
    move();
  }
  // Any other tap or key while it rolls (such as "Volgende") counts with the size it was rolling to.
  let watch = null;
  const settle = (event) => {
    if (!roll?.picks || !element.isConnected || element.contains(event.target)) return;
    pos = roll.to;
    pick();
    wake();
  };
  const rollTo = (to, tau, picks) => {
    roll = { to, tau, picks };
    watch?.abort();
    if (picks) {
      watch = new win.AbortController();
      for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, settle, { capture: true, signal: watch.signal });
    }
    wake();
  };

  function setFine(on) {
    fine = on;
    element.toggleAttribute('data-fine', on);
    wake();
  }
  const closeSoon = () => {
    win.clearTimeout(closeTimer);
    closeTimer = win.setTimeout(() => setFine(false), STAY_OPEN_MS);
  };
  // The finger rests: open up around the size that is under the pointer now.
  function waitForHold() {
    win.clearTimeout(holdTimer);
    if (fine) return;
    holdTimer = win.setTimeout(() => {
      if (!grab || !element.isConnected) return;
      if (grab.moved) pick();
      setFine(true);
      rollTo(picked, 60, false);
      grab = { ...grab, x: grab.lastX, from: picked, restX: grab.lastX };
      win.navigator.vibrate?.(8);
    }, HOLD_MS);
  }

  element.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || event.isPrimary === false) return;
    try { element.setPointerCapture?.(event.pointerId); } catch { /* the pull still works inside the tape */ }
    roll = null;
    win.clearTimeout(closeTimer);
    const x = event.clientX;
    grab = { id: event.pointerId, x, lastX: x, restX: x, from: pos, start: picked, moved: false, samples: [{ t: event.timeStamp, x, y: 0 }] };
    element.toggleAttribute('data-dragging', true);
    waitForHold();
  });
  element.addEventListener('pointermove', (event) => {
    if (!grab || event.pointerId !== grab.id) return;
    const x = event.clientX;
    grab.lastX = x;
    grab.samples = [...grab.samples.slice(-9), { t: event.timeStamp, x, y: 0 }];
    if (Math.abs(x - grab.restX) > STILL_PX) {
      grab.moved = true;
      grab.restX = x;
      waitForHold();
    }
    if (!grab.moved) return;
    roll = null;
    const asked = grab.from - (x - grab.x) / (fine ? FINE_PX : COARSE);
    const end = clamp(asked, min, max);
    const over = (asked - end) * scale();
    pos = end + (over / (1 + Math.abs(over) / PAST_END_PX)) / scale(); // past the end it gives way less and less
    pick();
    wake();
  });
  const letGo = (event) => {
    if (!grab || event.pointerId !== grab.id) return;
    const { moved, samples, start } = grab;
    grab = null;
    win.clearTimeout(holdTimer);
    element.removeAttribute('data-dragging');
    if (event.type === 'pointercancel' && picked !== start) { // the page scrolled: this was no pull
      picked = start;
      onPick(start);
    }
    if (!moved || event.type === 'pointercancel') {
      rollTo(picked, 60, false); // a touch that stopped a roll, or the page that was scrolled
      return;
    }
    const { vx } = releaseVelocity(samples, event.timeStamp);
    const far = calm() ? 0 : clamp(-vx * ROLL_S, -MAX_ROLL_PX, MAX_ROLL_PX);
    const to = nearest(pos + far / (fine ? FINE_PX : COARSE));
    rollTo(to, Math.abs(far) < 10 ? 70 : ROLL_S * 1000, true);
  };
  element.addEventListener('pointerup', letGo);
  element.addEventListener('pointercancel', letGo);

  function show(cm) {
    const to = clamp(cm, min, max);
    if (to === picked) return; // its own size coming back: a roll that is still going goes on
    picked = to;
    if (size.width > 0 && !calm()) rollTo(to, 110, false);
    else {
      roll = null;
      pos = to;
      draw();
    }
  }

  if (win.ResizeObserver) {
    new win.ResizeObserver(() => {
      size = { width: canvas.clientWidth, height: canvas.clientHeight };
      const ratio = win.devicePixelRatio || 1;
      canvas.width = Math.round(size.width * ratio);
      canvas.height = Math.round(size.height * ratio);
      draw();
    }).observe(canvas);
  }
  document.fonts?.ready.then(draw); // the numbers in the HUBO letter

  return { element, show, value: () => picked };
}
