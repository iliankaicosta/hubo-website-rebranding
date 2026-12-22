// One press on the room, from finger down to finger up (feedback 22 dec): you first tap a piece to choose it,
// and only the chosen piece can be dragged. Any other drag turns the room, so nothing moves by accident.
const SLOP_PX = 6; // a finger always trembles a little; less than this is still a tap

// at: where the press starts; uid: the piece under it (or null); selected: the chosen piece (or null).
export function startPress(at, uid, selected) {
  let moved = false;
  return {
    action: uid && uid === selected ? 'move' : 'turn',
    // Is this a drag by now? Once it is, it stays one.
    dragged({ x, y }) {
      moved ||= Math.hypot(x - at.x, y - at.y) > SLOP_PX;
      return moved;
    },
    // The chosen piece after letting go: a tap chooses what is under it, a drag changes nothing.
    choice: () => (moved ? selected : uid),
  };
}
