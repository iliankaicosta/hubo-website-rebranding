// Rolling on after you let go of the 3D room (Apple-style): speed from the last pointer moves, then a
// friction of 0.998 per millisecond. Pure logic plus a small frame loop; the views decide what a move does.

export const FRICTION = 0.998; // per millisecond, like a scroll view
const WINDOW_MS = 100; // only the last moves tell how fast the finger was going
const STOP_SPEED = 20; // px per second: slower than this counts as stopped
const START_SPEED = 60; // a slower release does not roll at all
const EDGE = 20; // degrees before the tilt limit where the room starts to slow down

// Samples are { t (ms), x, y }. Returns px per second. A finger that rested before letting go gives zero.
export function releaseVelocity(samples, releasedAt) {
  const recent = samples.filter((s) => releasedAt - s.t <= WINDOW_MS);
  if (recent.length < 2) return { vx: 0, vy: 0 };
  const [first, last] = [recent[0], recent[recent.length - 1]];
  const dt = last.t - first.t;
  if (dt <= 0) return { vx: 0, vy: 0 };
  return { vx: ((last.x - first.x) / dt) * 1000, vy: ((last.y - first.y) / dt) * 1000 };
}

// Apple's formula for where a roll ends: (v / 1000) * d / (1 - d), with v in px per second.
export const projectedDistance = (v, d = FRICTION) => (v / 1000) * (d / (1 - d));

// One step of dtMs: the distance moved and the speed that is left.
export function stepMomentum({ vx, vy }, dtMs) {
  const decay = FRICTION ** dtMs;
  const travelled = (1 - decay) / -Math.log(FRICTION) / 1000; // integral of the decay over dt, per px/s
  const next = { vx: vx * decay, vy: vy * decay };
  return { dx: vx * travelled, dy: vy * travelled, ...next, done: Math.hypot(next.vx, next.vy) < STOP_SPEED };
}

// Tilt change that slows down on the way to the limit (-90..90) instead of hitting it: a soft edge.
export function softTilt(tilt, delta, limit = 90) {
  const toward = Math.sign(delta) === Math.sign(tilt) || tilt === 0;
  if (!toward) return delta;
  const room = Math.max(0, limit - Math.abs(tilt));
  const eased = room >= EDGE ? delta : delta * Math.max(0.12, room / EDGE);
  return Math.sign(delta) * Math.min(Math.abs(eased), room);
}

// A frame loop that calls onMove(dx, dy) while the room rolls. stop() ends it at once (a new grab takes over).
export function createCoaster({ onMove, onEnd = () => {}, requestFrame, cancelFrame, now, reduced = () => false }) {
  let handle = 0;
  let velocity = null;
  let last = 0;
  const finish = () => {
    if (!velocity) return;
    velocity = null;
    if (handle) cancelFrame(handle);
    handle = 0;
    onEnd();
  };
  function frame(time) {
    handle = 0;
    if (!velocity) return;
    const dt = Math.min(Math.max(time - last, 1), 50);
    last = time;
    const step = stepMomentum(velocity, dt);
    onMove(step.dx, step.dy);
    if (step.done) return finish();
    velocity = { vx: step.vx, vy: step.vy };
    handle = requestFrame(frame);
  }
  return {
    start(v) {
      if (reduced() || Math.hypot(v.vx, v.vy) < START_SPEED) return false;
      velocity = v;
      last = now();
      handle = requestFrame(frame);
      return true;
    },
    stop: finish,
    rolling: () => velocity !== null,
  };
}
