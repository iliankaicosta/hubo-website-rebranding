// A critically damped spring: it arrives as fast as it can without ever going past the target.
// position(t) = 1 - (1 + wt) * e^(-wt). Sampled into keyframes so the Web Animations API can play it with linear easing.
export const SPRING_MS = 520;
const OMEGA = 14.8; // per second: 99.5 % of the way after SPRING_MS
const STEPS = 26;

export const springAt = (seconds) => 1 - (1 + OMEGA * seconds) * Math.exp(-OMEGA * seconds);

// Keyframes that move an element from (dx, dy) away from its place back to it, with a small scale-down.
export function springKeyframes({ dx, dy, scale = 1.05 }) {
  const frames = [];
  for (let i = 0; i < STEPS; i++) {
    const rest = 1 - springAt((i / (STEPS - 1)) * (SPRING_MS / 1000)); // 1 at the start, 0 when arrived
    frames.push({
      transform: `translate(${(dx * rest).toFixed(2)}px, ${(dy * rest).toFixed(2)}px) scale(${(1 + (scale - 1) * rest).toFixed(4)})`,
      opacity: 0.9 + 0.1 * (1 - rest),
    });
  }
  frames[0].transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
  frames[STEPS - 1] = { transform: 'none', opacity: 1 };
  return frames;
}
