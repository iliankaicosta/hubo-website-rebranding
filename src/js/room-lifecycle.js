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
