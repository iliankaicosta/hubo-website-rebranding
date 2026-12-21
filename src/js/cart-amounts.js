// The amounts a visitor changed in the cart, kept per profile. Only changes are stored: no entry means the plan's own number.
import { getStoredProfileId } from './profile.js';

// At most 99 of an item, unless a big job needs more.
export const maxAmount = (need = 1) => Math.max(99, need * 2);
const keyOf = (storage) => `hubo-aantallen:${getStoredProfileId(storage) ?? 'gast'}`;
const isAmount = (n, need) => Number.isInteger(n) && n >= 0 && n <= maxAmount(need);
const asObject = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

// { materials: { <project>: { <product id>: { n, need } } }, tools: { <cart id>: n } }
function load(storage) {
  try {
    const { materials, tools } = JSON.parse(storage.getItem(keyOf(storage)));
    return { materials: asObject(materials), tools: asObject(tools) };
  } catch {
    return { materials: {}, tools: {} };
  }
}
function save(storage, amounts) {
  try { storage.setItem(keyOf(storage), JSON.stringify(amounts)); } catch { /* storage blocked: the plan's numbers stay */ }
}

// A changed amount counts only while the plan still needs the same number.
export function materialAmount(storage, project, id, need) {
  const entry = load(storage).materials[project]?.[id];
  return entry?.need === need && isAmount(entry.n, need) ? entry.n : need;
}
export function setMaterialAmount(storage, project, id, n, need) {
  const amounts = load(storage);
  const items = { ...asObject(amounts.materials[project]) };
  if (n === need) delete items[id];
  else items[id] = { n, need };
  amounts.materials[project] = items;
  save(storage, amounts);
}

export function toolAmount(storage, cartId) {
  const n = load(storage).tools[cartId];
  return isAmount(n) && n > 0 ? n : 1;
}
// A rented tool is always one piece; its number is how many days you keep it.
export const MAX_RENT_DAYS = 14;
export function rentDays(storage, cartId) {
  const days = toolAmount(storage, cartId);
  return days <= MAX_RENT_DAYS ? days : 1;
}
export function setToolAmount(storage, cartId, n) {
  const amounts = load(storage);
  amounts.tools[cartId] = n;
  save(storage, amounts);
}
// A tool that left the cart starts at one again when it comes back.
export function forgetTools(storage, cartIds) {
  const amounts = load(storage);
  const kept = Object.entries(amounts.tools).filter(([id]) => cartIds.includes(id));
  if (kept.length === Object.keys(amounts.tools).length) return;
  save(storage, { ...amounts, tools: Object.fromEntries(kept) });
}
