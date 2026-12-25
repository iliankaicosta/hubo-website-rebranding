// The furniture in the realistic room, kept per profile with a guest slot (feedback 20 dec), like the cart.
import { getStoredProfileId } from './profile.js';
import { pieceOf, roomOf } from './room-furniture.js';

const keyOf = (storage) => `hubo-meubels:${getStoredProfileId(storage) ?? 'gast'}`;
const WALL = /^(back|left|right|front|w\d+)$/; // w0, w1, ... are the walls of a scanned room
const number = (v) => typeof v === 'number' && Number.isFinite(v);

// Only pieces we know, with the numbers their way of placing needs; anything else is left out.
function valid(item) {
  const piece = item && typeof item.uid === 'string' && pieceOf(item.id);
  if (!piece) return false;
  if (item.size !== undefined && !(Number.isInteger(item.size) && piece.sizes[item.size])) return false;
  if (item.color !== undefined && !piece.colors?.some((c) => c.id === item.color)) return false;
  if (item.room !== undefined && typeof item.room !== 'string') return false;
  if (item.scan !== undefined) {
    // Measured by a scan: its own size (unless it got a standard one since) and any turn.
    const { w, d, h, lift = 0 } = item;
    const measured = [w, d, h].every((v) => number(v) && v > 0 && v < 10) || [w, d, h].every((v) => v === undefined);
    return typeof item.scan === 'string' && measured && [item.x, item.z, item.rot, lift].every(number);
  }
  if (piece.mount === 'floor') return number(item.x) && number(item.z) && [0, 90, 180, 270].includes(item.rot ?? 0);
  if (!WALL.test(item.wall) || !number(item.along) || !number(item.x) || !number(item.z)) return false;
  return piece.mount !== 'freewall' || number(item.lift);
}

export function loadFurniture(storage) {
  try {
    const list = JSON.parse(storage.getItem(keyOf(storage)));
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    // Each uid once: a second piece with the same uid would be moved and removed together with the first.
    return list.filter((item) => valid(item) && !seen.has(item.uid) && seen.add(item.uid));
  } catch {
    return [];
  }
}

export function saveFurniture(storage, layout) {
  try {
    storage.setItem(keyOf(storage), JSON.stringify(layout));
    return true;
  } catch {
    return false;
  }
}

// Adds the furniture of a room (and your own pieces in it). What stands in no scanned room stays, and so does the
// furniture of the rooms that saved work still uses (inUse, their ids); that of any other room can never be shown again.
export function keepScanned(storage, pieces, inUse) {
  const now = pieces.length ? roomOf(pieces[0]) : null;
  const others = loadFurniture(storage).filter((item) => !roomOf(item) || (inUse.includes(roomOf(item)) && roomOf(item) !== now));
  const taken = new Set(others.map((item) => item.uid));
  return saveFurniture(storage, [...others, ...pieces.filter((piece) => !taken.has(piece.uid))]);
}
