// Only one realistic 3D room is active at a time (feedback 20 dec). After a profile switch the planner starts
// again with a new room; the old one is cleaned up here (its WebGL connection, listeners and drawing loop).
let active = null;

export function keepOnly(room) {
  if (room === active) return;
  const old = active;
  active = room;
  try {
    old?.dispose?.();
  } catch { /* an old room that cannot clean up must not stop the new one */ }
}

// Gives the canvas its size (feedback 22 dec). A new size wipes the canvas, so it only gets one when the size
// really changed, and the room is drawn again right away: waiting one frame showed an empty room (a flicker).
export function createResizer({ setSize, draw }) {
  let last = '';
  return (width, height) => {
    const key = `${width}x${height}`;
    if (width <= 0 || height <= 0 || key === last) return;
    last = key;
    setSize(width, height);
    draw();
  };
}
