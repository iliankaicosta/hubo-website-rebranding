// The in-store cart (US-05.5): the products a customer confirmed, kept per profile with a guest slot.
import { getStoredProfileId } from './profile.js';
import { forgetTools } from './cart-amounts.js';

const EMPTY = () => ({ ids: [], total: 0 });
const keyOf = (storage) => `hubo-kar:${getStoredProfileId(storage) ?? 'gast'}`;

export function loadCart(storage) {
  try {
    const cart = JSON.parse(storage.getItem(keyOf(storage)));
    if (!cart || !Array.isArray(cart.ids) || !cart.ids.every((id) => typeof id === 'string')) return EMPTY();
    const total = Number.isFinite(cart.total) ? cart.total : 0;
    return { ids: [...new Set(cart.ids)], total };
  } catch {
    return EMPTY();
  }
}

export function saveCart(storage, cart) {
  try {
    storage.setItem(keyOf(storage), JSON.stringify({ ids: cart.ids, total: cart.total }));
    forgetTools(storage, cart.ids);
    return true;
  } catch {
    return false;
  }
}

export function clearCart(storage) {
  try {
    storage.removeItem(keyOf(storage));
    forgetTools(storage, []);
  } catch { /* nothing to clear */ }
}
