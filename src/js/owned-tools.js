// "Heb ik al" ticks, kept per profile and job, and which essential tools still need a choice.
import { getStoredProfileId } from './profile.js';
import { loadCart } from './cart-store.js';
import { parseToolCartId, toolsFor } from './tools-list.js';

const keyOf = (storage, job) => `hubo-tools:${getStoredProfileId(storage) ?? 'gast'}:${job}`;

export function ownedTools(storage, job) {
  try {
    const ids = JSON.parse(storage.getItem(keyOf(storage, job)));
    return new Set(Array.isArray(ids) ? ids : []);
  } catch {
    return new Set();
  }
}

export function setOwned(storage, job, id, on) {
  const owned = ownedTools(storage, job);
  if (on) owned.add(id);
  else owned.delete(id);
  try { storage.setItem(keyOf(storage, job), JSON.stringify([...owned])); } catch { /* storage blocked: nothing is kept */ }
}

// Arranged means: in the cart (bought or rented) or already at home.
export function arrangedTools(storage, job) {
  const inCart = loadCart(storage).ids.map(parseToolCartId).filter(Boolean).map(({ tool }) => tool.id);
  return new Set([...ownedTools(storage, job), ...inCart]);
}

export const essentialTools = (plan) => toolsFor(plan.project, plan.level || 'Beginner').filter((t) => t.priority === 'essentieel');

export function missingEssentials(storage, plan) {
  if (!plan) return [];
  const arranged = arrangedTools(storage, plan.project);
  return essentialTools(plan).filter((t) => !arranged.has(t.id));
}
