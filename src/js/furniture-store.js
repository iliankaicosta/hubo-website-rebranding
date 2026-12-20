// The furniture in the realistic room, kept per profile with a guest slot (feedback 20 dec), like the cart.
import { getStoredProfileId } from './profile.js';
import { pieceOf } from './room-furniture.js';

const keyOf = (storage) => `hubo-meubels:${getStoredProfileId(storage) ?? 'gast'}`;
const WALLS = ['back', 'left', 'right', 'front'];
const number = (v) => typeof v === 'number' && Number.isFinite(v);

// Only pieces we know, with the numbers their way of placing needs; anything else is left out.
function valid(item) {
  const piece = item && typeof item.uid === 'string' && pieceOf(item.id);
  if (!piece) return false;
  if (item.size !== undefined && !(Number.isInteger(item.size) && piece.sizes[item.size])) return false;
  if (item.color !== undefined && !piece.colors?.some((c) => c.id === item.color)) return false;
  if (piece.mount === 'floor') return number(item.x) && number(item.z) && [0, 90, 180, 270].includes(item.rot ?? 0);
  if (!WALLS.includes(item.wall) || !number(item.along) || !number(item.x) || !number(item.z)) return false;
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
