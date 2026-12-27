// The cart, kept per profile with a guest slot. `ids` holds the products a customer confirmed in the store (US-05.5) and the
// tools of the order ("tool:<id>"); `picked` the tools among them that were confirmed in the store too.
import { getStoredProfileId } from './profile.js';
import { forgetTools } from './cart-amounts.js';
import { loadPlan, workId } from './plan-store.js';

const EMPTY = () => ({ ids: [], total: 0 });
const keyOf = (storage) => `hubo-kar:${getStoredProfileId(storage) ?? 'gast'}`;

const isTool = (id) => id.startsWith('tool:');
const currentWork = (storage) => {
  const plan = loadPlan(storage);
  return plan ? workId(plan) : undefined;
};

export function loadCart(storage) {
  try {
    const cart = JSON.parse(storage.getItem(keyOf(storage)));
    if (!cart || !Array.isArray(cart.ids) || !cart.ids.every((id) => typeof id === 'string')) return EMPTY();
    const total = Number.isFinite(cart.total) ? cart.total : 0;
    // What you took for another job is not in the cart for this one; back at that job it is there again.
    const otherJob = cart.work !== undefined && cart.work !== currentWork(storage);
    const ids = [...new Set(cart.ids)].filter((id) => !otherJob || isTool(id));
    const picked = Array.isArray(cart.picked) ? ids.filter((id) => cart.picked.includes(id)) : [];
    return { ids, total, ...(picked.length ? { picked } : {}) }; // no `picked`: no tool was taken yet
  } catch {
    return EMPTY();
  }
}

// What is really in the cart in the store: a tool of the order counts once it was confirmed.
export const takenIds = (cart) => cart.ids.filter((id) => !isTool(id) || Boolean(cart.picked?.includes(id)));

export function takeInStore(storage, id, total) {
  const cart = loadCart(storage);
  saveCart(storage, { ids: [...new Set([...cart.ids, id])], total, picked: [...(cart.picked ?? []), ...(isTool(id) ? [id] : [])] });
}

// An order puts everything of it in the cart at once.
export function takeOrder(storage, ids) {
  const cart = loadCart(storage);
  saveCart(storage, { ids: [...new Set([...cart.ids, ...ids])], total: ids.length, picked: [...(cart.picked ?? []), ...ids.filter(isTool)] });
}

// Taken out again: a product is no longer in the cart, a tool stays in the order.
export function putBackInStore(storage, id) {
  const { ids, total, picked = [] } = loadCart(storage);
  saveCart(storage, { ids: isTool(id) ? ids : ids.filter((other) => other !== id), total, picked: picked.filter((other) => other !== id) });
}

// Starting the route again: nothing is taken, the tools stay in the order.
export function emptyInStore(storage) {
  const cart = loadCart(storage);
  saveCart(storage, { ids: cart.ids.filter(isTool), total: cart.total, picked: [] });
}

// Without `picked` what was taken stays taken, as long as it is in the order.
export function saveCart(storage, { ids, total, picked = loadCart(storage).picked ?? [] }) {
  const taken = ids.filter((id) => picked.includes(id));
  const work = ids.some((id) => !isTool(id)) ? currentWork(storage) : undefined;
  const cart = { ids, total, ...(taken.length ? { picked: taken } : {}), ...(work ? { work } : {}) };
  try {
    storage.setItem(keyOf(storage), JSON.stringify(cart));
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
