// The pieces on a photo (photo-rooms.js) as furniture you can move (feedback Ilian, 1 Jan). What stands on the floor
// counts as scanned: it stands where the photo has it, also when it touches another piece. Nothing of it is kept.
import { wallsOf } from './room-shape.js';

const mm = (v) => Math.round(v * 1000) / 1000;

// from: the number of the piece in the photo, for its drawing (room-photo.js).
export function photoFurniture(photo, dims) {
  const walls = wallsOf(dims);
  return photo.pieces.map(({ what, wall: on, at, lift, x, z, rot = 0, w, d, h }, from) => {
    const item = { uid: `foto-${from}`, id: `foto-${what}`, from, w, d, h };
    if (on === undefined) return { ...item, x: mm(x - dims.width / 2), z: mm(z - dims.depth / 2), rot, scan: dims.scan };
    const wall = walls[on];
    return { ...item, wall: wall.id, along: mm(at - wall.length / 2), lift, room: dims.scan };
  });
}
