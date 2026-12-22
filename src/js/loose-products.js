// Products picked on the page "Producten", apart from a plan (round 3, B6). Kept per profile: { <product id>: amount }.
import { getStoredProfileId } from './profile.js';
import { maxAmount } from './cart-amounts.js';

const keyOf = (storage) => `hubo-los:${getStoredProfileId(storage) ?? 'gast'}`;
const isAmount = (n) => Number.isInteger(n) && n > 0 && n <= maxAmount();

function load(storage) {
  try {
    const saved = JSON.parse(storage.getItem(keyOf(storage)));
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
    return Object.fromEntries(Object.entries(saved).filter(([, n]) => isAmount(n)));
  } catch {
    return {};
  }
}

export const looseAmount = (storage, id) => load(storage)[id] ?? 0;

// Zero takes the product out. Returns the amount that is kept now.
export function setLoose(storage, id, n) {
  const amounts = load(storage);
  if (n > 0) amounts[id] = Math.min(n, maxAmount());
  else delete amounts[id];
  try { storage.setItem(keyOf(storage), JSON.stringify(amounts)); } catch { /* storage blocked: nothing is kept */ }
  return looseAmount(storage, id);
}

export function looseLines(storage, data) {
  const amounts = load(storage);
  return (data.products ?? []).filter((product) => amounts[product.id]).map((product) => ({
    ...product,
    quantity: amounts[product.id],
    lineTotal: Math.round(amounts[product.id] * product.price * 100) / 100,
  }));
}
